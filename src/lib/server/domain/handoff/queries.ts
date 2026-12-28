import { asc, desc, eq, inArray, isNotNull, or } from 'drizzle-orm';
import { canReviewHandoff, canSubmitHandoff } from '#lib/server/authz.ts';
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
	user
} from '#lib/server/db/schema.ts';
import { getActiveSlaPolicy } from '#lib/server/domain/sla.ts';
import type { UserRole } from '#lib/shared/enums.ts';
import { ensureHandoffBriefForClosedWon } from './rules.ts';

async function fetchHandoffDealRows() {
	return db
		.select({
			dealId: deal.id,
			dealTitle: deal.title,
			organizationId: deal.organizationId,
			organizationName: organization.name,
			organizationSector: organization.sector,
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
			accountId: clientAccount.id,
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

export async function loadHandoffQueue(currentUserRole: UserRole) {
	const canSubmit = canSubmitHandoff(currentUserRole);
	const canReview = canReviewHandoff(currentUserRole);
	const nowMs = Date.now();

	const [policy, initialDealRows] = await Promise.all([
		getActiveSlaPolicy(),
		fetchHandoffDealRows()
	]);

	let dealRows = initialDealRows;
	const missingBriefDealIds = dealRows
		.filter((row) => row.isClosedWon && row.briefId === null)
		.map((row) => row.dealId);

	if (canSubmit && missingBriefDealIds.length > 0) {
		await Promise.all(missingBriefDealIds.map((dealId) => ensureHandoffBriefForClosedWon(dealId)));
		dealRows = await fetchHandoffDealRows();
	}

	const dealIds = dealRows.map((row) => row.dealId);
	const organizationIds = [...new Set(dealRows.map((row) => row.organizationId))];

	const [packages, internalUsers, organizationContacts, stakeholderRows] = await Promise.all([
		db
			.select({
				id: servicePackage.id,
				name: servicePackage.name,
				defaultSlaDays: servicePackage.defaultSlaDays
			})
			.from(servicePackage)
			.orderBy(asc(servicePackage.name), asc(servicePackage.id)),
		db
			.select({
				id: user.id,
				name: user.name,
				role: user.role
			})
			.from(user)
			.orderBy(asc(user.name), asc(user.email)),
		organizationIds.length > 0
			? db
					.select({
						id: contact.id,
						organizationId: contact.organizationId,
						name: contact.name,
						title: contact.title
					})
					.from(contact)
					.where(inArray(contact.organizationId, organizationIds))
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

	const userNameById = new Map(internalUsers.map((member) => [member.id, member.name]));
	const packageById = new Map(
		packages.map((servicePackageRow) => [servicePackageRow.id, servicePackageRow])
	);
	const accountManagers = internalUsers.filter(
		(member) => member.role === 'am' || member.role === 'admin'
	);

	const contactsByOrganization = Map.groupBy(organizationContacts, (row) => row.organizationId);
	const stakeholdersByDeal = Map.groupBy(stakeholderRows, (row) => row.dealId);

	const items = dealRows.map((row) => {
		const resolvedPackageId = row.briefPackageId ?? row.dealPackageId ?? null;
		const resolvedPackage =
			resolvedPackageId !== null ? (packageById.get(resolvedPackageId) ?? null) : null;
		const reviewElapsedMs =
			row.briefStatus === 'submitted' && row.submittedAt
				? Math.max(0, nowMs - row.submittedAt.getTime())
				: null;

		return {
			dealId: row.dealId,
			dealTitle: row.dealTitle,
			organizationId: row.organizationId,
			organizationName: row.organizationName,
			organizationSector: row.organizationSector,
			isExpansion: row.isExpansion,
			valueIdr: row.valueIdr,
			ownerName: row.ownerId ? (userNameById.get(row.ownerId) ?? null) : null,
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
			submittedByName: row.submittedBy ? (userNameById.get(row.submittedBy) ?? null) : null,
			submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
			reviewElapsedMs,
			reviewedByName: row.reviewedBy ? (userNameById.get(row.reviewedBy) ?? null) : null,
			reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
			accountId: row.accountId,
			accountManagerName: row.accountManagerId
				? (userNameById.get(row.accountManagerId) ?? null)
				: null,
			portalToken: row.portalToken,
			portalEnabled: row.portalEnabled ?? false,
			contacts: (contactsByOrganization.get(row.organizationId) ?? []).map((item) => ({
				id: item.id,
				name: item.name,
				title: item.title
			})),
			stakeholders: (stakeholdersByDeal.get(row.dealId) ?? []).map((item) => ({
				id: item.id,
				contactId: item.contactId,
				contactName: item.contactName,
				contactEmail: item.contactEmail,
				contactPhone: item.contactPhone,
				contactTitle: item.contactTitle,
				roleType: item.roleType,
				notes: item.notes
			}))
		};
	});

	return {
		permissions: { canSubmit, canReview },
		handoffReviewHours: policy.handoffReviewHours,
		items,
		packages,
		accountManagers
	};
}
