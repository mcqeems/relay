import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { isDuplicateEntryError } from '#lib/server/db/errors.ts';
import {
	clientAccount,
	contract,
	deal,
	handoffBrief,
	onboardingTask,
	packageTaskTemplate,
	servicePackage
} from '#lib/server/db/schema.ts';
import { DAY_MS, toIsoDateString } from '#lib/shared/format.ts';
import { generatePortalToken, getActiveSlaPolicy } from '#lib/server/domain/sla.ts';
import type { DbExecutor } from '#lib/server/domain/expansion.ts';

function addDays(date: Date, days: number): Date {
	return new Date(date.getTime() + days * DAY_MS);
}

function addMonthsDateString(date: Date, months: number): string {
	const copy = new Date(date.getTime());
	const day = copy.getUTCDate();
	copy.setUTCMonth(copy.getUTCMonth() + months);
	if (copy.getUTCDate() !== day) {
		copy.setUTCDate(0);
	}
	return toIsoDateString(copy);
}

export async function ensureHandoffBriefForClosedWon(dealId: number, executor: DbExecutor = db) {
	const [dealRow] = await executor.select().from(deal).where(eq(deal.id, dealId)).limit(1);
	if (!dealRow) {
		throw new Error('Deal tidak ditemukan.');
	}

	const [existing] = await executor
		.select()
		.from(handoffBrief)
		.where(eq(handoffBrief.dealId, dealId))
		.limit(1);
	if (existing) return existing;

	try {
		await executor.insert(handoffBrief).values({
			dealId: dealRow.id,
			packageId: dealRow.packageId,
			status: 'draft',
			promisedDeliverables: ''
		});
	} catch (error) {
		if (!isDuplicateEntryError(error)) throw error;
	}

	const [created] = await executor
		.select()
		.from(handoffBrief)
		.where(eq(handoffBrief.dealId, dealId))
		.limit(1);
	if (!created) {
		throw new Error('Gagal membuat handoff brief.');
	}
	return created;
}

export async function approveHandoffBrief({
	briefId,
	reviewerId,
	accountManagerId
}: {
	briefId: number;
	reviewerId: string;
	accountManagerId: string;
}): Promise<{ accountId: number; portalToken: string }> {
	const policy = await getActiveSlaPolicy();
	const now = new Date();

	return db.transaction(async (tx) => {
		const [brief] = await tx
			.select()
			.from(handoffBrief)
			.where(eq(handoffBrief.id, briefId))
			.limit(1);
		if (!brief) {
			throw new Error('Handoff brief tidak ditemukan.');
		}
		if (brief.status !== 'submitted') {
			throw new Error('Handoff brief hanya dapat disetujui dari status diajukan.');
		}

		const [dealRow] = await tx.select().from(deal).where(eq(deal.id, brief.dealId)).limit(1);
		if (!dealRow) {
			throw new Error('Deal terkait tidak ditemukan.');
		}

		const [existingAccount] = await tx
			.select({ id: clientAccount.id })
			.from(clientAccount)
			.where(eq(clientAccount.dealId, dealRow.id))
			.limit(1);
		if (existingAccount) {
			throw new Error('Akun klien untuk deal ini sudah ada.');
		}

		const [updateResult] = await tx
			.update(handoffBrief)
			.set({
				status: 'approved',
				reviewedBy: reviewerId,
				reviewedAt: now
			})
			.where(and(eq(handoffBrief.id, briefId), eq(handoffBrief.status, 'submitted')));
		if (updateResult.affectedRows !== 1) {
			throw new Error('Status handoff brief sudah berubah, silakan muat ulang.');
		}

		const packageId = brief.packageId ?? dealRow.packageId ?? null;
		let slaTargetDays = policy.onboardingTargetDays;
		if (packageId !== null) {
			const [servicePackageRow] = await tx
				.select({ defaultSlaDays: servicePackage.defaultSlaDays })
				.from(servicePackage)
				.where(eq(servicePackage.id, packageId))
				.limit(1);
			if (servicePackageRow) {
				slaTargetDays = servicePackageRow.defaultSlaDays;
			}
		}

		const portalToken = generatePortalToken();
		const [accountResult] = await tx.insert(clientAccount).values({
			organizationId: dealRow.organizationId,
			dealId: dealRow.id,
			packageId,
			accountManagerId,
			status: 'onboarding',
			slaTargetDays,
			slaStartedAt: now,
			portalToken,
			portalEnabled: true,
			healthStatus: 'green',
			healthReason: 'Onboarding baru dimulai.'
		});
		const accountId = Number(accountResult.insertId);

		if (packageId !== null) {
			const templates = await tx
				.select()
				.from(packageTaskTemplate)
				.where(eq(packageTaskTemplate.packageId, packageId))
				.orderBy(asc(packageTaskTemplate.position), asc(packageTaskTemplate.id));

			if (templates.length > 0) {
				await tx.insert(onboardingTask).values(
					templates.map((template) => ({
						accountId,
						title: template.title,
						ownerType: template.ownerType,
						requirementType: template.requirementType,
						status: 'pending' as const,
						dueAt: addDays(now, template.dueOffsetDays),
						position: template.position
					}))
				);
			}
		}

		await tx.insert(contract).values({
			accountId,
			title: `Kontrak ${dealRow.title}`.slice(0, 200),
			valueIdr: dealRow.valueIdr,
			startDate: toIsoDateString(now),
			endDate: addMonthsDateString(now, 6),
			status: 'active'
		});

		return { accountId, portalToken };
	});
}

export async function requestHandoffClarification({
	briefId,
	reviewerId,
	reason
}: {
	briefId: number;
	reviewerId: string;
	reason: string;
}): Promise<void> {
	const trimmedReason = reason.trim();
	if (!trimmedReason) {
		throw new Error('Alasan klarifikasi wajib diisi.');
	}

	const [brief] = await db
		.select({ id: handoffBrief.id, status: handoffBrief.status })
		.from(handoffBrief)
		.where(eq(handoffBrief.id, briefId))
		.limit(1);
	if (!brief) {
		throw new Error('Handoff brief tidak ditemukan.');
	}
	if (brief.status !== 'submitted') {
		throw new Error('Klarifikasi hanya dapat diminta untuk brief berstatus diajukan.');
	}

	const [result] = await db
		.update(handoffBrief)
		.set({
			status: 'clarification_requested',
			clarificationReason: trimmedReason,
			rejectionCount: sql`${handoffBrief.rejectionCount} + 1`,
			reviewedBy: reviewerId,
			reviewedAt: new Date()
		})
		.where(and(eq(handoffBrief.id, briefId), eq(handoffBrief.status, 'submitted')));
	if (result.affectedRows !== 1) {
		throw new Error('Status handoff brief sudah berubah, silakan muat ulang.');
	}
}
