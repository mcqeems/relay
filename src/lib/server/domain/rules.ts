import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	clientAccount,
	contract,
	deal,
	dealStakeholder,
	handoffBrief,
	onboardingTask,
	organization,
	packageTaskTemplate,
	pipelineStage,
	servicePackage,
	touchpointLog
} from '#lib/server/db/schema.ts';
import { generatePortalToken, getActiveSlaPolicy } from '#lib/server/authz.ts';

const DAY_MS = 86_400_000;

type DbExecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

function toDateString(date: Date): string {
	return date.toISOString().slice(0, 10);
}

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
	return toDateString(copy);
}

function isDuplicateEntryError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const candidate = err as { code?: string; cause?: { code?: string } };
	return candidate.code === 'ER_DUP_ENTRY' || candidate.cause?.code === 'ER_DUP_ENTRY';
}

export async function ensureHandoffBriefForClosedWon(dealId: number) {
	const [dealRow] = await db.select().from(deal).where(eq(deal.id, dealId)).limit(1);
	if (!dealRow) {
		throw new Error('Deal tidak ditemukan.');
	}

	const [existing] = await db
		.select()
		.from(handoffBrief)
		.where(eq(handoffBrief.dealId, dealId))
		.limit(1);
	if (existing) return existing;

	try {
		await db.insert(handoffBrief).values({
			dealId: dealRow.id,
			packageId: dealRow.packageId,
			status: 'draft',
			promisedDeliverables: ''
		});
	} catch (err) {
		if (!isDuplicateEntryError(err)) throw err;
	}

	const [created] = await db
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
			const [pkg] = await tx
				.select({ defaultSlaDays: servicePackage.defaultSlaDays })
				.from(servicePackage)
				.where(eq(servicePackage.id, packageId))
				.limit(1);
			if (pkg) {
				slaTargetDays = pkg.defaultSlaDays;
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
					templates.map((tpl) => ({
						accountId,
						title: tpl.title,
						ownerType: tpl.ownerType,
						requirementType: tpl.requirementType,
						status: 'pending' as const,
						dueAt: addDays(now, tpl.dueOffsetDays),
						position: tpl.position
					}))
				);
			}
		}

		await tx.insert(contract).values({
			accountId,
			title: `Kontrak ${dealRow.title}`.slice(0, 200),
			valueIdr: dealRow.valueIdr,
			startDate: toDateString(now),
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

async function insertExpansionDeal(
	executor: DbExecutor,
	{
		accountId,
		ownerId,
		title,
		valueIdr
	}: {
		accountId: number;
		ownerId: string | null;
		title?: string;
		valueIdr?: number;
	}
): Promise<{ dealId: number }> {
	const [accountRow] = await executor
		.select()
		.from(clientAccount)
		.where(eq(clientAccount.id, accountId))
		.limit(1);
	if (!accountRow) {
		throw new Error('Akun klien tidak ditemukan.');
	}

	const [sourceDeal] = await executor
		.select()
		.from(deal)
		.where(eq(deal.id, accountRow.dealId))
		.limit(1);
	const [orgRow] = await executor
		.select({ name: organization.name })
		.from(organization)
		.where(eq(organization.id, accountRow.organizationId))
		.limit(1);
	const [latestContract] = await executor
		.select({ valueIdr: contract.valueIdr })
		.from(contract)
		.where(eq(contract.accountId, accountRow.id))
		.orderBy(desc(contract.endDate), desc(contract.id))
		.limit(1);
	const [openStage] = await executor
		.select()
		.from(pipelineStage)
		.where(and(eq(pipelineStage.isClosedWon, false), eq(pipelineStage.isClosedLost, false)))
		.orderBy(asc(pipelineStage.position), asc(pipelineStage.id))
		.limit(1);
	if (!openStage) {
		throw new Error('Stage pipeline terbuka belum dikonfigurasi.');
	}

	const resolvedTitle = (
		title?.trim() ||
		`Perpanjangan / Ekspansi - ${orgRow?.name ?? sourceDeal?.title ?? `Akun #${accountRow.id}`}`
	).slice(0, 200);
	const resolvedValue = valueIdr ?? latestContract?.valueIdr ?? sourceDeal?.valueIdr ?? 0;
	const resolvedOwner = ownerId ?? sourceDeal?.ownerId ?? accountRow.accountManagerId ?? null;

	const [dealResult] = await executor.insert(deal).values({
		organizationId: accountRow.organizationId,
		stageId: openStage.id,
		packageId: accountRow.packageId,
		ownerId: resolvedOwner,
		sourceDealId: accountRow.dealId,
		sourceAccountId: accountRow.id,
		title: resolvedTitle,
		valueIdr: resolvedValue,
		probability: openStage.defaultProbability,
		isLocked: false,
		isExpansion: true
	});
	const newDealId = Number(dealResult.insertId);

	const stakeholders = await executor
		.select({
			contactId: dealStakeholder.contactId,
			roleType: dealStakeholder.roleType,
			notes: dealStakeholder.notes
		})
		.from(dealStakeholder)
		.where(eq(dealStakeholder.dealId, accountRow.dealId));

	if (stakeholders.length > 0) {
		await executor.insert(dealStakeholder).values(
			stakeholders.map((s) => ({
				dealId: newDealId,
				contactId: s.contactId,
				roleType: s.roleType,
				notes: s.notes
			}))
		);
	}

	return { dealId: newDealId };
}

export async function createExpansionDeal(input: {
	accountId: number;
	ownerId: string | null;
	title?: string;
	valueIdr?: number;
}): Promise<{ dealId: number }> {
	return insertExpansionDeal(db, input);
}

export function computeEffectiveSlaMs(
	account: {
		slaStartedAt: Date;
		slaPausedAt: Date | null;
		slaPausedTotalMs: number;
		onboardingCompletedAt: Date | null;
	},
	now = new Date()
): number {
	const endMs = (account.onboardingCompletedAt ?? now).getTime();
	const startMs = account.slaStartedAt.getTime();
	const activePauseMs = account.slaPausedAt
		? Math.max(0, endMs - account.slaPausedAt.getTime())
		: 0;
	return Math.max(0, endMs - startMs - account.slaPausedTotalMs - activePauseMs);
}

export async function evaluateAccountAutomations(now = new Date()): Promise<{
	blockersOpened: number;
	blockersResolved: number;
	healthUpdated: number;
	renewalsCreated: number;
}> {
	const policy = await getActiveSlaPolicy();
	const nowMs = now.getTime();
	const graceMs = policy.clientDueGraceDays * DAY_MS;
	const overdueCutoffMs = nowMs - graceMs;
	const inactivityWindowMs = policy.inactivityHealthDays * DAY_MS;
	const negativeSentimentWindowMs = 30 * DAY_MS;
	const blockerRedWindowMs = 3 * DAY_MS;
	const renewalHorizonStr = toDateString(addDays(now, policy.renewalWindowDays));

	const [accounts, tasks, blockers, touchpoints, contracts] = await Promise.all([
		db.select().from(clientAccount),
		db.select().from(onboardingTask),
		db.select().from(accountBlocker),
		db.select().from(touchpointLog),
		db.select().from(contract)
	]);

	const tasksByAccount = new Map<number, typeof tasks>();
	for (const t of tasks) {
		const list = tasksByAccount.get(t.accountId);
		if (list) list.push(t);
		else tasksByAccount.set(t.accountId, [t]);
	}

	const blockersByAccount = new Map<number, typeof blockers>();
	for (const b of blockers) {
		const list = blockersByAccount.get(b.accountId);
		if (list) list.push(b);
		else blockersByAccount.set(b.accountId, [b]);
	}

	const latestTouchpointByAccount = new Map<number, (typeof touchpoints)[number]>();
	for (const tp of touchpoints) {
		const prev = latestTouchpointByAccount.get(tp.accountId);
		if (
			!prev ||
			tp.occurredAt.getTime() > prev.occurredAt.getTime() ||
			(tp.occurredAt.getTime() === prev.occurredAt.getTime() && tp.id > prev.id)
		) {
			latestTouchpointByAccount.set(tp.accountId, tp);
		}
	}

	const contractsByAccount = new Map<number, typeof contracts>();
	for (const c of contracts) {
		const list = contractsByAccount.get(c.accountId);
		if (list) list.push(c);
		else contractsByAccount.set(c.accountId, [c]);
	}

	const accountById = new Map(accounts.map((a) => [a.id, a]));

	let blockersOpened = 0;
	let blockersResolved = 0;
	let healthUpdated = 0;
	let renewalsCreated = 0;

	for (const accountRow of accounts) {
		if (accountRow.status === 'churned') continue;

		const acctTasks = tasksByAccount.get(accountRow.id) ?? [];
		const activeBlockers = (blockersByAccount.get(accountRow.id) ?? []).filter((b) => b.isActive);

		const overdueClientTasks = acctTasks.filter(
			(t) =>
				t.ownerType === 'client' &&
				t.status !== 'submitted' &&
				t.status !== 'approved' &&
				t.dueAt.getTime() < overdueCutoffMs
		);
		const overdueClientTaskIds = new Set(overdueClientTasks.map((t) => t.id));

		// 1. Open blockers for overdue unsubmitted client tasks.
		for (const task of overdueClientTasks) {
			if (activeBlockers.some((b) => b.taskId === task.id)) continue;
			const reason = `Tugas klien "${task.title}" melewati tenggat waktu.`;
			const [res] = await db.insert(accountBlocker).values({
				accountId: accountRow.id,
				taskId: task.id,
				reason,
				isActive: true,
				openedAt: now
			});
			activeBlockers.push({
				id: Number(res.insertId),
				accountId: accountRow.id,
				taskId: task.id,
				reason,
				isActive: true,
				openedAt: now,
				resolvedAt: null
			});
			blockersOpened++;
		}

		// 2. Resolve blockers linked to completed/non-overdue tasks and update SLA/status.
		const remainingActiveBlockers: typeof activeBlockers = [];
		for (const blocker of activeBlockers) {
			if (blocker.taskId !== null && !overdueClientTaskIds.has(blocker.taskId)) {
				const [res] = await db
					.update(accountBlocker)
					.set({ isActive: false, resolvedAt: now })
					.where(and(eq(accountBlocker.id, blocker.id), eq(accountBlocker.isActive, true)));
				if (res.affectedRows === 1) {
					blockersResolved++;
				}
			} else {
				remainingActiveBlockers.push(blocker);
			}
		}

		let nextStatus = accountRow.status;
		let nextSlaPausedAt = accountRow.slaPausedAt;
		let nextSlaPausedTotalMs = accountRow.slaPausedTotalMs;
		let nextOnboardingCompletedAt = accountRow.onboardingCompletedAt;

		if (overdueClientTasks.length > 0) {
			nextStatus = 'blocked_by_client';
			if (!nextSlaPausedAt) {
				nextSlaPausedAt = now;
			}
		} else {
			if (nextSlaPausedAt) {
				const pausedDelta = Math.max(0, nowMs - nextSlaPausedAt.getTime());
				nextSlaPausedTotalMs += pausedDelta;
				nextSlaPausedAt = null;
			}
			if (acctTasks.length > 0 && acctTasks.every((t) => t.status === 'approved')) {
				nextStatus = 'active';
				nextOnboardingCompletedAt = nextOnboardingCompletedAt ?? now;
			} else if (nextStatus === 'blocked_by_client') {
				nextStatus = 'onboarding';
			}
		}

		// 3. Account Health Radar (green / yellow / red).
		const latestTp = latestTouchpointByAccount.get(accountRow.id) ?? null;
		const lastActivityMs = latestTp
			? latestTp.occurredAt.getTime()
			: accountRow.createdAt.getTime();
		const isInactive = nowMs - lastActivityMs >= inactivityWindowMs;

		const hasBlockerOver3Days = remainingActiveBlockers.some(
			(b) => nowMs - b.openedAt.getTime() > blockerRedWindowMs
		);
		const hasRecentNegativeSentiment =
			latestTp !== null &&
			latestTp.sentiment === 'negative' &&
			nowMs - latestTp.occurredAt.getTime() <= negativeSentimentWindowMs;
		const acctContracts = contractsByAccount.get(accountRow.id) ?? [];
		const hasExpiringContract = acctContracts.some(
			(c) =>
				(c.status === 'active' || c.status === 'renewal_created') && c.endDate <= renewalHorizonStr
		);
		const hasOverdueIncompleteTask = acctTasks.some(
			(t) => t.status !== 'submitted' && t.status !== 'approved' && t.dueAt.getTime() < nowMs
		);

		let nextHealth: 'green' | 'yellow' | 'red' = 'green';
		let nextReason = 'Aktivitas dan onboarding berjalan normal.';

		const redReasons: string[] = [];
		if (hasBlockerOver3Days) {
			redReasons.push('Blocker klien aktif lebih dari 3 hari.');
		}
		if (hasRecentNegativeSentiment) {
			redReasons.push('Sentimen touchpoint terakhir negatif dalam 30 hari terakhir.');
		}
		if (hasExpiringContract && isInactive) {
			redReasons.push(
				`Kontrak berakhir dalam ${policy.renewalWindowDays} hari tanpa touchpoint selama ≥${policy.inactivityHealthDays} hari.`
			);
		}

		if (redReasons.length > 0) {
			nextHealth = 'red';
			nextReason = redReasons.join(' ');
		} else {
			const yellowReasons: string[] = [];
			if (remainingActiveBlockers.length > 0) {
				yellowReasons.push('Terdapat blocker klien aktif.');
			}
			if (hasOverdueIncompleteTask) {
				yellowReasons.push('Ada tugas onboarding yang melewati tenggat waktu.');
			}
			if (isInactive) {
				yellowReasons.push(`Belum ada touchpoint dalam ≥${policy.inactivityHealthDays} hari.`);
			}
			if (yellowReasons.length > 0) {
				nextHealth = 'yellow';
				nextReason = yellowReasons.join(' ');
			}
		}

		const statusChanged =
			nextStatus !== accountRow.status ||
			nextSlaPausedAt?.getTime() !== accountRow.slaPausedAt?.getTime() ||
			nextSlaPausedTotalMs !== accountRow.slaPausedTotalMs ||
			nextOnboardingCompletedAt?.getTime() !== accountRow.onboardingCompletedAt?.getTime();
		const healthChanged =
			nextHealth !== accountRow.healthStatus || nextReason !== accountRow.healthReason;

		if (statusChanged || healthChanged) {
			await db
				.update(clientAccount)
				.set({
					status: nextStatus,
					slaPausedAt: nextSlaPausedAt,
					slaPausedTotalMs: nextSlaPausedTotalMs,
					onboardingCompletedAt: nextOnboardingCompletedAt,
					healthStatus: nextHealth,
					healthReason: nextReason
				})
				.where(eq(clientAccount.id, accountRow.id));
			if (healthChanged) {
				healthUpdated++;
			}
		}
	}

	// 4. H-60 Auto-Renewal.
	for (const c of contracts) {
		if (c.status !== 'active' || c.endDate > renewalHorizonStr) continue;
		const accountRow = accountById.get(c.accountId);
		if (!accountRow || accountRow.status === 'churned') continue;

		const created = await db.transaction(async (tx) => {
			const [locked] = await tx
				.select({ id: contract.id, status: contract.status })
				.from(contract)
				.where(eq(contract.id, c.id))
				.limit(1);
			if (!locked || locked.status !== 'active') return false;

			const { dealId } = await insertExpansionDeal(tx, {
				accountId: c.accountId,
				ownerId: accountRow.accountManagerId,
				valueIdr: c.valueIdr
			});

			const [res] = await tx
				.update(contract)
				.set({ status: 'renewal_created', renewalDealId: dealId })
				.where(and(eq(contract.id, c.id), eq(contract.status, 'active')));
			return res.affectedRows === 1;
		});

		if (created) renewalsCreated++;
	}

	return {
		blockersOpened,
		blockersResolved,
		healthUpdated,
		renewalsCreated
	};
}
