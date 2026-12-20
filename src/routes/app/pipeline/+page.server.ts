import { fail } from '@sveltejs/kit';
import { and, asc, count, desc, eq, ne, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import {
	canEditPipeline,
	parseBigIntIdr,
	parseIntId,
	parseSafeUrl,
	parseString,
	requireRole,
	requireUser
} from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import {
	clientAccount,
	contact,
	deal,
	dealStakeholder,
	handoffBrief,
	lead,
	leadStatusValues,
	organization,
	pipelineStage,
	proposalQuote,
	quoteStatusValues,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { ensureHandoffBriefForClosedWon } from '#lib/server/domain/rules.ts';
import type {
	HandoffStatus,
	LeadRow,
	LeadStatus,
	PipelineDealRow,
	QuoteRow,
	QuoteStatus
} from '#lib/sections/pipeline/types.ts';

const ALLOWED_EDIT_ROLES = ['sales', 'admin'] as const;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseCheckbox(fd: FormData, key: string): boolean {
	const raw = fd.get(key);
	if (typeof raw !== 'string') return false;
	return raw === 'true' || raw === 'on' || raw === '1';
}

function parseOptionalId(raw: FormDataEntryValue | null): number | null | 'invalid' {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed || trimmed === 'none') return null;
	const parsed = parseIntId(trimmed);
	return parsed === null ? 'invalid' : parsed;
}

function parseOptionalOwnerId(raw: FormDataEntryValue | null): string | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed || trimmed === 'none') return null;
	return trimmed.slice(0, 36);
}

function parseProbability(raw: FormDataEntryValue | null, fallback: number): number | null {
	if (typeof raw !== 'string' || !raw.trim()) return fallback;
	const num = Number(raw.trim());
	if (!Number.isInteger(num) || num < 0 || num > 100) return null;
	return num;
}

function parseQuoteStatus(raw: FormDataEntryValue | null): QuoteStatus | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim() as QuoteStatus;
	return quoteStatusValues.includes(trimmed) ? trimmed : null;
}

function parseEditableLeadStatus(
	raw: FormDataEntryValue | null
): Exclude<LeadStatus, 'converted'> | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (trimmed === 'new' || trimmed === 'qualified' || trimmed === 'disqualified') {
		return trimmed;
	}
	return null;
}

function parseOptionalDate(raw: FormDataEntryValue | null): string | null | 'invalid' {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed) return null;
	if (!DATE_PATTERN.test(trimmed)) return 'invalid';
	const parsed = new Date(`${trimmed}T00:00:00Z`);
	if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
		return 'invalid';
	}
	return trimmed;
}

function isForeignKeyConstraintError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const candidate = err as { code?: string; cause?: { code?: string } };
	return (
		candidate.code === 'ER_ROW_IS_REFERENCED_2' ||
		candidate.cause?.code === 'ER_ROW_IS_REFERENCED_2' ||
		candidate.code === 'ER_ROW_IS_REFERENCED' ||
		candidate.cause?.code === 'ER_ROW_IS_REFERENCED'
	);
}

