import { redirect } from '@sveltejs/kit';
import { and, asc, desc, eq, inArray, lte, or, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { auth } from '#lib/server/auth.ts';
import { getActiveSlaPolicy, requireRole, requireUser } from '#lib/server/authz.ts';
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
import { computeExecutiveKpis } from '#lib/server/domain/kpis.ts';
import { computeEffectiveSlaMs, evaluateAccountAutomations } from '#lib/server/domain/rules.ts';

const DAY_MS = 86_400_000;

function toDateString(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);

	await evaluateAccountAutomations();

	const now = new Date();
	const policy = await getActiveSlaPolicy();
	const renewalWindowDays = policy.renewalWindowDays > 0 ? policy.renewalWindowDays : 60;
	const renewalHorizonStr = toDateString(new Date(now.getTime() + renewalWindowDays * DAY_MS));

	const [
		kpis,
		stages,
		stageTotals,
		accountStatuses,
		accountHealths,
		pendingHandoffs,
		attentionAccountRows,
		expiringContractRows,
		recentOpenDeals
	] = await Promise.all([
		computeExecutiveKpis(now),
		db
			.select({
				id: pipelineStage.id,
				name: pipelineStage.name,
				slug: pipelineStage.slug,
				position: pipelineStage.position,
				isClosedWon: pipelineStage.isClosedWon,
				isClosedLost: pipelineStage.isClosedLost
			})
			.from(pipelineStage)
			.orderBy(asc(pipelineStage.position), asc(pipelineStage.id)),
		db
			.select({
				stageId: deal.stageId,
				dealCount: sql<number>`count(*)`,
				totalValueIdr: sql<number>`coalesce(sum(${deal.valueIdr}), 0)`
			})
			.from(deal)
			.groupBy(deal.stageId),
		db
			.select({
				status: clientAccount.status,
				total: sql<number>`count(*)`
			})
			.from(clientAccount)
			.groupBy(clientAccount.status),
		db
			.select({
				healthStatus: clientAccount.healthStatus,
				total: sql<number>`count(*)`
			})
			.from(clientAccount)
			.where(sql`${clientAccount.status} <> 'churned'`)
			.groupBy(clientAccount.healthStatus),
		db
			.select({
				id: handoffBrief.id,
				dealId: handoffBrief.dealId,
				dealTitle: deal.title,
				orgName: organization.name,
				packageName: servicePackage.name,
				status: handoffBrief.status,
				rejectionCount: handoffBrief.rejectionCount,
				submittedAt: handoffBrief.submittedAt,
				updatedAt: handoffBrief.updatedAt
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
				orgName: organization.name,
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
					sql`${clientAccount.status} <> 'churned'`,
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
				orgName: organization.name,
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
					sql`${clientAccount.status} <> 'churned'`,
					lte(contract.endDate, renewalHorizonStr)
				)
			)
			.orderBy(asc(contract.endDate), asc(contract.id))
			.limit(5),
		db
			.select({
				id: deal.id,
				title: deal.title,
				orgName: organization.name,
				stageName: pipelineStage.name,
				valueIdr: deal.valueIdr,
				probability: deal.probability,
				isExpansion: deal.isExpansion,
				ownerName: userTable.name,
				updatedAt: deal.updatedAt
			})
			.from(deal)
			.innerJoin(organization, eq(deal.organizationId, organization.id))
			.innerJoin(pipelineStage, eq(deal.stageId, pipelineStage.id))
			.leftJoin(userTable, eq(deal.ownerId, userTable.id))
			.where(and(eq(pipelineStage.isClosedWon, false), eq(pipelineStage.isClosedLost, false)))
			.orderBy(desc(deal.updatedAt), desc(deal.id))
			.limit(5)
	]);

	const stageTotalsMap = new Map(
		stageTotals.map((row) => [
			row.stageId,
			{ count: Number(row.dealCount), valueIdr: Number(row.totalValueIdr) }
		])
	);

	const stageDistribution = stages.map((stage) => {
		const totals = stageTotalsMap.get(stage.id);
		return {
			id: stage.id,
			name: stage.name,
			isClosedWon: stage.isClosedWon,
			isClosedLost: stage.isClosedLost,
			count: totals?.count ?? 0,
			valueIdr: totals?.valueIdr ?? 0
		};
	});

	const statusCounts = {
		onboarding: 0,
		blocked_by_client: 0,
		active: 0,
		churned: 0
	};
	for (const row of accountStatuses) {
		statusCounts[row.status] = Number(row.total);
	}

	const healthCounts = {
		green: 0,
		yellow: 0,
		red: 0
	};
	for (const row of accountHealths) {
		healthCounts[row.healthStatus] = Number(row.total);
	}

	const attentionAccounts = attentionAccountRows.map((row) => ({
		id: row.id,
		orgName: row.orgName,
		dealTitle: row.dealTitle,
		status: row.status,
		healthStatus: row.healthStatus,
		healthReason: row.healthReason,
		accountManagerName: row.accountManagerName,
		slaTargetDays: row.slaTargetDays,
		effectiveSlaMs: computeEffectiveSlaMs(row, now),
		slaPaused: row.slaPausedAt !== null
	}));

	const todayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
	const expiringContracts = expiringContractRows.map((row) => {
		const endMs = Date.parse(`${row.endDate}T00:00:00Z`);
		const daysRemaining = Number.isNaN(endMs) ? 0 : Math.ceil((endMs - todayMs) / DAY_MS);
		return {
			id: row.id,
			accountId: row.accountId,
			orgName: row.orgName,
			title: row.title,
			valueIdr: Number(row.valueIdr),
			endDate: row.endDate,
			status: row.status,
			daysRemaining
		};
	});

	return {
		user: {
			id: currentUser.id,
			name: currentUser.name,
			role: currentUser.role
		},
		policy: {
			onboardingTargetDays: policy.onboardingTargetDays,
			renewalWindowDays
		},
		kpis,
		stageDistribution,
		accountStatusCounts: statusCounts,
		accountHealthCounts: healthCounts,
		pendingHandoffs: pendingHandoffs.map((row) => ({
			...row,
			submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
			updatedAt: row.updatedAt.toISOString()
		})),
		attentionAccounts,
		expiringContracts,
		recentOpenDeals: recentOpenDeals.map((row) => ({
			...row,
			valueIdr: Number(row.valueIdr),
			updatedAt: row.updatedAt.toISOString()
		}))
	};
};

export const actions: Actions = {
	signOut: async (event) => {
		await auth.api.signOut({
			headers: event.request.headers
		});
		return redirect(302, '/');
	},
	runEvaluation: async (event) => {
		requireRole(event, ['admin', 'am']);
		const evaluation = await evaluateAccountAutomations();
		return {
			ok: true,
			evaluation
		};
	}
};
