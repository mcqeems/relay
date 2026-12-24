import { fail } from '@sveltejs/kit';
import { and, asc, count, desc, eq, ne, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import {
	parseBigIntIdr,
	parseIntId,
	parseSafeUrl,
	parseString,
	requireRole,
	requireUser,
	canEditPipeline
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
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import {
	ALLOWED_EDIT_ROLES,
	EMAIL_PATTERN,
	createDealAction,
	parseCheckbox,
	parseEditableLeadStatus,
	parseOptionalId,
	parseOptionalOwnerId
} from '#lib/server/domain/pipeline.ts';
import type {
	HandoffStatus,
	LeadRow,
	OrganizationPipelineStatus,
	OrganizationSummaryRow,
	PipelineOverviewStats
} from '#lib/sections/pipeline/types.ts';

class DomainRuleError extends Error {}

const PENDING_HANDOFF_STATUSES = new Set<HandoffStatus>([
	'draft',
	'submitted',
	'clarification_requested'
]);

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const canEdit = canEditPipeline(currentUser.role);

	const [
		stages,
		packages,
		users,
		orgs,
		contacts,
		rawLeads,
		rawDeals,
		quoteCounts,
		accounts,
		briefs
	] = await Promise.all([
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
				isDecisionMaker: contact.isDecisionMaker
			})
			.from(contact)
			.orderBy(desc(contact.isDecisionMaker), asc(contact.name), asc(contact.id)),
		db.select().from(lead).orderBy(desc(lead.createdAt), desc(lead.id)),
		db
			.select({
				id: deal.id,
				organizationId: deal.organizationId,
				stageId: deal.stageId,
				ownerId: deal.ownerId,
				valueIdr: deal.valueIdr,
				expectedCloseDate: deal.expectedCloseDate,
				updatedAt: deal.updatedAt,
				isLocked: deal.isLocked
			})
			.from(deal),
		db
			.select({
				dealId: proposalQuote.dealId,
				total: count(proposalQuote.id)
			})
			.from(proposalQuote)
			.groupBy(proposalQuote.dealId),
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
	const stageById = new Map(stages.map((s) => [s.id, s]));
	const userNameById = new Map(users.map((u) => [u.id, u.name]));
	const quoteCountByDealId = new Map(quoteCounts.map((q) => [q.dealId, Number(q.total)]));
	const accountIdByDealId = new Map(accounts.map((a) => [a.dealId, a.id]));
	const handoffByDealId = new Map<number, HandoffStatus>(briefs.map((b) => [b.dealId, b.status]));

	const contactCountByOrgId = new Map<number, number>();
	const decisionMakerByOrgId = new Map<number, string>();
	for (const c of contacts) {
		contactCountByOrgId.set(c.organizationId, (contactCountByOrgId.get(c.organizationId) ?? 0) + 1);
		if (c.isDecisionMaker && !decisionMakerByOrgId.has(c.organizationId)) {
			decisionMakerByOrgId.set(c.organizationId, c.name);
		}
	}

	const dealsByOrgId = new Map<number, typeof rawDeals>();
	for (const d of rawDeals) {
		const list = dealsByOrgId.get(d.organizationId);
		if (list) list.push(d);
		else dealsByOrgId.set(d.organizationId, [d]);
	}

	let openPipelineIdr = 0;
	let openDealCount = 0;
	let wonTotalIdr = 0;
	let wonDealCount = 0;
	let activeOrgCount = 0;

	const orgSummaries: OrganizationSummaryRow[] = orgs.map((org) => {
		const orgDeals = dealsByOrgId.get(org.id) ?? [];

		let orgOpenCount = 0;
		let orgOpenValue = 0;
		let orgWonCount = 0;
		let orgWonValue = 0;
		let orgLostCount = 0;
		let needsQuoteCount = 0;
		let pendingHandoffCount = 0;
		let primaryAccountId: number | null = null;
		let highestOpenStage: (typeof stages)[number] | null = null;
		let nearestCloseDate: string | null = null;
		let lastActivityAt: Date = org.createdAt;
		const openOwnerNames = new Set<string>();
		const allOwnerNames = new Set<string>();

		for (const d of orgDeals) {
			const stage = stageById.get(d.stageId);
			const ownerName = d.ownerId !== null ? userNameById.get(d.ownerId) : undefined;
			if (ownerName) allOwnerNames.add(ownerName);

			if (d.updatedAt.getTime() > lastActivityAt.getTime()) {
				lastActivityAt = d.updatedAt;
			}

			const accountId = accountIdByDealId.get(d.id);
			if (primaryAccountId === null && accountId !== undefined) {
				primaryAccountId = accountId;
			}

			const briefStatus = handoffByDealId.get(d.id);
			if (briefStatus && PENDING_HANDOFF_STATUSES.has(briefStatus)) {
				pendingHandoffCount += 1;
			}

			if (stage?.isClosedWon) {
				orgWonCount += 1;
				orgWonValue += d.valueIdr;
			} else if (stage?.isClosedLost) {
				orgLostCount += 1;
			} else {
				orgOpenCount += 1;
				orgOpenValue += d.valueIdr;
				if (ownerName) openOwnerNames.add(ownerName);

				if ((quoteCountByDealId.get(d.id) ?? 0) === 0) {
					needsQuoteCount += 1;
				}
				if (stage && (!highestOpenStage || stage.position > highestOpenStage.position)) {
					highestOpenStage = stage;
				}
				if (d.expectedCloseDate && (!nearestCloseDate || d.expectedCloseDate < nearestCloseDate)) {
					nearestCloseDate = d.expectedCloseDate;
				}
			}
		}

		openPipelineIdr += orgOpenValue;
		openDealCount += orgOpenCount;
		wonTotalIdr += orgWonValue;
		wonDealCount += orgWonCount;
		if (orgOpenCount > 0) activeOrgCount += 1;

		let pipelineStatus: OrganizationPipelineStatus = 'empty';
		if (orgOpenCount > 0) pipelineStatus = 'active';
		else if (orgWonCount > 0) pipelineStatus = 'won';
		else if (orgLostCount > 0) pipelineStatus = 'lost';

		return {
			id: org.id,
			name: org.name,
			sector: org.sector,
			website: org.website,
			notes: org.notes,
			createdAt: org.createdAt,
			openDealCount: orgOpenCount,
			openValueIdr: orgOpenValue,
			wonDealCount: orgWonCount,
			wonValueIdr: orgWonValue,
			lostDealCount: orgLostCount,
			totalDealCount: orgDeals.length,
			pipelineStatus,
			highestOpenStageName: highestOpenStage?.name ?? null,
			highestOpenStageRequiresQuote: highestOpenStage?.requiresQuote ?? false,
			needsQuoteCount,
			pendingHandoffCount,
			primaryAccountId,
			contactCount: contactCountByOrgId.get(org.id) ?? 0,
			decisionMakerName: decisionMakerByOrgId.get(org.id) ?? null,
			nearestCloseDate,
			lastActivityAt,
			ownerNames: openOwnerNames.size > 0 ? [...openOwnerNames] : [...allOwnerNames]
		};
	});

	orgSummaries.sort((a, b) => {
		if (b.openValueIdr !== a.openValueIdr) return b.openValueIdr - a.openValueIdr;
		if (b.wonValueIdr !== a.wonValueIdr) return b.wonValueIdr - a.wonValueIdr;
		return a.name.localeCompare(b.name, 'id-ID');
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

	const overviewStats: PipelineOverviewStats = {
		openPipelineIdr,
		openDealCount,
		wonTotalIdr,
		wonDealCount,
		activeOrgCount,
		totalOrgCount: orgs.length,
		activeLeadCount: leads.filter((l) => l.status === 'new' || l.status === 'qualified').length
	};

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
		orgSummaries,
		overviewStats,
		leads
	};
};

export const actions: Actions = {
	createDeal: (event) => createDealAction(event),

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
						packageId,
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
	}
};