class DomainRuleError extends Error {}

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const canEdit = canEditPipeline(currentUser.role);

	const [stages, packages, users, orgs, contacts, rawLeads, rawDeals, rawQuotes, accounts, briefs] =
		await Promise.all([
			db
				.select({
					id: pipelineStage.id,
					name: pipelineStage.name,
					slug: pipelineStage.slug,
					position: pipelineStage.position,
					requiresQuote: pipelineStage.requiresQuote,
					isClosedWon: pipelineStage.isClosedWon,
					isClosedLost: pipelineStage.isClosedLost,
					defaultProbability: pipelineStage.defaultProbability
				})
				.from(pipelineStage)
				.orderBy(asc(pipelineStage.position), asc(pipelineStage.id)),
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
				.orderBy(asc(user.name)),
			db
				.select({
					id: organization.id,
					name: organization.name,
					sector: organization.sector,
					website: organization.website,
					notes: organization.notes,
					createdAt: organization.createdAt
				})
				.from(organization)
				.orderBy(asc(organization.name), asc(organization.id)),
			db
				.select({
					id: contact.id,
					organizationId: contact.organizationId,
					name: contact.name,
					email: contact.email,
					phone: contact.phone,
					title: contact.title,
					isDecisionMaker: contact.isDecisionMaker,
					createdAt: contact.createdAt
				})
				.from(contact)
				.orderBy(desc(contact.isDecisionMaker), asc(contact.name), asc(contact.id)),
			db.select().from(lead).orderBy(desc(lead.createdAt), desc(lead.id)),
			db.select().from(deal).orderBy(desc(deal.updatedAt), desc(deal.id)),
			db
				.select({
					id: proposalQuote.id,
					dealId: proposalQuote.dealId,
					title: proposalQuote.title,
					amountIdr: proposalQuote.amountIdr,
					termsSummary: proposalQuote.termsSummary,
					status: proposalQuote.status,
					createdAt: proposalQuote.createdAt
				})
				.from(proposalQuote)
				.orderBy(desc(proposalQuote.createdAt), desc(proposalQuote.id)),
			db
				.select({
					id: clientAccount.id,
					dealId: clientAccount.dealId
				})
				.from(clientAccount),
			db
				.select({
					dealId: handoffBrief.dealId,
					status: handoffBrief.status
				})
				.from(handoffBrief)
		]);

	const orgNameById = new Map(orgs.map((o) => [o.id, o.name]));
	const stageNameById = new Map(stages.map((s) => [s.id, s.name]));
	const packageNameById = new Map(packages.map((p) => [p.id, p.name]));
	const userNameById = new Map(users.map((u) => [u.id, u.name]));
	const accountIdByDealId = new Map(accounts.map((a) => [a.dealId, a.id]));
	const handoffByDealId = new Map<number, HandoffStatus>(briefs.map((b) => [b.dealId, b.status]));

	const quotesByDealId = new Map<number, QuoteRow[]>();
	for (const q of rawQuotes) {
		const list = quotesByDealId.get(q.dealId);
		if (list) list.push(q);
		else quotesByDealId.set(q.dealId, [q]);
	}

	const deals: PipelineDealRow[] = rawDeals.map((d) => {
		const dealQuotes = quotesByDealId.get(d.id) ?? [];
		const accountId = accountIdByDealId.get(d.id) ?? null;
		return {
			id: d.id,
			organizationId: d.organizationId,
			organizationName: orgNameById.get(d.organizationId) ?? 'Organisasi tidak ditemukan',
			stageId: d.stageId,
			stageName: stageNameById.get(d.stageId) ?? '-',
			packageId: d.packageId,
			packageName: d.packageId !== null ? (packageNameById.get(d.packageId) ?? null) : null,
			ownerId: d.ownerId,
			ownerName: d.ownerId !== null ? (userNameById.get(d.ownerId) ?? null) : null,
			sourceDealId: d.sourceDealId,
			sourceAccountId: d.sourceAccountId,
			title: d.title,
			valueIdr: d.valueIdr,
			probability: d.probability,
			expectedCloseDate: d.expectedCloseDate,
			isLocked: d.isLocked,
			isExpansion: d.isExpansion,
			closedWonAt: d.closedWonAt,
			createdAt: d.createdAt,
			updatedAt: d.updatedAt,
			hasClientAccount: accountId !== null,
			clientAccountId: accountId,
			handoffStatus: handoffByDealId.get(d.id) ?? null,
			quoteCount: dealQuotes.length,
			quotes: dealQuotes
		};
	});

	const leads: LeadRow[] = rawLeads.map((l) => ({
		id: l.id,
		organizationId: l.organizationId,
		organizationName:
			l.organizationId !== null ? (orgNameById.get(l.organizationId) ?? null) : null,
		ownerId: l.ownerId,
		ownerName: l.ownerId !== null ? (userNameById.get(l.ownerId) ?? null) : null,
		companyName: l.companyName,
		contactName: l.contactName,
		contactEmail: l.contactEmail,
		source: l.source,
		status: l.status,
		notes: l.notes,
		createdAt: l.createdAt
	}));

	return {
		user: {
			id: currentUser.id,
			name: currentUser.name,
			email: currentUser.email,
			role: currentUser.role
		},
		canEdit,
		stages,
		packages,
		users,
		orgs,
		contacts,
		leads,
		deals
	};
};

