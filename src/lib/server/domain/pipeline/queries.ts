import { error } from '@sveltejs/kit';
import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	clientAccount,
	contact,
	deal,
	handoffBrief,
	lead,
	organization,
	pipelineStage,
	proposalQuote,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { parseIntId } from '#lib/server/forms.ts';
import type { DbExecutor } from '#lib/server/domain/expansion.ts';
import type { HandoffStatus } from '#lib/shared/enums.ts';

type OrganizationPipelineStatus = 'active' | 'won' | 'lost' | 'empty';

export const ALLOWED_PIPELINE_EDIT_ROLES = ['sales', 'admin'] as const;

const PENDING_HANDOFF_STATUSES = new Set<HandoffStatus>([
	'draft',
	'submitted',
	'clarification_requested'
]);

export function requireOrganizationId(raw: string): number {
	const organizationId = parseIntId(raw);
	if (!organizationId) {
		throw error(404, 'Organisasi tidak ditemukan.');
	}
	return organizationId;
}

export async function loadPipelineReferenceData() {
	const [stages, packages, users] = await Promise.all([
		db
			.select({
				id: pipelineStage.id,
				name: pipelineStage.name,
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
				name: servicePackage.name
			})
			.from(servicePackage)
			.orderBy(asc(servicePackage.name), asc(servicePackage.id)),
		db
			.select({
				id: user.id,
				name: user.name
			})
			.from(user)
			.orderBy(asc(user.name))
	]);

	return { stages, packages, users };
}

export async function findOrganizationDeal(
	organizationId: number,
	dealId: number,
	executor: DbExecutor = db
) {
	const [dealRow] = await executor
		.select()
		.from(deal)
		.where(and(eq(deal.id, dealId), eq(deal.organizationId, organizationId)))
		.limit(1);
	return dealRow ?? null;
}

export async function findOrganizationQuote(
	organizationId: number,
	quoteId: number,
	executor: DbExecutor = db
) {
	const [row] = await executor
		.select({
			quoteId: proposalQuote.id,
			quoteTitle: proposalQuote.title,
			dealId: deal.id,
			dealStageId: deal.stageId,
			dealIsLocked: deal.isLocked
		})
		.from(proposalQuote)
		.innerJoin(deal, eq(proposalQuote.dealId, deal.id))
		.where(and(eq(proposalQuote.id, quoteId), eq(deal.organizationId, organizationId)))
		.limit(1);
	return row ?? null;
}

