import { redirect } from '@sveltejs/kit';
import { and, asc, desc, eq, inArray, lte, ne, or, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { auth } from '#lib/server/auth.ts';
import { requireRole, requireUser } from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import { user as userTable } from '#lib/server/db/auth.schema.ts';
import {
	clientAccount,
	contract,
	deal,
	handoffBrief,
	organization,
	pipelineStage,
	servicePackage
} from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import { calculateExecutiveKpis, loadExecutiveSnapshot } from '#lib/server/domain/kpis.ts';
import { computeEffectiveSlaMs, getActiveSlaPolicy } from '#lib/server/domain/sla.ts';
import { DAY_MS, daysUntilIsoDate, toIsoDateString } from '#lib/shared/format.ts';

export const load: PageServerLoad = async (event) => {
	requireUser(event);

	const now = new Date();
	await evaluateAccountAutomations(now);

	const policy = await getActiveSlaPolicy();
	const renewalWindowDays = policy.renewalWindowDays > 0 ? policy.renewalWindowDays : 60;
	const renewalHorizonDate = toIsoDateString(new Date(now.getTime() + renewalWindowDays * DAY_MS));

	const [snapshot, pendingHandoffs, attentionAccountRows, expiringContractRows, recentOpenDeals] =
		await Promise.all([
			loadExecutiveSnapshot(),
			db
				.select({
					id: handoffBrief.id,
					dealTitle: deal.title,
					organizationName: organization.name,
					packageName: servicePackage.name,
					status: handoffBrief.status,
					rejectionCount: handoffBrief.rejectionCount,
					submittedAt: handoffBrief.submittedAt
				})
				.from(handoffBrief)
				.innerJoin(deal, eq(handoffBrief.dealId, deal.id))
				.innerJoin(organization, eq(deal.organizationId, organization.id))
				.leftJoin(servicePackage, eq(handoffBrief.packageId, servicePackage.id))
				.where(inArray(handoffBrief.status, ['submitted', 'clarification_requested']))
				.orderBy(asc(handoffBrief.submittedAt), desc(handoffBrief.updatedAt))
				.limit(5),
			db
				.select({
					id: clientAccount.id,
					organizationName: organization.name,
					dealTitle: deal.title,
					status: clientAccount.status,
					healthStatus: clientAccount.healthStatus,
					healthReason: clientAccount.healthReason,
					accountManagerName: userTable.name,
					slaTargetDays: clientAccount.slaTargetDays,
					slaStartedAt: clientAccount.slaStartedAt,
					slaPausedAt: clientAccount.slaPausedAt,
					slaPausedTotalMs: clientAccount.slaPausedTotalMs,
					onboardingCompletedAt: clientAccount.onboardingCompletedAt
				})
				.from(clientAccount)
				.innerJoin(organization, eq(clientAccount.organizationId, organization.id))
				.innerJoin(deal, eq(clientAccount.dealId, deal.id))
				.leftJoin(userTable, eq(clientAccount.accountManagerId, userTable.id))
				.where(
					and(
						ne(clientAccount.status, 'churned'),
						or(eq(clientAccount.status, 'blocked_by_client'), eq(clientAccount.healthStatus, 'red'))
					)
				)
				.orderBy(
					sql`case when ${clientAccount.status} = 'blocked_by_client' then 0 else 1 end`,
					asc(clientAccount.slaStartedAt)
				)
				.limit(5),
			db
				.select({
					id: contract.id,
					accountId: contract.accountId,
					organizationName: organization.name,
					title: contract.title,
					valueIdr: contract.valueIdr,
					endDate: contract.endDate,
					status: contract.status
				})
				.from(contract)
				.innerJoin(clientAccount, eq(contract.accountId, clientAccount.id))
				.innerJoin(organization, eq(clientAccount.organizationId, organization.id))
				.where(
					and(
						inArray(contract.status, ['active', 'renewal_created']),
						ne(clientAccount.status, 'churned'),
						lte(contract.endDate, renewalHorizonDate)
					)
				)
				.orderBy(asc(contract.endDate), asc(contract.id))
				.limit(5),
			db
				.select({
					id: deal.id,
					title: deal.title,
					organizationName: organization.name,
					stageName: pipelineStage.name,
					valueIdr: deal.valueIdr,
					probability: deal.probability,
					isExpansion: deal.isExpansion,
					ownerName: userTable.name
				})
				.from(deal)
				.innerJoin(organization, eq(deal.organizationId, organization.id))
				.innerJoin(pipelineStage, eq(deal.stageId, pipelineStage.id))
				.leftJoin(userTable, eq(deal.ownerId, userTable.id))
				.where(and(eq(pipelineStage.isClosedWon, false), eq(pipelineStage.isClosedLost, false)))
				.orderBy(desc(deal.updatedAt), desc(deal.id))
				.limit(5)
		]);

	const kpis = calculateExecutiveKpis(snapshot, now);

	const stageTotals = new Map<number, { count: number; valueIdr: number }>();
	for (const dealRow of snapshot.deals) {
		const entry = stageTotals.get(dealRow.stageId) ?? { count: 0, valueIdr: 0 };
		entry.count++;
		entry.valueIdr += dealRow.valueIdr;
		stageTotals.set(dealRow.stageId, entry);
	}

	const stageDistribution = snapshot.stages.map((stage) => {
		const totals = stageTotals.get(stage.id);
		return {
			id: stage.id,
			name: stage.name,
			isClosedWon: stage.isClosedWon,
			isClosedLost: stage.isClosedLost,
			count: totals?.count ?? 0,
			valueIdr: totals?.valueIdr ?? 0
		};
	});

	const accountStatusCounts = {
		onboarding: 0,
		blocked_by_client: 0,
		active: 0,
		churned: 0
	};
	const accountHealthCounts = {
		green: 0,
		yellow: 0,
		red: 0
	};
	for (const accountRow of snapshot.accounts) {
		accountStatusCounts[accountRow.status]++;
		if (accountRow.status !== 'churned') {
			accountHealthCounts[accountRow.healthStatus]++;
		}
	}

	const inProgressHandoffCount = snapshot.briefs.filter(
		(brief) => brief.status === 'submitted' || brief.status === 'clarification_requested'
	).length;

	return {
		policy: {
			onboardingTargetDays: policy.onboardingTargetDays,
			renewalWindowDays
		},
		kpis,
		inProgressHandoffCount,
		stageDistribution,
		accountStatusCounts,
		accountHealthCounts,
		pendingHandoffs: pendingHandoffs.map((row) => ({
			...row,
			submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null
		})),
		attentionAccounts: attentionAccountRows.map((row) => ({
			id: row.id,
			organizationName: row.organizationName,
			dealTitle: row.dealTitle,
			status: row.status,
			healthStatus: row.healthStatus,
			healthReason: row.healthReason,
			accountManagerName: row.accountManagerName,
			slaTargetDays: row.slaTargetDays,
			slaElapsedMs: computeEffectiveSlaMs(row, now),
			slaPaused: row.slaPausedAt !== null
		})),
		expiringContracts: expiringContractRows.map((row) => ({
			id: row.id,
			accountId: row.accountId,
			organizationName: row.organizationName,
			title: row.title,
			valueIdr: Number(row.valueIdr),
			endDate: row.endDate,
			status: row.status,
			daysUntilExpiry: daysUntilIsoDate(row.endDate, now)
		})),
		recentOpenDeals: recentOpenDeals.map((row) => ({
			...row,
			valueIdr: Number(row.valueIdr)
		}))
	};
};

export const actions: Actions = {
	signOut: async (event) => {
		await auth.api.signOut({ headers: event.request.headers });
		return redirect(302, '/');
	},
	runEvaluation: async (event) => {
		requireRole(event, ['admin', 'am']);
		const evaluation = await evaluateAccountAutomations();
		return { evaluation };
	}
};