export const actions: Actions = {
	moveDeal: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const dealId = parseIntId(fd.get('dealId'));
		const targetStageId = parseIntId(fd.get('targetStageId'));
		if (!dealId || !targetStageId) {
			return fail(400, {
				ok: false,
				action: 'moveDeal',
				message: 'Data deal atau tahap tujuan tidak valid.'
			});
		}

		const [dealRow] = await db.select().from(deal).where(eq(deal.id, dealId)).limit(1);
		if (!dealRow) {
			return fail(404, { ok: false, action: 'moveDeal', message: 'Deal tidak ditemukan.' });
		}

		if (dealRow.isLocked) {
			return fail(400, {
				ok: false,
				action: 'moveDeal',
				dealId: dealRow.id,
				message: 'Deal yang sudah Closed-Won terkunci dan tidak dapat dipindahkan ke tahap lain.'
			});
		}

		const [targetStage] = await db
			.select()
			.from(pipelineStage)
			.where(eq(pipelineStage.id, targetStageId))
			.limit(1);
		if (!targetStage) {
			return fail(404, { ok: false, action: 'moveDeal', message: 'Tahap tujuan tidak ditemukan.' });
		}

		if (dealRow.stageId === targetStage.id) {
			return {
				action: 'moveDeal',
				dealId: dealRow.id,
				message: `Deal sudah berada di tahap ${targetStage.name}.`
			};
		}

		if (targetStage.requiresQuote) {
			const [quoteStats] = await db
				.select({ total: count(proposalQuote.id) })
				.from(proposalQuote)
				.where(eq(proposalQuote.dealId, dealRow.id));
			const totalQuotes = Number(quoteStats?.total ?? 0);
			if (totalQuotes === 0) {
				return fail(400, {
					ok: false,
					action: 'moveDeal',
					gateBlocked: true,
					dealId: dealRow.id,
					targetStageId: targetStage.id,
					dealTitle: dealRow.title,
					targetStageName: targetStage.name,
					message: `Tahap "${targetStage.name}" memerlukan minimal 1 proposal/penawaran sebelum deal "${dealRow.title}" dapat dipindahkan.`
				});
			}
		}

		if (targetStage.isClosedWon) {
			const now = new Date();
			const [result] = await db
				.update(deal)
				.set({
					stageId: targetStage.id,
					probability: 100,
					isLocked: true,
					closedWonAt: now
				})
				.where(and(eq(deal.id, dealRow.id), eq(deal.isLocked, false)));

			if (result.affectedRows !== 1) {
				return fail(400, {
					ok: false,
					action: 'moveDeal',
					dealId: dealRow.id,
					message: 'Deal sudah terkunci atau berubah. Silakan muat ulang halaman.'
				});
			}

			await ensureHandoffBriefForClosedWon(dealRow.id);

			return {
				action: 'moveDeal',
				dealId: dealRow.id,
				locked: true,
				message: `Deal "${dealRow.title}" berhasil dipindahkan ke ${targetStage.name}, dikunci otomatis, dan draf handoff brief telah disiapkan.`
			};
		}

		const nextProbability = targetStage.isClosedLost ? 0 : targetStage.defaultProbability;
		const [result] = await db
			.update(deal)
			.set({
				stageId: targetStage.id,
				probability: nextProbability
			})
			.where(and(eq(deal.id, dealRow.id), eq(deal.isLocked, false)));

		if (result.affectedRows !== 1) {
			return fail(400, {
				ok: false,
				action: 'moveDeal',
				dealId: dealRow.id,
				message: 'Deal sudah terkunci atau berubah. Silakan muat ulang halaman.'
			});
		}

		return {
			action: 'moveDeal',
			dealId: dealRow.id,
			message: `Deal "${dealRow.title}" dipindahkan ke tahap ${targetStage.name}.`
		};
	},

	createDeal: async (event) => {
		const currentUser = requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const title = parseString(fd, 'title', { maxLen: 200 });
		const organizationId = parseIntId(fd.get('organizationId'));
		const packageId = parseOptionalId(fd.get('packageId'));
		const rawStageId = parseOptionalId(fd.get('stageId'));
		const rawOwnerId = parseOptionalOwnerId(fd.get('ownerId'));
		const valueIdr = parseBigIntIdr(fd.get('valueIdr'));
		const expectedCloseDate = parseOptionalDate(fd.get('expectedCloseDate'));
		const isExpansion = parseCheckbox(fd, 'isExpansion');

		if (!title) {
			return fail(400, { ok: false, action: 'createDeal', message: 'Judul deal wajib diisi.' });
		}
		if (!organizationId) {
			return fail(400, { ok: false, action: 'createDeal', message: 'Organisasi wajib dipilih.' });
		}
		if (packageId === 'invalid') {
			return fail(400, { ok: false, action: 'createDeal', message: 'Paket layanan tidak valid.' });
		}
		if (rawStageId === 'invalid') {
			return fail(400, { ok: false, action: 'createDeal', message: 'Tahap pipeline tidak valid.' });
		}
		if (valueIdr === null) {
			return fail(400, {
				ok: false,
				action: 'createDeal',
				message: 'Nilai deal harus berupa angka rupiah bulat (>= 0).'
			});
		}
		if (expectedCloseDate === 'invalid') {
			return fail(400, {
				ok: false,
				action: 'createDeal',
				message: 'Format target tanggal closing tidak valid.'
			});
		}

		const [orgRow] = await db
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.id, organizationId))
			.limit(1);
		if (!orgRow) {
			return fail(404, { ok: false, action: 'createDeal', message: 'Organisasi tidak ditemukan.' });
		}

		if (packageId !== null) {
			const [pkgRow] = await db
				.select({ id: servicePackage.id })
				.from(servicePackage)
				.where(eq(servicePackage.id, packageId))
				.limit(1);
			if (!pkgRow) {
				return fail(404, {
					ok: false,
					action: 'createDeal',
					message: 'Paket layanan tidak ditemukan.'
				});
			}
		}

		let targetStage;
		if (rawStageId !== null) {
			const [foundStage] = await db
				.select()
				.from(pipelineStage)
				.where(eq(pipelineStage.id, rawStageId))
				.limit(1);
			targetStage = foundStage;
		} else {
			const [defaultStage] = await db
				.select()
				.from(pipelineStage)
				.where(
					and(
						eq(pipelineStage.isClosedWon, false),
						eq(pipelineStage.isClosedLost, false),
						eq(pipelineStage.requiresQuote, false)
					)
				)
				.orderBy(asc(pipelineStage.position), asc(pipelineStage.id))
				.limit(1);
			targetStage = defaultStage;
		}

		if (!targetStage) {
			return fail(400, {
				ok: false,
				action: 'createDeal',
				message: 'Tahap pipeline awal belum tersedia. Pilih tahap yang valid atau hubungi admin.'
			});
		}
		if (targetStage.requiresQuote) {
			return fail(400, {
				ok: false,
				action: 'createDeal',
				message: `Deal baru tidak dapat langsung dibuat di tahap "${targetStage.name}" karena memerlukan penawaran terlebih dahulu.`
			});
		}
		if (targetStage.isClosedWon) {
			return fail(400, {
				ok: false,
				action: 'createDeal',
				message: 'Deal baru tidak dapat langsung dibuat dengan status Closed-Won.'
			});
		}

		const ownerId = rawOwnerId ?? currentUser.id;
		const [ownerRow] = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(user.id, ownerId))
			.limit(1);
		if (!ownerRow) {
			return fail(400, {
				ok: false,
				action: 'createDeal',
				message: 'Pemilik deal tidak ditemukan.'
			});
		}

		const defaultProb = targetStage.isClosedLost ? 0 : targetStage.defaultProbability;
		const probability = parseProbability(fd.get('probability'), defaultProb);
		if (probability === null) {
			return fail(400, {
				ok: false,
				action: 'createDeal',
				message: 'Probabilitas harus berupa bilangan bulat antara 0 sampai 100.'
			});
		}

		const [inserted] = await db.insert(deal).values({
			organizationId,
			stageId: targetStage.id,
			packageId,
			ownerId,
			title,
			valueIdr,
			probability: targetStage.isClosedLost ? 0 : probability,
			expectedCloseDate,
			isLocked: false,
			isExpansion
		});

		return {
			action: 'createDeal',
			dealId: Number(inserted.insertId),
			message: `Deal "${title}" berhasil dibuat di tahap ${targetStage.name}.`
		};
	},

	updateDeal: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const dealId = parseIntId(fd.get('dealId'));
		if (!dealId) {
			return fail(400, { ok: false, action: 'updateDeal', message: 'ID deal tidak valid.' });
		}

		const [dealRow] = await db.select().from(deal).where(eq(deal.id, dealId)).limit(1);
		if (!dealRow) {
			return fail(404, { ok: false, action: 'updateDeal', message: 'Deal tidak ditemukan.' });
		}

		if (dealRow.isLocked) {
			return fail(400, {
				ok: false,
				action: 'updateDeal',
				dealId: dealRow.id,
				message:
					'Deal yang sudah Closed-Won terkunci. Judul, nilai finansial, dan paket layanan tidak dapat diubah.'
			});
		}

		const title = parseString(fd, 'title', { maxLen: 200 });
		const organizationId = parseIntId(fd.get('organizationId'));
		const packageId = parseOptionalId(fd.get('packageId'));
		const ownerId = parseOptionalOwnerId(fd.get('ownerId'));
		const valueIdr = parseBigIntIdr(fd.get('valueIdr'));
		const probability = parseProbability(fd.get('probability'), dealRow.probability);
		const expectedCloseDate = parseOptionalDate(fd.get('expectedCloseDate'));
		const isExpansion = parseCheckbox(fd, 'isExpansion');

		if (!title) {
			return fail(400, { ok: false, action: 'updateDeal', message: 'Judul deal wajib diisi.' });
		}
		if (!organizationId) {
			return fail(400, { ok: false, action: 'updateDeal', message: 'Organisasi wajib dipilih.' });
		}
		if (packageId === 'invalid') {
			return fail(400, { ok: false, action: 'updateDeal', message: 'Paket layanan tidak valid.' });
		}
		if (valueIdr === null) {
			return fail(400, {
				ok: false,
				action: 'updateDeal',
				message: 'Nilai deal harus berupa angka rupiah bulat (>= 0).'
			});
		}
		if (probability === null) {
			return fail(400, {
				ok: false,
				action: 'updateDeal',
				message: 'Probabilitas harus berupa bilangan bulat antara 0 sampai 100.'
			});
		}
		if (expectedCloseDate === 'invalid') {
			return fail(400, {
				ok: false,
				action: 'updateDeal',
				message: 'Format target tanggal closing tidak valid.'
			});
		}

		const [orgRow] = await db
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.id, organizationId))
			.limit(1);
		if (!orgRow) {
			return fail(404, { ok: false, action: 'updateDeal', message: 'Organisasi tidak ditemukan.' });
		}

		if (packageId !== null) {
			const [pkgRow] = await db
				.select({ id: servicePackage.id })
				.from(servicePackage)
				.where(eq(servicePackage.id, packageId))
				.limit(1);
			if (!pkgRow) {
				return fail(404, {
					ok: false,
					action: 'updateDeal',
					message: 'Paket layanan tidak ditemukan.'
				});
			}
		}

		if (ownerId !== null) {
			const [ownerRow] = await db
				.select({ id: user.id })
				.from(user)
				.where(eq(user.id, ownerId))
				.limit(1);
			if (!ownerRow) {
				return fail(400, {
					ok: false,
					action: 'updateDeal',
					message: 'Pemilik deal tidak ditemukan.'
				});
			}
		}

		const [result] = await db
			.update(deal)
			.set({
				title,
				organizationId,
				packageId,
				ownerId,
				valueIdr,
				probability,
				expectedCloseDate,
				isExpansion
			})
			.where(and(eq(deal.id, dealRow.id), eq(deal.isLocked, false)));

		if (result.affectedRows !== 1) {
			return fail(400, {
				ok: false,
				action: 'updateDeal',
				dealId: dealRow.id,
				message: 'Deal tidak dapat diubah karena sudah terkunci.'
			});
		}

		return {
			action: 'updateDeal',
			dealId: dealRow.id,
			message: `Perubahan deal "${title}" berhasil disimpan.`
		};
	},

	deleteDeal: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const dealId = parseIntId(fd.get('dealId'));
		if (!dealId) {
			return fail(400, { ok: false, action: 'deleteDeal', message: 'ID deal tidak valid.' });
		}

		const [dealRow] = await db.select().from(deal).where(eq(deal.id, dealId)).limit(1);
		if (!dealRow) {
			return fail(404, { ok: false, action: 'deleteDeal', message: 'Deal tidak ditemukan.' });
		}

		if (dealRow.isLocked) {
			return fail(400, {
				ok: false,
				action: 'deleteDeal',
				dealId: dealRow.id,
				message: 'Deal yang sudah Closed-Won terkunci dan tidak dapat dihapus.'
			});
		}

		const [linkedAccount] = await db
			.select({ id: clientAccount.id })
			.from(clientAccount)
			.where(eq(clientAccount.dealId, dealRow.id))
			.limit(1);
		if (linkedAccount) {
			return fail(400, {
				ok: false,
				action: 'deleteDeal',
				dealId: dealRow.id,
				message: 'Deal tidak dapat dihapus karena sudah terhubung dengan akun klien.'
			});
		}

		try {
			const [result] = await db
				.delete(deal)
				.where(and(eq(deal.id, dealRow.id), eq(deal.isLocked, false)));
			if (result.affectedRows !== 1) {
				return fail(400, {
					ok: false,
					action: 'deleteDeal',
					dealId: dealRow.id,
					message: 'Deal tidak dapat dihapus karena sudah terkunci.'
				});
			}
		} catch (err) {
			if (isForeignKeyConstraintError(err)) {
				return fail(400, {
					ok: false,
					action: 'deleteDeal',
					dealId: dealRow.id,
					message: 'Deal tidak dapat dihapus karena masih dirujuk oleh data lain.'
				});
			}
			throw err;
		}

		return {
			action: 'deleteDeal',
			message: `Deal "${dealRow.title}" berhasil dihapus.`
		};
	},

	createQuote: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const dealId = parseIntId(fd.get('dealId'));
		const title = parseString(fd, 'title', { maxLen: 200 });
		const amountIdr = parseBigIntIdr(fd.get('amountIdr'));
		const termsSummary = parseString(fd, 'termsSummary', { maxLen: 2000 }) || null;
		const status = parseQuoteStatus(fd.get('status')) ?? 'draft';

		if (!dealId) {
			return fail(400, { ok: false, action: 'createQuote', message: 'ID deal tidak valid.' });
		}
		if (!title) {
			return fail(400, {
				ok: false,
				action: 'createQuote',
				dealId,
				message: 'Judul penawaran wajib diisi.'
			});
		}
		if (amountIdr === null) {
			return fail(400, {
				ok: false,
				action: 'createQuote',
				dealId,
				message: 'Nilai penawaran harus berupa angka rupiah bulat (>= 0).'
			});
		}

		const [dealRow] = await db
			.select({ id: deal.id, isLocked: deal.isLocked })
			.from(deal)
			.where(eq(deal.id, dealId))
			.limit(1);
		if (!dealRow) {
			return fail(404, { ok: false, action: 'createQuote', message: 'Deal tidak ditemukan.' });
		}
		if (dealRow.isLocked) {
			return fail(400, {
				ok: false,
				action: 'createQuote',
				dealId,
				message: 'Penawaran baru tidak dapat ditambahkan pada deal yang sudah terkunci.'
			});
		}

		await db.insert(proposalQuote).values({
			dealId,
			title,
			amountIdr,
			termsSummary,
			status
		});

		return {
			action: 'createQuote',
			dealId,
			message: `Penawaran "${title}" berhasil ditambahkan.`
		};
	},

	updateQuoteStatus: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const quoteId = parseIntId(fd.get('quoteId'));
		const status = parseQuoteStatus(fd.get('status'));
		if (!quoteId || !status) {
			return fail(400, {
				ok: false,
				action: 'updateQuoteStatus',
				message: 'ID atau status penawaran tidak valid.'
			});
		}

		const [quoteRow] = await db
			.select({ id: proposalQuote.id, dealId: proposalQuote.dealId })
			.from(proposalQuote)
			.where(eq(proposalQuote.id, quoteId))
			.limit(1);
		if (!quoteRow) {
			return fail(404, {
				ok: false,
				action: 'updateQuoteStatus',
				message: 'Penawaran tidak ditemukan.'
			});
		}

		const [dealRow] = await db
			.select({ isLocked: deal.isLocked })
			.from(deal)
			.where(eq(deal.id, quoteRow.dealId))
			.limit(1);
		if (dealRow?.isLocked) {
			return fail(400, {
				ok: false,
				action: 'updateQuoteStatus',
				dealId: quoteRow.dealId,
				message: 'Status penawaran tidak dapat diubah karena deal sudah terkunci.'
			});
		}

		await db.update(proposalQuote).set({ status }).where(eq(proposalQuote.id, quoteRow.id));

		return {
			action: 'updateQuoteStatus',
			dealId: quoteRow.dealId,
			message: 'Status penawaran berhasil diperbarui.'
		};
	},

	deleteQuote: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const quoteId = parseIntId(fd.get('quoteId'));
		if (!quoteId) {
			return fail(400, { ok: false, action: 'deleteQuote', message: 'ID penawaran tidak valid.' });
		}

		const [quoteRow] = await db
			.select({ id: proposalQuote.id, dealId: proposalQuote.dealId, title: proposalQuote.title })
			.from(proposalQuote)
			.where(eq(proposalQuote.id, quoteId))
			.limit(1);
		if (!quoteRow) {
			return fail(404, { ok: false, action: 'deleteQuote', message: 'Penawaran tidak ditemukan.' });
		}

		const [dealRow] = await db
			.select({ id: deal.id, stageId: deal.stageId, isLocked: deal.isLocked })
			.from(deal)
			.where(eq(deal.id, quoteRow.dealId))
			.limit(1);
		if (!dealRow) {
			return fail(404, {
				ok: false,
				action: 'deleteQuote',
				message: 'Deal terkait tidak ditemukan.'
			});
		}
		if (dealRow.isLocked) {
			return fail(400, {
				ok: false,
				action: 'deleteQuote',
				dealId: dealRow.id,
				message: 'Penawaran tidak dapat dihapus karena deal sudah terkunci.'
			});
		}

		const [stageRow] = await db
			.select({ requiresQuote: pipelineStage.requiresQuote, name: pipelineStage.name })
			.from(pipelineStage)
			.where(eq(pipelineStage.id, dealRow.stageId))
			.limit(1);
		if (stageRow?.requiresQuote) {
			const [quoteStats] = await db
				.select({ total: count(proposalQuote.id) })
				.from(proposalQuote)
				.where(eq(proposalQuote.dealId, dealRow.id));
			if (Number(quoteStats?.total ?? 0) <= 1) {
				return fail(400, {
					ok: false,
					action: 'deleteQuote',
					dealId: dealRow.id,
					message: `Penawaran terakhir tidak dapat dihapus selama deal berada di tahap "${stageRow.name}".`
				});
			}
		}

		await db.delete(proposalQuote).where(eq(proposalQuote.id, quoteRow.id));

		return {
			action: 'deleteQuote',
			dealId: quoteRow.dealId,
			message: `Penawaran "${quoteRow.title}" berhasil dihapus.`
		};
	},

	createLead: async (event) => {
		const currentUser = requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const companyName = parseString(fd, 'companyName', { maxLen: 200 });
		const contactName = parseString(fd, 'contactName', { maxLen: 160 });
		const contactEmail = parseString(fd, 'contactEmail', { maxLen: 255 }) || null;
		const source = parseString(fd, 'source', { maxLen: 100 }) || null;
		const notes = parseString(fd, 'notes', { maxLen: 2000 }) || null;
		const organizationId = parseOptionalId(fd.get('organizationId'));
		const rawOwnerId = parseOptionalOwnerId(fd.get('ownerId'));

		if (!companyName) {
			return fail(400, {
				ok: false,
				action: 'createLead',
				message: 'Nama perusahaan prospek wajib diisi.'
			});
		}
		if (!contactName) {
			return fail(400, {
				ok: false,
				action: 'createLead',
				message: 'Nama kontak prospek wajib diisi.'
			});
		}
		if (contactEmail && !EMAIL_PATTERN.test(contactEmail)) {
			return fail(400, {
				ok: false,
				action: 'createLead',
				message: 'Format email kontak tidak valid.'
			});
		}
		if (organizationId === 'invalid') {
			return fail(400, { ok: false, action: 'createLead', message: 'Organisasi tidak valid.' });
		}

		if (organizationId !== null) {
			const [orgRow] = await db
				.select({ id: organization.id })
				.from(organization)
				.where(eq(organization.id, organizationId))
				.limit(1);
			if (!orgRow) {
				return fail(404, {
					ok: false,
					action: 'createLead',
					message: 'Organisasi tidak ditemukan.'
				});
			}
		}

		const ownerId = rawOwnerId ?? currentUser.id;
		const [ownerRow] = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(user.id, ownerId))
			.limit(1);
		if (!ownerRow) {
			return fail(400, {
				ok: false,
				action: 'createLead',
				message: 'Pemilik prospek tidak ditemukan.'
			});
		}

		await db.insert(lead).values({
			organizationId,
			ownerId,
			companyName,
			contactName,
			contactEmail,
			source,
			status: 'new',
			notes
		});

		return {
			action: 'createLead',
			message: `Prospek "${companyName}" berhasil ditambahkan.`
		};
	},

	updateLeadStatus: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const leadId = parseIntId(fd.get('leadId'));
		const status = parseEditableLeadStatus(fd.get('status'));
		if (!leadId || !status) {
			return fail(400, {
				ok: false,
				action: 'updateLeadStatus',
				message: 'ID atau status prospek tidak valid.'
			});
		}

		const [leadRow] = await db
			.select({ id: lead.id, status: lead.status })
			.from(lead)
			.where(eq(lead.id, leadId))
			.limit(1);
		if (!leadRow) {
			return fail(404, {
				ok: false,
				action: 'updateLeadStatus',
				message: 'Prospek tidak ditemukan.'
			});
		}
		if (leadRow.status === 'converted') {
			return fail(400, {
				ok: false,
				action: 'updateLeadStatus',
				message: 'Prospek yang sudah dikonversi tidak dapat diubah statusnya.'
			});
		}

		const statusSet = new Set<string>(leadStatusValues);
		if (!statusSet.has(status)) {
			return fail(400, {
				ok: false,
				action: 'updateLeadStatus',
				message: 'Status prospek tidak dikenali.'
			});
		}

		await db
			.update(lead)
			.set({ status })
			.where(and(eq(lead.id, leadRow.id), ne(lead.status, 'converted')));

		return {
			action: 'updateLeadStatus',
			message: 'Status prospek berhasil diperbarui.'
		};
	},

	convertLead: async (event) => {
		const currentUser = requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const leadId = parseIntId(fd.get('leadId'));
		const shouldCreateDeal = parseCheckbox(fd, 'createDeal');
		const dealTitleInput = parseString(fd, 'dealTitle', { maxLen: 200 });
		const rawValueIdr = fd.get('valueIdr');
		const valueIdr =
			typeof rawValueIdr === 'string' && rawValueIdr.trim() ? parseBigIntIdr(rawValueIdr) : 0;
		const packageId = parseOptionalId(fd.get('packageId'));

		if (!leadId) {
			return fail(400, { ok: false, action: 'convertLead', message: 'ID prospek tidak valid.' });
		}
		if (valueIdr === null) {
			return fail(400, {
				ok: false,
				action: 'convertLead',
				message: 'Estimasi nilai deal harus berupa angka rupiah bulat (>= 0).'
			});
		}
		if (packageId === 'invalid') {
			return fail(400, { ok: false, action: 'convertLead', message: 'Paket layanan tidak valid.' });
		}

		try {
			const outcome = await db.transaction(async (tx) => {
				const [leadRow] = await tx.select().from(lead).where(eq(lead.id, leadId)).limit(1);
				if (!leadRow) {
					throw new DomainRuleError('Prospek tidak ditemukan.');
				}
				if (leadRow.status === 'converted') {
					throw new DomainRuleError('Prospek ini sudah pernah dikonversi.');
				}
				if (leadRow.status === 'disqualified') {
					throw new DomainRuleError('Prospek yang didiskualifikasi tidak dapat dikonversi.');
				}

				if (shouldCreateDeal && packageId !== null) {
					const [pkgRow] = await tx
						.select({ id: servicePackage.id })
						.from(servicePackage)
						.where(eq(servicePackage.id, packageId))
						.limit(1);
					if (!pkgRow) {
						throw new DomainRuleError('Paket layanan yang dipilih tidak ditemukan.');
					}
				}

				// 1. Reuse existing organization or create a new one.
				let orgId: number | null = null;
				if (leadRow.organizationId !== null) {
					const [linkedOrg] = await tx
						.select({ id: organization.id })
						.from(organization)
						.where(eq(organization.id, leadRow.organizationId))
						.limit(1);
					if (linkedOrg) orgId = linkedOrg.id;
				}
				if (orgId === null) {
					const [matchedOrg] = await tx
						.select({ id: organization.id })
						.from(organization)
						.where(sql`LOWER(${organization.name}) = LOWER(${leadRow.companyName})`)
						.limit(1);
					if (matchedOrg) {
						orgId = matchedOrg.id;
					} else {
						const [createdOrg] = await tx.insert(organization).values({
							name: leadRow.companyName,
							notes: leadRow.notes
						});
						orgId = Number(createdOrg.insertId);
					}
				}

				// 2. Reuse matching contact within organization or create a new one.
				let contactId: number | null = null;
				if (leadRow.contactEmail) {
					const [matchedByEmail] = await tx
						.select({ id: contact.id })
						.from(contact)
						.where(
							and(
								eq(contact.organizationId, orgId),
								sql`LOWER(${contact.email}) = LOWER(${leadRow.contactEmail})`
							)
						)
						.limit(1);
					if (matchedByEmail) contactId = matchedByEmail.id;
				}
				if (contactId === null) {
					const [matchedByName] = await tx
						.select({ id: contact.id })
						.from(contact)
						.where(
							and(
								eq(contact.organizationId, orgId),
								sql`LOWER(${contact.name}) = LOWER(${leadRow.contactName})`
							)
						)
						.limit(1);
					if (matchedByName) contactId = matchedByName.id;
				}
				if (contactId === null) {
					const [createdContact] = await tx.insert(contact).values({
						organizationId: orgId,
						name: leadRow.contactName,
						email: leadRow.contactEmail,
						isDecisionMaker: true
					});
					contactId = Number(createdContact.insertId);
				}

				// 3. Optionally create an open deal in the first open stage.
				let createdDealId: number | null = null;
				if (shouldCreateDeal) {
					const [openNoQuoteStage] = await tx
						.select()
						.from(pipelineStage)
						.where(
							and(
								eq(pipelineStage.isClosedWon, false),
								eq(pipelineStage.isClosedLost, false),
								eq(pipelineStage.requiresQuote, false)
							)
						)
						.orderBy(asc(pipelineStage.position), asc(pipelineStage.id))
						.limit(1);

					let openStage = openNoQuoteStage;
					if (!openStage) {
						const [fallbackStage] = await tx
							.select()
							.from(pipelineStage)
							.where(
								and(eq(pipelineStage.isClosedWon, false), eq(pipelineStage.isClosedLost, false))
							)
							.orderBy(asc(pipelineStage.position), asc(pipelineStage.id))
							.limit(1);
						openStage = fallbackStage;
					}
					if (!openStage) {
						throw new DomainRuleError('Tahap pipeline terbuka belum dikonfigurasi.');
					}

					const resolvedTitle = (dealTitleInput || `Deal — ${leadRow.companyName}`).slice(0, 200);
					const [dealResult] = await tx.insert(deal).values({
						organizationId: orgId,
						stageId: openStage.id,
						packageId: packageId,
						ownerId: leadRow.ownerId ?? currentUser.id,
						title: resolvedTitle,
						valueIdr,
						probability: openStage.defaultProbability,
						isLocked: false,
						isExpansion: false
					});
					createdDealId = Number(dealResult.insertId);

					await tx.insert(dealStakeholder).values({
						dealId: createdDealId,
						contactId,
						roleType: 'decision_maker'
					});
				}

				// 4. Mark lead as converted atomically.
				const [leadUpdate] = await tx
					.update(lead)
					.set({ status: 'converted', organizationId: orgId })
					.where(and(eq(lead.id, leadRow.id), ne(lead.status, 'converted')));
				if (leadUpdate.affectedRows !== 1) {
					throw new DomainRuleError('Status prospek sudah berubah. Silakan muat ulang halaman.');
				}

				return {
					organizationId: orgId,
					contactId,
					dealId: createdDealId,
					companyName: leadRow.companyName
				};
			});

			return {
				action: 'convertLead',
				organizationId: outcome.organizationId,
				contactId: outcome.contactId,
				dealId: outcome.dealId ?? undefined,
				message: outcome.dealId
					? `Prospek "${outcome.companyName}" berhasil dikonversi menjadi organisasi, kontak, dan deal baru.`
					: `Prospek "${outcome.companyName}" berhasil dikonversi menjadi organisasi dan kontak.`
			};
		} catch (err) {
			if (err instanceof DomainRuleError) {
				return fail(400, { ok: false, action: 'convertLead', message: err.message });
			}
			throw err;
		}
	},

	createOrg: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const name = parseString(fd, 'name', { maxLen: 200 });
		const sector = parseString(fd, 'sector', { maxLen: 120 }) || null;
		const rawWebsite = parseString(fd, 'website', { maxLen: 255 });
		const notes = parseString(fd, 'notes', { maxLen: 2000 }) || null;

		if (!name) {
			return fail(400, { ok: false, action: 'createOrg', message: 'Nama organisasi wajib diisi.' });
		}

		let website: string | null = null;
		if (rawWebsite) {
			website = parseSafeUrl(rawWebsite);
			if (!website) {
				return fail(400, {
					ok: false,
					action: 'createOrg',
					message: 'URL website tidak valid. Gunakan awalan https:// atau http://.'
				});
			}
		}

		const [inserted] = await db.insert(organization).values({
			name,
			sector,
			website,
			notes
		});

		return {
			action: 'createOrg',
			organizationId: Number(inserted.insertId),
			message: `Organisasi "${name}" berhasil ditambahkan.`
		};
	},

	createContact: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const organizationId = parseIntId(fd.get('organizationId'));
		const name = parseString(fd, 'name', { maxLen: 160 });
		const email = parseString(fd, 'email', { maxLen: 255 }) || null;
		const phone = parseString(fd, 'phone', { maxLen: 40 }) || null;
		const title = parseString(fd, 'title', { maxLen: 120 }) || null;
		const isDecisionMaker = parseCheckbox(fd, 'isDecisionMaker');

		if (!organizationId) {
			return fail(400, {
				ok: false,
				action: 'createContact',
				message: 'Organisasi wajib dipilih.'
			});
		}
		if (!name) {
			return fail(400, { ok: false, action: 'createContact', message: 'Nama kontak wajib diisi.' });
		}
		if (email && !EMAIL_PATTERN.test(email)) {
			return fail(400, {
				ok: false,
				action: 'createContact',
				message: 'Format email kontak tidak valid.'
			});
		}

		const [orgRow] = await db
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.id, organizationId))
			.limit(1);
		if (!orgRow) {
			return fail(404, {
				ok: false,
				action: 'createContact',
				message: 'Organisasi tidak ditemukan.'
			});
		}

		await db.insert(contact).values({
			organizationId,
			name,
			email,
			phone,
			title,
			isDecisionMaker
		});

		return {
			action: 'createContact',
			organizationId,
			message: `Kontak "${name}" berhasil ditambahkan.`
		};
	},

	deleteContact: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const fd = await event.request.formData();

		const contactId = parseIntId(fd.get('contactId'));
		if (!contactId) {
			return fail(400, { ok: false, action: 'deleteContact', message: 'ID kontak tidak valid.' });
		}

		const [result] = await db.delete(contact).where(eq(contact.id, contactId));
		if (result.affectedRows !== 1) {
			return fail(404, { ok: false, action: 'deleteContact', message: 'Kontak tidak ditemukan.' });
		}

		return {
			action: 'deleteContact',
			message: 'Kontak berhasil dihapus.'
		};
	}
};