export async function loadPipelineOverview() {
	const [reference, organizations, contacts, rawLeads, rawDeals, quoteCounts, briefs] =
		await Promise.all([
			loadPipelineReferenceData(),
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
					updatedAt: deal.updatedAt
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
					dealId: handoffBrief.dealId,
					status: handoffBrief.status
				})
				.from(handoffBrief)
		]);

	const { stages, packages, users } = reference;
	const organizationNameById = new Map(organizations.map((org) => [org.id, org.name]));
	const stageById = new Map(stages.map((stage) => [stage.id, stage]));
	const userNameById = new Map(users.map((member) => [member.id, member.name]));
	const quoteCountByDealId = new Map(quoteCounts.map((row) => [row.dealId, Number(row.total)]));
	const handoffByDealId = new Map<number, HandoffStatus>(
		briefs.map((brief) => [brief.dealId, brief.status])
	);

	const contactCountByOrgId = new Map<number, number>();
	const decisionMakerByOrgId = new Map<number, string>();
	for (const person of contacts) {
		contactCountByOrgId.set(
			person.organizationId,
			(contactCountByOrgId.get(person.organizationId) ?? 0) + 1
		);
		if (person.isDecisionMaker && !decisionMakerByOrgId.has(person.organizationId)) {
			decisionMakerByOrgId.set(person.organizationId, person.name);
		}
	}

	const dealsByOrgId = Map.groupBy(rawDeals, (item) => item.organizationId);

	let openPipelineIdr = 0;
	let openDealCount = 0;
	let wonTotalIdr = 0;
	let wonDealCount = 0;
	let activeOrgCount = 0;

	const organizationSummaries = organizations.map((org) => {
		const orgDeals = dealsByOrgId.get(org.id) ?? [];

		let orgOpenCount = 0;
		let orgOpenValue = 0;
		let orgWonCount = 0;
		let orgWonValue = 0;
		let orgLostCount = 0;
		let needsQuoteCount = 0;
		let pendingHandoffCount = 0;
		let highestOpenStage: (typeof stages)[number] | null = null;
		let nearestCloseDate: string | null = null;
		let lastActivityAt = org.createdAt;
		const openOwnerNames = new Set<string>();
		const allOwnerNames = new Set<string>();

		for (const item of orgDeals) {
			const stage = stageById.get(item.stageId);
			const ownerName = item.ownerId !== null ? userNameById.get(item.ownerId) : undefined;
			if (ownerName) allOwnerNames.add(ownerName);

			if (item.updatedAt.getTime() > lastActivityAt.getTime()) {
				lastActivityAt = item.updatedAt;
			}

			const briefStatus = handoffByDealId.get(item.id);
			if (briefStatus && PENDING_HANDOFF_STATUSES.has(briefStatus)) {
				pendingHandoffCount += 1;
			}

			if (stage?.isClosedWon) {
				orgWonCount += 1;
				orgWonValue += item.valueIdr;
			} else if (stage?.isClosedLost) {
				orgLostCount += 1;
			} else {
				orgOpenCount += 1;
				orgOpenValue += item.valueIdr;
				if (ownerName) openOwnerNames.add(ownerName);

				if ((quoteCountByDealId.get(item.id) ?? 0) === 0) {
					needsQuoteCount += 1;
				}
				if (stage && (!highestOpenStage || stage.position > highestOpenStage.position)) {
					highestOpenStage = stage;
				}
				if (
					item.expectedCloseDate &&
					(!nearestCloseDate || item.expectedCloseDate < nearestCloseDate)
				) {
					nearestCloseDate = item.expectedCloseDate;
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
			...org,
			openDealCount: orgOpenCount,
			openValueIdr: orgOpenValue,
			wonDealCount: orgWonCount,
			wonValueIdr: orgWonValue,
			totalDealCount: orgDeals.length,
			pipelineStatus,
			highestOpenStageName: highestOpenStage?.name ?? null,
			highestOpenStageRequiresQuote: highestOpenStage?.requiresQuote ?? false,
			needsQuoteCount,
			pendingHandoffCount,
			contactCount: contactCountByOrgId.get(org.id) ?? 0,
			decisionMakerName: decisionMakerByOrgId.get(org.id) ?? null,
			nearestCloseDate,
			lastActivityAt,
			ownerNames: openOwnerNames.size > 0 ? [...openOwnerNames] : [...allOwnerNames]
		};
	});

	organizationSummaries.sort((a, b) => {
		if (b.openValueIdr !== a.openValueIdr) return b.openValueIdr - a.openValueIdr;
		if (b.wonValueIdr !== a.wonValueIdr) return b.wonValueIdr - a.wonValueIdr;
		return a.name.localeCompare(b.name, 'id-ID');
	});

	const leads = rawLeads.map((item) => ({
		id: item.id,
		organizationId: item.organizationId,
		organizationName:
			item.organizationId !== null ? (organizationNameById.get(item.organizationId) ?? null) : null,
		ownerId: item.ownerId,
		ownerName: item.ownerId !== null ? (userNameById.get(item.ownerId) ?? null) : null,
		companyName: item.companyName,
		contactName: item.contactName,
		contactEmail: item.contactEmail,
		source: item.source,
		status: item.status,
		notes: item.notes,
		createdAt: item.createdAt
	}));

	const overviewStats = {
		openPipelineIdr,
		openDealCount,
		wonTotalIdr,
		wonDealCount,
		activeOrgCount,
		totalOrgCount: organizations.length,
		activeLeadCount: leads.filter((item) => item.status === 'new' || item.status === 'qualified')
			.length
	};

	return {
		stages,
		packages,
		users,
		organizations: organizations.map(({ id, name }) => ({ id, name })),
		organizationSummaries,
		overviewStats,
		leads
	};
}

export async function loadOrganizationPipeline(organizationId: number) {
	const [[organizationRow], reference, contacts, rawDeals] = await Promise.all([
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
			.where(eq(organization.id, organizationId))
			.limit(1),
		loadPipelineReferenceData(),
		db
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
			.where(eq(contact.organizationId, organizationId))
			.orderBy(desc(contact.isDecisionMaker), asc(contact.name), asc(contact.id)),
		db
			.select()
			.from(deal)
			.where(eq(deal.organizationId, organizationId))
			.orderBy(desc(deal.updatedAt), desc(deal.id))
	]);

	if (!organizationRow) {
		throw error(404, 'Organisasi tidak ditemukan.');
	}

	const dealIds = rawDeals.map((item) => item.id);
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
						.where(inArray(clientAccount.dealId, dealIds))
						.orderBy(asc(clientAccount.id)),
					db
						.select({
							dealId: handoffBrief.dealId,
							status: handoffBrief.status
						})
						.from(handoffBrief)
						.where(inArray(handoffBrief.dealId, dealIds))
				])
			: [[], [], []];

	const { stages, packages, users } = reference;
	const stageById = new Map(stages.map((stage) => [stage.id, stage]));
	const packageNameById = new Map(packages.map((pkg) => [pkg.id, pkg.name]));
	const userNameById = new Map(users.map((member) => [member.id, member.name]));
	const accountIdByDealId = new Map(accounts.map((account) => [account.dealId, account.id]));
	const handoffByDealId = new Map<number, HandoffStatus>(
		briefs.map((brief) => [brief.dealId, brief.status])
	);
	const quotesByDealId = Map.groupBy(rawQuotes, (quote) => quote.dealId);

	let openValueIdr = 0;
	let openCount = 0;
	let wonValueIdr = 0;
	let wonCount = 0;
	let lostCount = 0;

	const deals = rawDeals.map((item) => {
		const stage = stageById.get(item.stageId);
		const dealQuotes = quotesByDealId.get(item.id) ?? [];

		if (stage?.isClosedWon) {
			wonCount += 1;
			wonValueIdr += item.valueIdr;
		} else if (stage?.isClosedLost) {
			lostCount += 1;
		} else {
			openCount += 1;
			openValueIdr += item.valueIdr;
		}

		return {
			id: item.id,
			organizationId: item.organizationId,
			organizationName: organizationRow.name,
			stageId: item.stageId,
			stageName: stage?.name ?? '-',
			packageId: item.packageId,
			packageName: item.packageId !== null ? (packageNameById.get(item.packageId) ?? null) : null,
			ownerId: item.ownerId,
			ownerName: item.ownerId !== null ? (userNameById.get(item.ownerId) ?? null) : null,
			title: item.title,
			valueIdr: item.valueIdr,
			probability: item.probability,
			expectedCloseDate: item.expectedCloseDate,
			isLocked: item.isLocked,
			isExpansion: item.isExpansion,
			closedWonAt: item.closedWonAt,
			clientAccountId: accountIdByDealId.get(item.id) ?? null,
			handoffStatus: handoffByDealId.get(item.id) ?? null,
			quoteCount: dealQuotes.length,
			quotes: dealQuotes
		};
	});

	const decided = wonCount + lostCount;
	const stats = {
		openValueIdr,
		openCount,
		wonValueIdr,
		wonCount,
		lostCount,
		winRatePct: decided > 0 ? Math.round((wonCount / decided) * 100) : null,
		contactCount: contacts.length,
		primaryAccountId: accounts[0]?.id ?? null
	};

	return {
		organization: organizationRow,
		stats,
		stages,
		packages,
		users,
		contacts,
		deals
	};
}
