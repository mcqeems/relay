import { db } from '#lib/server/db/index.ts';
import {
	clientAccount,
	contract,
	deal,
	handoffBrief,
	pipelineStage
} from '#lib/server/db/schema.ts';
import { computeEffectiveSlaMs } from '#lib/server/domain/rules.ts';

const DAY_MS = 86_400_000;

export interface ExecutiveKpis {
	avgTimeToOnboardDays: number | null;
	handoffRejectionRatePct: number;
	pipelineVelocityIdrPerDay: number;
	nrrPct: number;
	counts: {
		totalDeals: number;
		openDeals: number;
		closedWonDeals: number;
		pendingHandoffs: number;
		activeAccounts: number;
		blockedAccounts: number;
		redHealthAccounts: number;
	};
}

/**
 * Executive KPI formulas:
 * - Avg. Time-to-Onboard (days): mean net elapsed SLA ms / 86_400_000 across completed accounts.
 * - Handoff Rejection Rate (%): sum(rejectionCount) / count(briefs submitted or rejected) * 100.
 * - Pipeline Velocity (IDR/day): openDealsCount * avgOpenDealValue * winRate / avgCycleDays
 *   where winRate = won / (won + lost) and avgCycleDays = max(1, mean(closedWonAt - createdAt) days).
 * - NRR (%): (sum(active/renewal_created/renewed contract valueIdr)
 *   + sum(closed-won expansion deal valueIdr)) / sum(all contract valueIdr) * 100.
 */
export async function computeExecutiveKpis(now = new Date()): Promise<ExecutiveKpis> {
	const [stages, deals, briefs, accounts, contracts] = await Promise.all([
		db.select().from(pipelineStage),
		db.select().from(deal),
		db.select().from(handoffBrief),
		db.select().from(clientAccount),
		db.select().from(contract)
	]);

	const completedAccounts = accounts.filter((a) => a.onboardingCompletedAt !== null);
	const avgTimeToOnboardDays =
		completedAccounts.length === 0
			? null
			: Math.round(
					(completedAccounts.reduce((sum, a) => sum + computeEffectiveSlaMs(a, now) / DAY_MS, 0) /
						completedAccounts.length) *
						100
				) / 100;

	const eligibleBriefs = briefs.filter((b) => b.submittedAt !== null || b.rejectionCount > 0);
	const totalRejections = briefs.reduce((sum, b) => sum + b.rejectionCount, 0);
	const handoffRejectionRatePct =
		eligibleBriefs.length === 0
			? 0
			: Math.round((totalRejections / eligibleBriefs.length) * 1000) / 10;

	const stageById = new Map(stages.map((s) => [s.id, s]));
	const openDeals = deals.filter((d) => {
		const stage = stageById.get(d.stageId);
		return stage ? !stage.isClosedWon && !stage.isClosedLost : false;
	});
	const wonDeals = deals.filter((d) => stageById.get(d.stageId)?.isClosedWon === true);
	const lostDeals = deals.filter((d) => stageById.get(d.stageId)?.isClosedLost === true);

	let pipelineVelocityIdrPerDay = 0;
	const closedTotal = wonDeals.length + lostDeals.length;
	if (openDeals.length > 0 && closedTotal > 0 && wonDeals.length > 0) {
		const avgOpenValue = openDeals.reduce((sum, d) => sum + d.valueIdr, 0) / openDeals.length;
		const winRate = wonDeals.length / closedTotal;
		const rawAvgCycleDays =
			wonDeals.reduce((sum, d) => {
				const closedMs = (d.closedWonAt ?? d.updatedAt).getTime();
				return sum + Math.max(0, closedMs - d.createdAt.getTime()) / DAY_MS;
			}, 0) / wonDeals.length;
		const avgCycleDays = rawAvgCycleDays < 1 ? 1 : rawAvgCycleDays;
		pipelineVelocityIdrPerDay = Math.round(
			(openDeals.length * avgOpenValue * winRate) / avgCycleDays
		);
	}

	const baselineContractValue = contracts.reduce((sum, c) => sum + c.valueIdr, 0);
	let nrrPct = 0;
	if (baselineContractValue > 0) {
		const retainedValue = contracts
			.filter(
				(c) => c.status === 'active' || c.status === 'renewal_created' || c.status === 'renewed'
			)
			.reduce((sum, c) => sum + c.valueIdr, 0);
		const expansionValue = wonDeals
			.filter((d) => d.isExpansion)
			.reduce((sum, d) => sum + d.valueIdr, 0);
		nrrPct = Math.round(((retainedValue + expansionValue) / baselineContractValue) * 1000) / 10;
	}

	return {
		avgTimeToOnboardDays,
		handoffRejectionRatePct,
		pipelineVelocityIdrPerDay,
		nrrPct,
		counts: {
			totalDeals: deals.length,
			openDeals: openDeals.length,
			closedWonDeals: wonDeals.length,
			// Briefs submitted by Sales and awaiting AM review.
			pendingHandoffs: briefs.filter((b) => b.status === 'submitted').length,
			activeAccounts: accounts.filter((a) => a.status === 'active').length,
			blockedAccounts: accounts.filter((a) => a.status === 'blocked_by_client').length,
			redHealthAccounts: accounts.filter((a) => a.healthStatus === 'red' && a.status !== 'churned')
				.length
		}
	};
}
