import { fail, type Actions } from '@sveltejs/kit';
import { and, asc, desc, eq, inArray, isNotNull, ne, or } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	clientAccount,
	contact,
	deal,
	dealStakeholder,
	handoffBrief,
	organization,
	pipelineStage,
	servicePackage,
	stakeholderRoleValues,
	user
} from '#lib/server/db/schema.ts';
import {
	canReviewHandoff,
	canSubmitHandoff,
	getActiveSlaPolicy,
	parseIntId,
	parseString,
	requireRole,
	requireUser
} from '#lib/server/authz.ts';
import {
	approveHandoffBrief,
	ensureHandoffBriefForClosedWon,
	requestHandoffClarification
} from '#lib/server/domain/rules.ts';
import type { PageServerLoad } from './$types';

type StakeholderRole = (typeof stakeholderRoleValues)[number];

function isDuplicateEntryError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const candidate = err as { code?: string; cause?: { code?: string } };
	return candidate.code === 'ER_DUP_ENTRY' || candidate.cause?.code === 'ER_DUP_ENTRY';
}

function isStakeholderRole(value: string): value is StakeholderRole {
	return (stakeholderRoleValues as readonly string[]).includes(value);
}

function getErrorMessage(err: unknown, fallback: string): string {
	return err instanceof Error && err.message ? err.message : fallback;
}

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const canSubmit = canSubmitHandoff(currentUser.role);
	const canReview = canReviewHandoff(currentUser.role);

	const policy = await getActiveSlaPolicy();

	// Load all Closed-Won deals and any deal that already has a handoff brief.
	let dealRows = await db
		.select({
			dealId: deal.id,
			dealTitle: deal.title,
			organizationId: deal.organizationId,
			organizationName: organization.name,
			organizationSector: organization.sector,
			stageName: pipelineStage.name,
			isClosedWon: pipelineStage.isClosedWon,
			valueIdr: deal.valueIdr,
			dealPackageId: deal.packageId,
			ownerId: deal.ownerId,
			isExpansion: deal.isExpansion,
			closedWonAt: deal.closedWonAt,
			createdAt: deal.createdAt,
			briefId: handoffBrief.id,
			briefPackageId: handoffBrief.packageId,
			briefStatus: handoffBrief.status,
			promisedDeliverables: handoffBrief.promisedDeliverables,
			specialDiscounts: handoffBrief.specialDiscounts,
			deadlinesSummary: handoffBrief.deadlinesSummary,
			constraintsNotes: handoffBrief.constraintsNotes,
			clarificationReason: handoffBrief.clarificationReason,
			rejectionCount: handoffBrief.rejectionCount,
			submittedBy: handoffBrief.submittedBy,
			submittedAt: handoffBrief.submittedAt,
			reviewedBy: handoffBrief.reviewedBy,
			reviewedAt: handoffBrief.reviewedAt,
			briefUpdatedAt: handoffBrief.updatedAt,
			accountId: clientAccount.id,
			accountStatus: clientAccount.status,
			accountManagerId: clientAccount.accountManagerId,
			portalToken: clientAccount.portalToken,
			portalEnabled: clientAccount.portalEnabled
		})
		.from(deal)
		.innerJoin(pipelineStage, eq(deal.stageId, pipelineStage.id))
		.innerJoin(organization, eq(deal.organizationId, organization.id))
		.leftJoin(handoffBrief, eq(handoffBrief.dealId, deal.id))
		.leftJoin(clientAccount, eq(clientAccount.dealId, deal.id))
		.where(or(eq(pipelineStage.isClosedWon, true), isNotNull(handoffBrief.id)))
		.orderBy(desc(deal.closedWonAt), desc(deal.updatedAt), desc(deal.id));

	// Backfill missing handoff briefs for Closed-Won deals only for roles allowed to initiate handoffs.
	const missingBriefDealIds = dealRows
		.filter((row) => row.isClosedWon && row.briefId === null)
		.map((row) => row.dealId);

	if (canSubmit && missingBriefDealIds.length > 0) {
		await Promise.all(missingBriefDealIds.map((id) => ensureHandoffBriefForClosedWon(id)));
		dealRows = await db
			.select({
				dealId: deal.id,
				dealTitle: deal.title,
				organizationId: deal.organizationId,
				organizationName: organization.name,
				organizationSector: organization.sector,
				stageName: pipelineStage.name,
				isClosedWon: pipelineStage.isClosedWon,
				valueIdr: deal.valueIdr,
				dealPackageId: deal.packageId,
				ownerId: deal.ownerId,
				isExpansion: deal.isExpansion,
				closedWonAt: deal.closedWonAt,
				createdAt: deal.createdAt,
				briefId: handoffBrief.id,
				briefPackageId: handoffBrief.packageId,
				briefStatus: handoffBrief.status,
				promisedDeliverables: handoffBrief.promisedDeliverables,
				specialDiscounts: handoffBrief.specialDiscounts,
				deadlinesSummary: handoffBrief.deadlinesSummary,
				constraintsNotes: handoffBrief.constraintsNotes,
				clarificationReason: handoffBrief.clarificationReason,
				rejectionCount: handoffBrief.rejectionCount,
				submittedBy: handoffBrief.submittedBy,
				submittedAt: handoffBrief.submittedAt,
				reviewedBy: handoffBrief.reviewedBy,
				reviewedAt: handoffBrief.reviewedAt,
				briefUpdatedAt: handoffBrief.updatedAt,
				accountId: clientAccount.id,
				accountStatus: clientAccount.status,
				accountManagerId: clientAccount.accountManagerId,
				portalToken: clientAccount.portalToken,
				portalEnabled: clientAccount.portalEnabled
			})
			.from(deal)
			.innerJoin(pipelineStage, eq(deal.stageId, pipelineStage.id))
			.innerJoin(organization, eq(deal.organizationId, organization.id))
			.leftJoin(handoffBrief, eq(handoffBrief.dealId, deal.id))
			.leftJoin(clientAccount, eq(clientAccount.dealId, deal.id))
			.where(or(eq(pipelineStage.isClosedWon, true), isNotNull(handoffBrief.id)))
			.orderBy(desc(deal.closedWonAt), desc(deal.updatedAt), desc(deal.id));
	}

	const dealIds = dealRows.map((row) => row.dealId);
	const orgIds = Array.from(new Set(dealRows.map((row) => row.organizationId)));

	const [packages, internalUsers, orgContacts, stakeholderRows] = await Promise.all([
		db
			.select({
				id: servicePackage.id,
				name: servicePackage.name,
				description: servicePackage.description,
				defaultSlaDays: servicePackage.defaultSlaDays
			})
			.from(servicePackage)
			.orderBy(asc(servicePackage.name), asc(servicePackage.id)),
		db
			.select({
				id: user.id,
				name: user.name,
				email: user.email,
				role: user.role
			})
			.from(user)
			.orderBy(asc(user.name), asc(user.email)),
		orgIds.length > 0
			? db
					.select({
						id: contact.id,
						organizationId: contact.organizationId,
						name: contact.name,
						email: contact.email,
						phone: contact.phone,
						title: contact.title,
						isDecisionMaker: contact.isDecisionMaker
					})
					.from(contact)
					.where(inArray(contact.organizationId, orgIds))
					.orderBy(desc(contact.isDecisionMaker), asc(contact.name), asc(contact.id))
			: Promise.resolve([]),
		dealIds.length > 0
			? db
					.select({
						id: dealStakeholder.id,
						dealId: dealStakeholder.dealId,
						contactId: dealStakeholder.contactId,
						roleType: dealStakeholder.roleType,
						notes: dealStakeholder.notes,
						contactName: contact.name,
						contactEmail: contact.email,
						contactPhone: contact.phone,
						contactTitle: contact.title
					})
					.from(dealStakeholder)
					.innerJoin(contact, eq(dealStakeholder.contactId, contact.id))
					.where(inArray(dealStakeholder.dealId, dealIds))
					.orderBy(asc(dealStakeholder.id))
			: Promise.resolve([])
	]);

	const userMap = new Map(internalUsers.map((u) => [u.id, u.name]));
	const packageMap = new Map(packages.map((p) => [p.id, p]));
	const accountManagers = internalUsers.filter((u) => u.role === 'am' || u.role === 'admin');

	const contactsByOrg = new Map<
		number,
		Array<{
			id: number;
			name: string;
			email: string | null;
			phone: string | null;
			title: string | null;
			isDecisionMaker: boolean;
		}>
	>();
	for (const c of orgContacts) {
		const item = {
			id: c.id,
			name: c.name,
			email: c.email,
			phone: c.phone,
			title: c.title,
			isDecisionMaker: c.isDecisionMaker
		};
		const list = contactsByOrg.get(c.organizationId);
		if (list) list.push(item);
		else contactsByOrg.set(c.organizationId, [item]);
	}

	const stakeholdersByDeal = new Map<
		number,
		Array<{
			id: number;
			contactId: number;
			contactName: string;
			contactEmail: string | null;
			contactPhone: string | null;
			contactTitle: string | null;
			roleType: StakeholderRole;
			notes: string | null;
		}>
	>();
	for (const s of stakeholderRows) {
		const item = {
			id: s.id,
			contactId: s.contactId,
			contactName: s.contactName,
			contactEmail: s.contactEmail,
			contactPhone: s.contactPhone,
			contactTitle: s.contactTitle,
			roleType: s.roleType,
			notes: s.notes
		};
		const list = stakeholdersByDeal.get(s.dealId);
		if (list) list.push(item);
		else stakeholdersByDeal.set(s.dealId, [item]);
	}

	const items = dealRows.map((row) => {
		const resolvedPackageId = row.briefPackageId ?? row.dealPackageId ?? null;
		const resolvedPackage = resolvedPackageId !== null ? packageMap.get(resolvedPackageId) : null;

		return {
			dealId: row.dealId,
			dealTitle: row.dealTitle,
			organizationId: row.organizationId,
			organizationName: row.organizationName,
			organizationSector: row.organizationSector,
			stageName: row.stageName,
			isClosedWon: row.isClosedWon,
			isExpansion: row.isExpansion,
			valueIdr: row.valueIdr,
			ownerId: row.ownerId,
			ownerName: row.ownerId ? (userMap.get(row.ownerId) ?? null) : null,
			closedWonAt: (row.closedWonAt ?? row.createdAt).toISOString(),
			briefId: row.briefId,
			status: row.briefStatus ?? 'draft',
			packageId: resolvedPackageId,
			packageName: resolvedPackage?.name ?? null,
			packageSlaDays: resolvedPackage?.defaultSlaDays ?? null,
			promisedDeliverables: row.promisedDeliverables ?? '',
			specialDiscounts: row.specialDiscounts ?? '',
			deadlinesSummary: row.deadlinesSummary ?? '',
			constraintsNotes: row.constraintsNotes ?? '',
			clarificationReason: row.clarificationReason ?? null,
			rejectionCount: row.rejectionCount ?? 0,
			submittedByName: row.submittedBy ? (userMap.get(row.submittedBy) ?? null) : null,
			submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
			reviewedByName: row.reviewedBy ? (userMap.get(row.reviewedBy) ?? null) : null,
			reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
			briefUpdatedAt: row.briefUpdatedAt ? row.briefUpdatedAt.toISOString() : null,
			accountId: row.accountId,
			accountStatus: row.accountStatus,
			accountManagerName: row.accountManagerId ? (userMap.get(row.accountManagerId) ?? null) : null,
			portalToken: row.portalToken,
			portalEnabled: row.portalEnabled ?? false,
			contacts: contactsByOrg.get(row.organizationId) ?? [],
			stakeholders: stakeholdersByDeal.get(row.dealId) ?? []
		};
	});

	return {
		user: {
			id: currentUser.id,
			name: currentUser.name,
			role: currentUser.role,
			canSubmit,
			canReview
		},
		slaPolicy: {
			handoffReviewHours: policy.handoffReviewHours,
			onboardingTargetDays: policy.onboardingTargetDays
		},
		items,
		packages,
		accountManagers
	};
};

