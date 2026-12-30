import { DAY_MS } from '#lib/shared/format.ts';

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

/**
 * Pure Executive KPI calculator:
 * - Avg. Time-to-Onboard (days): mean net elapsed SLA ms / DAY_MS across completed accounts.
 * - Handoff Rejection Rate (%): sum(rejectionCount) / count(briefs submitted or rejected) * 100.
 * - Pipeline Velocity (IDR/day): sum(openDealValue) * winRate / max(1, avgCycleDays).
 * - NRR (%): (retained contract value + closed-won expansion value) / total contract value * 100.
 */
export function calculateExecutiveKpis(
	{
		stages,
		deals,
		briefs,
		accounts,
		contracts
	}: {
		stages: Array<{ id: number; isClosedWon: boolean; isClosedLost: boolean }>;
		deals: Array<{
			stageId: number;
			valueIdr: number;
			isExpansion: boolean;
			closedWonAt: Date | null;
			createdAt: Date;
			updatedAt: Date;
		}>;
		briefs: Array<{ status: string; submittedAt: Date | null; rejectionCount: number }>;
		accounts: Array<{
			status: string;
			healthStatus: string;
			slaStartedAt: Date;
			slaPausedAt: Date | null;
			slaPausedTotalMs: number;
			onboardingCompletedAt: Date | null;
		}>;
		contracts: Array<{ status: string; valueIdr: number }>;
	},
	now = new Date()
): ExecutiveKpis {
	// Average Time To Board
	const completedAccounts = accounts.filter((account) => account.onboardingCompletedAt !== null);
	const avgTimeToOnboardDays =
		completedAccounts.length === 0
			? null
			: Math.round(
					(completedAccounts.reduce(
						(sum, account) => sum + computeEffectiveSlaMs(account, now) / DAY_MS,
						0
					) /
						completedAccounts.length) *
						100
				) / 100;

	// HandOff Rejection Rate
	const eligibleBriefsCount = briefs.filter(
		(brief) => brief.submittedAt !== null || brief.rejectionCount > 0
	).length;
	const totalRejections = briefs.reduce((sum, brief) => sum + brief.rejectionCount, 0);
	const handoffRejectionRatePct =
		eligibleBriefsCount === 0 ? 0 : Math.round((totalRejections / eligibleBriefsCount) * 1000) / 10;

	// Build up for Pipeline Vector & Net Revenue Retention
	const stageById = new Map(stages.map((stage) => [stage.id, stage]));
	let openDealsCount = 0;
	let openDealsValueSum = 0;
	let lostDealsCount = 0;
	let wonDealsCount = 0;
	let wonCycleDaysSum = 0;
	let wonExpansionValue = 0;

	for (const dealRow of deals) {
		const stage = stageById.get(dealRow.stageId);
		if (!stage) continue;
		if (stage.isClosedWon) {
			wonDealsCount++;
			const closedMs = (dealRow.closedWonAt ?? dealRow.updatedAt).getTime();
			wonCycleDaysSum += Math.max(0, closedMs - dealRow.createdAt.getTime()) / DAY_MS;
			if (dealRow.isExpansion) {
				wonExpansionValue += dealRow.valueIdr;
			}
		} else if (stage.isClosedLost) {
			lostDealsCount++;
		} else {
			openDealsCount++;
			openDealsValueSum += dealRow.valueIdr;
		}
	}

	// Pipeline Velocity
	let pipelineVelocityIdrPerDay = 0;
	const closedDealsCount = wonDealsCount + lostDealsCount;
	if (openDealsCount > 0 && closedDealsCount > 0 && wonDealsCount > 0) {
		const winRate = wonDealsCount / closedDealsCount;
		const avgCycleDays = Math.max(1, wonCycleDaysSum / wonDealsCount);
		pipelineVelocityIdrPerDay = Math.round((openDealsValueSum * winRate) / avgCycleDays);
	}

	// Build up for Net Revenue Retention
	let baselineContractValue = 0;
	let retainedContractValue = 0;
	for (const contractRow of contracts) {
		baselineContractValue += contractRow.valueIdr;
		if (
			contractRow.status === 'active' ||
			contractRow.status === 'renewal_created' ||
			contractRow.status === 'renewed'
		) {
			retainedContractValue += contractRow.valueIdr;
		}
	}

	// Net Revenue Retention
	const nrrPct =
		baselineContractValue > 0
			? Math.round(((retainedContractValue + wonExpansionValue) / baselineContractValue) * 1000) /
				10
			: 0;

	let activeAccounts = 0;
	let blockedAccounts = 0;
	let redHealthAccounts = 0;
	for (const accountRow of accounts) {
		if (accountRow.status === 'active') activeAccounts++;
		if (accountRow.status === 'blocked_by_client') blockedAccounts++;
		if (accountRow.healthStatus === 'red' && accountRow.status !== 'churned') redHealthAccounts++;
	}

	return {
		avgTimeToOnboardDays,
		handoffRejectionRatePct,
		pipelineVelocityIdrPerDay,
		nrrPct,
		counts: {
			totalDeals: deals.length,
			openDeals: openDealsCount,
			closedWonDeals: wonDealsCount,
			pendingHandoffs: briefs.filter((brief) => brief.status === 'submitted').length,
			activeAccounts,
			blockedAccounts,
			redHealthAccounts
		}
	};
}
