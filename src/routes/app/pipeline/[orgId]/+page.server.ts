import { error, fail } from '@sveltejs/kit';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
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
	handoffBrief,
	organization,
	pipelineStage,
	proposalQuote,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import {
	ALLOWED_EDIT_ROLES,
	EMAIL_PATTERN,
	createDealAction,
	isForeignKeyConstraintError,
	parseCheckbox,
	parseOptionalDate,
	parseOptionalId,
	parseOptionalOwnerId,
	parseProbability,
	parseQuoteStatus
} from '#lib/server/domain/pipeline.ts';
import { ensureHandoffBriefForClosedWon } from '#lib/server/domain/rules.ts';
import type {
	HandoffStatus,
	OrgPipelineStats,
	PipelineDealRow,
	QuoteRow
} from '#lib/sections/pipeline/types.ts';

function requireOrgId(raw: string): number {
	const orgId = parseIntId(raw);
	if (!orgId) {
		throw error(404, 'Organisasi tidak ditemukan.');
	}
	return orgId;
}

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const canEdit = canEditPipeline(currentUser.role);
	const orgId = requireOrgId(event.params.orgId);

	const [[orgRow], stages, packages, users, contacts, rawDeals] = await Promise.all([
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
			.where(eq(organization.id, orgId))
			.limit(1),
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
			.where(eq(contact.organizationId, orgId))
			.orderBy(desc(contact.isDecisionMaker), asc(contact.name), asc(contact.id)),
		db
			.select()
			.from(deal)
			.where(eq(deal.organizationId, orgId))
			.orderBy(desc(deal.updatedAt), desc(deal.id))
	]);

	if (!orgRow) {
		throw error(404, 'Organisasi tidak ditemukan.');
	}

	const dealIds = rawDeals.map((d) => d.id);
	const [rawQuotes, accounts, briefs] =
		dealIds.length > 0
			? await Promise.all([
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
						.where(inArray(proposalQuote.dealId, dealIds))
						.orderBy(desc(proposalQuote.createdAt), desc(proposalQuote.id)),
					db
						.select({
							id: clientAccount.id,
							dealId: clientAccount.dealId
						})
						.from(clientAccount)
						.where(inArray(clientAccount.dealId, dealIds)),
					db
						.select({
							dealId: handoffBrief.dealId,
							status: handoffBrief.status
						})
						.from(handoffBrief)
						.where(inArray(handoffBrief.dealId, dealIds))
				])
			: [[], [], []];

	const stageById = new Map(stages.map((s) => [s.id, s]));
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

	let openValueIdr = 0;
	let openCount = 0;
	let wonValueIdr = 0;
	let wonCount = 0;
	let lostCount = 0;

	const deals: PipelineDealRow[] = rawDeals.map((d) => {
		const stage = stageById.get(d.stageId);
		const dealQuotes = quotesByDealId.get(d.id) ?? [];
		const accountId = accountIdByDealId.get(d.id) ?? null;

		if (stage?.isClosedWon) {
			wonCount += 1;
			wonValueIdr += d.valueIdr;
		} else if (stage?.isClosedLost) {
			lostCount += 1;
		} else {
			openCount += 1;
			openValueIdr += d.valueIdr;
		}

		return {
			id: d.id,
			organizationId: d.organizationId,
			organizationName: orgRow.name,
			stageId: d.stageId,
			stageName: stage?.name ?? '-',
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

	const decided = wonCount + lostCount;
	const orgStats: OrgPipelineStats = {
		openValueIdr,
		openCount,
		wonValueIdr,
		wonCount,
		lostCount,
		totalCount: deals.length,
		winRatePct: decided > 0 ? Math.round((wonCount / decided) * 100) : null,
		contactCount: contacts.length,
		primaryAccountId: accounts[0]?.id ?? null
	};

	return {
		user: {
			id: currentUser.id,
			name: currentUser.name,
			email: currentUser.email,
			role: currentUser.role
		},
		canEdit,
		org: orgRow,
		orgStats,
		stages,
		packages,
		users,
		contacts,
		deals
	};
};

export const actions: Actions = {
	createDeal: (event) => {
		const orgId = requireOrgId(event.params.orgId);
		return createDealAction(event, orgId);
	},

	moveDeal: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const orgId = requireOrgId(event.params.orgId);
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

		const [dealRow] = await db
			.select()
			.from(deal)
			.where(and(eq(deal.id, dealId), eq(deal.organizationId, orgId)))
			.limit(1);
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
			if (Number(quoteStats?.total ?? 0) === 0) {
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
			const [result] = await db
				.update(deal)
				.set({
					stageId: targetStage.id,
					probability: 100,
					isLocked: true,
					closedWonAt: new Date()
				})
				.where(
					and(eq(deal.id, dealRow.id), eq(deal.organizationId, orgId), eq(deal.isLocked, false))
				);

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
			.where(
				and(eq(deal.id, dealRow.id), eq(deal.organizationId, orgId), eq(deal.isLocked, false))
			);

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

	updateDeal: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const orgId = requireOrgId(event.params.orgId);
		const fd = await event.request.formData();

		const dealId = parseIntId(fd.get('dealId'));
		if (!dealId) {
			return fail(400, { ok: false, action: 'updateDeal', message: 'ID deal tidak valid.' });
		}

		const [dealRow] = await db
			.select()
			.from(deal)
			.where(and(eq(deal.id, dealId), eq(deal.organizationId, orgId)))
			.limit(1);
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
		const packageId = parseOptionalId(fd.get('packageId'));
		const ownerId = parseOptionalOwnerId(fd.get('ownerId'));
		const valueIdr = parseBigIntIdr(fd.get('valueIdr'));
		const probability = parseProbability(fd.get('probability'), dealRow.probability);
		const expectedCloseDate = parseOptionalDate(fd.get('expectedCloseDate'));
		const isExpansion = parseCheckbox(fd, 'isExpansion');

		if (!title) {
			return fail(400, { ok: false, action: 'updateDeal', message: 'Judul deal wajib diisi.' });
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
				organizationId: orgId,
				packageId,
				ownerId,
				valueIdr,
				probability,
				expectedCloseDate,
				isExpansion
			})
			.where(
				and(eq(deal.id, dealRow.id), eq(deal.organizationId, orgId), eq(deal.isLocked, false))
			);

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
		const orgId = requireOrgId(event.params.orgId);
		const fd = await event.request.formData();

		const dealId = parseIntId(fd.get('dealId'));
		if (!dealId) {
			return fail(400, { ok: false, action: 'deleteDeal', message: 'ID deal tidak valid.' });
		}

		const [dealRow] = await db
			.select()
			.from(deal)
			.where(and(eq(deal.id, dealId), eq(deal.organizationId, orgId)))
			.limit(1);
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
				.where(
					and(eq(deal.id, dealRow.id), eq(deal.organizationId, orgId), eq(deal.isLocked, false))
				);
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
		const orgId = requireOrgId(event.params.orgId);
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
			.where(and(eq(deal.id, dealId), eq(deal.organizationId, orgId)))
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
		const orgId = requireOrgId(event.params.orgId);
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
			.where(and(eq(deal.id, quoteRow.dealId), eq(deal.organizationId, orgId)))
			.limit(1);
		if (!dealRow) {
			return fail(404, {
				ok: false,
				action: 'updateQuoteStatus',
				message: 'Deal terkait tidak ditemukan pada organisasi ini.'
			});
		}
		if (dealRow.isLocked) {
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
		const orgId = requireOrgId(event.params.orgId);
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
			.where(and(eq(deal.id, quoteRow.dealId), eq(deal.organizationId, orgId)))
			.limit(1);
		if (!dealRow) {
			return fail(404, {
				ok: false,
				action: 'deleteQuote',
				message: 'Deal terkait tidak ditemukan pada organisasi ini.'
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

	updateOrg: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const orgId = requireOrgId(event.params.orgId);
		const fd = await event.request.formData();

		const name = parseString(fd, 'name', { maxLen: 200 });
		const sector = parseString(fd, 'sector', { maxLen: 120 }) || null;
		const rawWebsite = parseString(fd, 'website', { maxLen: 255 });
		const notes = parseString(fd, 'notes', { maxLen: 2000 }) || null;

		if (!name) {
			return fail(400, { ok: false, action: 'updateOrg', message: 'Nama organisasi wajib diisi.' });
		}

		let website: string | null = null;
		if (rawWebsite) {
			website = parseSafeUrl(rawWebsite);
			if (!website) {
				return fail(400, {
					ok: false,
					action: 'updateOrg',
					message: 'URL website tidak valid. Gunakan awalan https:// atau http://.'
				});
			}
		}

		const [result] = await db
			.update(organization)
			.set({ name, sector, website, notes })
			.where(eq(organization.id, orgId));
		if (result.affectedRows !== 1) {
			return fail(404, { ok: false, action: 'updateOrg', message: 'Organisasi tidak ditemukan.' });
		}

		return {
			action: 'updateOrg',
			organizationId: orgId,
			message: `Profil organisasi "${name}" berhasil diperbarui.`
		};
	},

	createContact: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const orgId = requireOrgId(event.params.orgId);
		const fd = await event.request.formData();

		const name = parseString(fd, 'name', { maxLen: 160 });
		const email = parseString(fd, 'email', { maxLen: 255 }) || null;
		const phone = parseString(fd, 'phone', { maxLen: 40 }) || null;
		const title = parseString(fd, 'title', { maxLen: 120 }) || null;
		const isDecisionMaker = parseCheckbox(fd, 'isDecisionMaker');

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
			.where(eq(organization.id, orgId))
			.limit(1);
		if (!orgRow) {
			return fail(404, {
				ok: false,
				action: 'createContact',
				message: 'Organisasi tidak ditemukan.'
			});
		}

		await db.insert(contact).values({
			organizationId: orgId,
			name,
			email,
			phone,
			title,
			isDecisionMaker
		});

		return {
			action: 'createContact',
			organizationId: orgId,
			message: `Kontak "${name}" berhasil ditambahkan.`
		};
	},

	deleteContact: async (event) => {
		requireRole(event, ALLOWED_EDIT_ROLES);
		const orgId = requireOrgId(event.params.orgId);
		const fd = await event.request.formData();

		const contactId = parseIntId(fd.get('contactId'));
		if (!contactId) {
			return fail(400, { ok: false, action: 'deleteContact', message: 'ID kontak tidak valid.' });
		}

		const [result] = await db
			.delete(contact)
			.where(and(eq(contact.id, contactId), eq(contact.organizationId, orgId)));
		if (result.affectedRows !== 1) {
			return fail(404, { ok: false, action: 'deleteContact', message: 'Kontak tidak ditemukan.' });
		}

		return {
			action: 'deleteContact',
			message: 'Kontak berhasil dihapus.'
		};
	}
};