async function resolveBriefForSalesEdit(fd: FormData) {
	const briefId = parseIntId(fd.get('briefId'));
	const dealId = parseIntId(fd.get('dealId'));

	if (briefId !== null) {
		const [existing] = await db
			.select()
			.from(handoffBrief)
			.where(eq(handoffBrief.id, briefId))
			.limit(1);
		if (existing) return existing;
	}

	if (dealId !== null) {
		const [dealRow] = await db
			.select({ id: deal.id, isClosedWon: pipelineStage.isClosedWon })
			.from(deal)
			.innerJoin(pipelineStage, eq(deal.stageId, pipelineStage.id))
			.where(eq(deal.id, dealId))
			.limit(1);
		if (!dealRow || !dealRow.isClosedWon) {
			return null;
		}
		return ensureHandoffBriefForClosedWon(dealId);
	}

	return null;
}

export const actions: Actions = {
	saveBrief: async (event) => {
		requireRole(event, ['sales', 'admin']);
		const fd = await event.request.formData();

		const brief = await resolveBriefForSalesEdit(fd);
		if (!brief) {
			return fail(404, {
				action: 'saveBrief' as const,
				message: 'Handoff brief atau deal Closed-Won tidak ditemukan.'
			});
		}

		if (brief.status === 'approved') {
			return fail(409, {
				action: 'saveBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				message: 'Brief yang sudah disetujui tidak dapat diubah lagi.'
			});
		}

		if (brief.status === 'submitted') {
			return fail(409, {
				action: 'saveBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				message: 'Brief sedang menunggu review Account Manager dan tidak dapat diubah sementara.'
			});
		}

		const rawPackageId = parseString(fd, 'packageId');
		let packageId: number | null = null;
		if (rawPackageId !== '') {
			packageId = parseIntId(rawPackageId);
			if (packageId === null) {
				return fail(400, {
					action: 'saveBrief' as const,
					dealId: brief.dealId,
					briefId: brief.id,
					fieldErrors: { packageId: 'Paket layanan tidak valid.' },
					message: 'Paket layanan yang dipilih tidak valid.'
				});
			}
			const [pkg] = await db
				.select({ id: servicePackage.id })
				.from(servicePackage)
				.where(eq(servicePackage.id, packageId))
				.limit(1);
			if (!pkg) {
				return fail(400, {
					action: 'saveBrief' as const,
					dealId: brief.dealId,
					briefId: brief.id,
					fieldErrors: { packageId: 'Paket layanan tidak ditemukan.' },
					message: 'Paket layanan yang dipilih tidak ditemukan.'
				});
			}
		}

		const promisedDeliverables = parseString(fd, 'promisedDeliverables', { maxLen: 5000 });
		const specialDiscounts = parseString(fd, 'specialDiscounts', { maxLen: 2000 }) || null;
		const deadlinesSummary = parseString(fd, 'deadlinesSummary', { maxLen: 2000 }) || null;
		const constraintsNotes = parseString(fd, 'constraintsNotes', { maxLen: 5000 }) || null;

		const [updated] = await db
			.update(handoffBrief)
			.set({
				packageId,
				promisedDeliverables,
				specialDiscounts,
				deadlinesSummary,
				constraintsNotes
			})
			.where(
				and(
					eq(handoffBrief.id, brief.id),
					ne(handoffBrief.status, 'approved'),
					ne(handoffBrief.status, 'submitted')
				)
			);

		if (updated.affectedRows !== 1) {
			return fail(409, {
				action: 'saveBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				message: 'Status handoff brief sudah berubah. Muat ulang halaman untuk melanjutkan.'
			});
		}

		return {
			action: 'saveBrief' as const,
			ok: true,
			dealId: brief.dealId,
			briefId: brief.id,
			message: 'Draf handoff brief berhasil disimpan.'
		};
	},

	submitBrief: async (event) => {
		const currentUser = requireRole(event, ['sales', 'admin']);
		const fd = await event.request.formData();

		const brief = await resolveBriefForSalesEdit(fd);
		if (!brief) {
			return fail(404, {
				action: 'submitBrief' as const,
				message: 'Handoff brief atau deal Closed-Won tidak ditemukan.'
			});
		}

		if (brief.status === 'approved') {
			return fail(409, {
				action: 'submitBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				message: 'Brief yang sudah disetujui tidak dapat diajukan ulang.'
			});
		}

		if (brief.status === 'submitted') {
			return fail(409, {
				action: 'submitBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				message: 'Brief sudah diajukan dan sedang menunggu review Account Manager.'
			});
		}

		const rawPackageId = parseString(fd, 'packageId');
		const packageId = parseIntId(rawPackageId);
		const promisedDeliverables = parseString(fd, 'promisedDeliverables', { maxLen: 5000 });
		const specialDiscounts = parseString(fd, 'specialDiscounts', { maxLen: 2000 }) || null;
		const deadlinesSummary = parseString(fd, 'deadlinesSummary', { maxLen: 2000 }) || null;
		const constraintsNotes = parseString(fd, 'constraintsNotes', { maxLen: 5000 }) || null;

		const fieldErrors: Record<string, string> = {};
		if (packageId === null) {
			fieldErrors.packageId = 'Pilih paket layanan sebelum mengajukan review.';
		}
		if (!promisedDeliverables) {
			fieldErrors.promisedDeliverables = 'Deliverables yang dijanjikan wajib diisi.';
		}

		if (Object.keys(fieldErrors).length > 0) {
			return fail(400, {
				action: 'submitBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				fieldErrors,
				message: 'Lengkapi paket layanan dan deliverables wajib sebelum mengajukan review.'
			});
		}

		const [pkg] = await db
			.select({ id: servicePackage.id })
			.from(servicePackage)
			.where(eq(servicePackage.id, packageId!))
			.limit(1);
		if (!pkg) {
			return fail(400, {
				action: 'submitBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				fieldErrors: { packageId: 'Paket layanan tidak ditemukan.' },
				message: 'Paket layanan yang dipilih tidak ditemukan.'
			});
		}

		const [updated] = await db
			.update(handoffBrief)
			.set({
				packageId,
				promisedDeliverables,
				specialDiscounts,
				deadlinesSummary,
				constraintsNotes,
				status: 'submitted',
				submittedBy: currentUser.id,
				submittedAt: new Date()
			})
			.where(
				and(
					eq(handoffBrief.id, brief.id),
					ne(handoffBrief.status, 'approved'),
					ne(handoffBrief.status, 'submitted')
				)
			);

		if (updated.affectedRows !== 1) {
			return fail(409, {
				action: 'submitBrief' as const,
				dealId: brief.dealId,
				briefId: brief.id,
				message: 'Status handoff brief sudah berubah. Muat ulang halaman untuk melanjutkan.'
			});
		}

		return {
			action: 'submitBrief' as const,
			ok: true,
			dealId: brief.dealId,
			briefId: brief.id,
			message: 'Handoff brief diajukan dan siap ditinjau Account Manager.'
		};
	},

	approveBrief: async (event) => {
		const currentUser = requireRole(event, ['am', 'admin']);
		const fd = await event.request.formData();

		const briefId = parseIntId(fd.get('briefId'));
		const dealId = parseIntId(fd.get('dealId')) ?? undefined;
		const accountManagerId = parseString(fd, 'accountManagerId', { maxLen: 64 });

		if (briefId === null) {
			return fail(400, {
				action: 'approveBrief' as const,
				dealId,
				message: 'ID handoff brief tidak valid.'
			});
		}

		if (!accountManagerId) {
			return fail(400, {
				action: 'approveBrief' as const,
				dealId,
				briefId,
				fieldErrors: { accountManagerId: 'Pilih Account Manager penanggung jawab.' },
				message: 'Pilih Account Manager sebelum mengaktifkan akun klien.'
			});
		}

		const [manager] = await db
			.select({ id: user.id, role: user.role })
			.from(user)
			.where(and(eq(user.id, accountManagerId), inArray(user.role, ['am', 'admin'])))
			.limit(1);
		if (!manager) {
			return fail(400, {
				action: 'approveBrief' as const,
				dealId,
				briefId,
				fieldErrors: { accountManagerId: 'Account Manager yang dipilih tidak valid.' },
				message: 'Account Manager harus berasal dari tim AM atau Admin Ops.'
			});
		}

		try {
			const result = await approveHandoffBrief({
				briefId,
				reviewerId: currentUser.id,
				accountManagerId: manager.id
			});

			return {
				action: 'approveBrief' as const,
				ok: true,
				dealId,
				briefId,
				accountId: result.accountId,
				portalToken: result.portalToken,
				message: 'Handoff brief diterima. Akun klien, tugas onboarding, dan portal siap digunakan.'
			};
		} catch (err) {
			return fail(409, {
				action: 'approveBrief' as const,
				dealId,
				briefId,
				message: getErrorMessage(err, 'Gagal menyetujui handoff brief.')
			});
		}
	},

	requestClarification: async (event) => {
		const currentUser = requireRole(event, ['am', 'admin']);
		const fd = await event.request.formData();

		const briefId = parseIntId(fd.get('briefId'));
		const dealId = parseIntId(fd.get('dealId')) ?? undefined;
		const reason = parseString(fd, 'reason', { maxLen: 2000 });

		if (briefId === null) {
			return fail(400, {
				action: 'requestClarification' as const,
				dealId,
				message: 'ID handoff brief tidak valid.'
			});
		}

		if (!reason) {
			return fail(400, {
				action: 'requestClarification' as const,
				dealId,
				briefId,
				fieldErrors: { reason: 'Alasan klarifikasi wajib diisi.' },
				message: 'Jelaskan poin yang perlu diklarifikasi oleh tim Sales.'
			});
		}

		try {
			await requestHandoffClarification({
				briefId,
				reviewerId: currentUser.id,
				reason
			});

			return {
				action: 'requestClarification' as const,
				ok: true,
				dealId,
				briefId,
				message: 'Permintaan klarifikasi berhasil dikirim kembali ke tim Sales.'
			};
		} catch (err) {
			return fail(409, {
				action: 'requestClarification' as const,
				dealId,
				briefId,
				message: getErrorMessage(err, 'Gagal mengirim permintaan klarifikasi.')
			});
		}
	},

	addStakeholder: async (event) => {
		requireRole(event, ['sales', 'admin']);
		const fd = await event.request.formData();

		const dealId = parseIntId(fd.get('dealId'));
		const contactId = parseIntId(fd.get('contactId'));
		const rawRoleType = parseString(fd, 'roleType');
		const notes = parseString(fd, 'notes', { maxLen: 1000 }) || null;

		if (dealId === null) {
			return fail(400, {
				action: 'addStakeholder' as const,
				message: 'ID deal tidak valid.'
			});
		}

		const fieldErrors: Record<string, string> = {};
		if (contactId === null) {
			fieldErrors.contactId = 'Pilih kontak dari organisasi klien.';
		}
		if (!isStakeholderRole(rawRoleType)) {
			fieldErrors.roleType = 'Pilih peran stakeholder yang valid.';
		}
		if (Object.keys(fieldErrors).length > 0) {
			return fail(400, {
				action: 'addStakeholder' as const,
				dealId,
				fieldErrors,
				message: 'Lengkapi kontak dan peran stakeholder.'
			});
		}

		const [dealRow] = await db
			.select({
				id: deal.id,
				organizationId: deal.organizationId,
				briefStatus: handoffBrief.status
			})
			.from(deal)
			.leftJoin(handoffBrief, eq(handoffBrief.dealId, deal.id))
			.where(eq(deal.id, dealId))
			.limit(1);

		if (!dealRow) {
			return fail(404, {
				action: 'addStakeholder' as const,
				dealId,
				message: 'Deal tidak ditemukan.'
			});
		}

		if (dealRow.briefStatus === 'approved') {
			return fail(409, {
				action: 'addStakeholder' as const,
				dealId,
				message: 'Stakeholder tidak dapat diubah setelah handoff brief disetujui.'
			});
		}

		const [contactRow] = await db
			.select({ id: contact.id, organizationId: contact.organizationId })
			.from(contact)
			.where(and(eq(contact.id, contactId!), eq(contact.organizationId, dealRow.organizationId)))
			.limit(1);

		if (!contactRow) {
			return fail(400, {
				action: 'addStakeholder' as const,
				dealId,
				fieldErrors: { contactId: 'Kontak harus berasal dari organisasi klien ini.' },
				message: 'Kontak tidak ditemukan pada organisasi klien terkait.'
			});
		}

		try {
			await db.insert(dealStakeholder).values({
				dealId: dealRow.id,
				contactId: contactRow.id,
				roleType: rawRoleType as StakeholderRole,
				notes
			});
		} catch (err) {
			if (isDuplicateEntryError(err)) {
				return fail(409, {
					action: 'addStakeholder' as const,
					dealId,
					message: 'Kontak ini sudah terdaftar sebagai stakeholder pada deal ini.'
				});
			}
			throw err;
		}

		return {
			action: 'addStakeholder' as const,
			ok: true,
			dealId,
			message: 'Stakeholder berhasil ditambahkan.'
		};
	},

	removeStakeholder: async (event) => {
		requireRole(event, ['sales', 'admin']);
		const fd = await event.request.formData();

		const stakeholderId = parseIntId(fd.get('stakeholderId'));
		const requestedDealId = parseIntId(fd.get('dealId'));

		if (stakeholderId === null) {
			return fail(400, {
				action: 'removeStakeholder' as const,
				dealId: requestedDealId ?? undefined,
				message: 'ID stakeholder tidak valid.'
			});
		}

		const [existing] = await db
			.select({
				id: dealStakeholder.id,
				dealId: dealStakeholder.dealId,
				briefStatus: handoffBrief.status
			})
			.from(dealStakeholder)
			.innerJoin(deal, eq(dealStakeholder.dealId, deal.id))
			.leftJoin(handoffBrief, eq(handoffBrief.dealId, deal.id))
			.where(eq(dealStakeholder.id, stakeholderId))
			.limit(1);

		if (!existing || (requestedDealId !== null && existing.dealId !== requestedDealId)) {
			return fail(404, {
				action: 'removeStakeholder' as const,
				dealId: requestedDealId ?? undefined,
				message: 'Data stakeholder tidak ditemukan.'
			});
		}

		if (existing.briefStatus === 'approved') {
			return fail(409, {
				action: 'removeStakeholder' as const,
				dealId: existing.dealId,
				message: 'Stakeholder tidak dapat dihapus setelah handoff brief disetujui.'
			});
		}

		await db.delete(dealStakeholder).where(eq(dealStakeholder.id, existing.id));

		return {
			action: 'removeStakeholder' as const,
			ok: true,
			dealId: existing.dealId,
			message: 'Stakeholder berhasil dihapus.'
		};
	}
};
