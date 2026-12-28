import { and, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	clientAccount,
	contract,
	onboardingTask,
	touchpointLog
} from '#lib/server/db/schema.ts';
import type { HealthStatus } from '#lib/shared/enums.ts';
import { DAY_MS, toIsoDateString } from '#lib/shared/format.ts';
import type { AutomationDelta } from '#lib/shared/labels.ts';
import { insertExpansionDeal } from './expansion.ts';
import { getActiveSlaPolicy, type ActiveSlaPolicy } from './sla.ts';

type AccountRow = typeof clientAccount.$inferSelect;
type TaskRow = typeof onboardingTask.$inferSelect;
type BlockerRow = typeof accountBlocker.$inferSelect;
type TouchpointRow = typeof touchpointLog.$inferSelect;
type ContractRow = typeof contract.$inferSelect;

const BLOCKER_RED_WINDOW_MS = 3 * DAY_MS;
const NEGATIVE_SENTIMENT_WINDOW_MS = 30 * DAY_MS;

function indexLatestTouchpoints(touchpoints: TouchpointRow[]): Map<number, TouchpointRow> {
	const latestByAccount = new Map<number, TouchpointRow>();
	for (const touchpoint of touchpoints) {
		const previous = latestByAccount.get(touchpoint.accountId);
		if (
			!previous ||
			touchpoint.occurredAt.getTime() > previous.occurredAt.getTime() ||
			(touchpoint.occurredAt.getTime() === previous.occurredAt.getTime() &&
				touchpoint.id > previous.id)
		) {
			latestByAccount.set(touchpoint.accountId, touchpoint);
		}
	}
	return latestByAccount;
}

async function syncAccountBlockers(
	accountId: number,
	overdueClientTasks: TaskRow[],
	activeBlockers: BlockerRow[],
	now: Date
): Promise<{
	remainingActiveBlockers: BlockerRow[];
	blockersOpened: number;
	blockersResolved: number;
}> {
	const overdueTaskIds = new Set(overdueClientTasks.map((task) => task.id));
	let blockersOpened = 0;
	let blockersResolved = 0;

	for (const task of overdueClientTasks) {
		if (activeBlockers.some((blocker) => blocker.taskId === task.id)) continue;
		const reason = `Tugas klien "${task.title}" melewati tenggat waktu.`;
		const [insertResult] = await db.insert(accountBlocker).values({
			accountId,
			taskId: task.id,
			reason,
			isActive: true,
			openedAt: now
		});
		activeBlockers.push({
			id: Number(insertResult.insertId),
			accountId,
			taskId: task.id,
			reason,
			isActive: true,
			openedAt: now,
			resolvedAt: null
		});
		blockersOpened++;
	}

	const remainingActiveBlockers: BlockerRow[] = [];
	for (const blocker of activeBlockers) {
		if (blocker.taskId !== null && !overdueTaskIds.has(blocker.taskId)) {
			const [updateResult] = await db
				.update(accountBlocker)
				.set({ isActive: false, resolvedAt: now })
				.where(and(eq(accountBlocker.id, blocker.id), eq(accountBlocker.isActive, true)));
			if (updateResult.affectedRows === 1) {
				blockersResolved++;
			}
		} else {
			remainingActiveBlockers.push(blocker);
		}
	}

	return { remainingActiveBlockers, blockersOpened, blockersResolved };
}

function computeNextAccountStatus(
	accountRow: AccountRow,
	accountTasks: TaskRow[],
	overdueClientTaskCount: number,
	now: Date
) {
	let status = accountRow.status;
	let slaPausedAt = accountRow.slaPausedAt;
	let slaPausedTotalMs = accountRow.slaPausedTotalMs;
	let onboardingCompletedAt = accountRow.onboardingCompletedAt;

	if (overdueClientTaskCount > 0) {
		status = 'blocked_by_client';
		if (!slaPausedAt) {
			slaPausedAt = now;
		}
	} else {
		if (slaPausedAt) {
			slaPausedTotalMs += Math.max(0, now.getTime() - slaPausedAt.getTime());
			slaPausedAt = null;
		}
		if (accountTasks.length > 0 && accountTasks.every((task) => task.status === 'approved')) {
			status = 'active';
			onboardingCompletedAt = onboardingCompletedAt ?? now;
		} else if (status === 'blocked_by_client') {
			status = 'onboarding';
		}
	}

	return { status, slaPausedAt, slaPausedTotalMs, onboardingCompletedAt };
}

function computeAccountHealth({
	accountRow,
	accountTasks,
	activeBlockers,
	latestTouchpoint,
	accountContracts,
	policy,
	renewalHorizonDate,
	nowMs
}: {
	accountRow: AccountRow;
	accountTasks: TaskRow[];
	activeBlockers: BlockerRow[];
	latestTouchpoint: TouchpointRow | null;
	accountContracts: ContractRow[];
	policy: ActiveSlaPolicy;
	renewalHorizonDate: string;
	nowMs: number;
}): { healthStatus: HealthStatus; healthReason: string } {
	const inactivityWindowMs = policy.inactivityHealthDays * DAY_MS;
	const lastActivityMs = latestTouchpoint
		? latestTouchpoint.occurredAt.getTime()
		: accountRow.createdAt.getTime();
	const isInactive = nowMs - lastActivityMs >= inactivityWindowMs;

	const hasBlockerOver3Days = activeBlockers.some(
		(blocker) => nowMs - blocker.openedAt.getTime() > BLOCKER_RED_WINDOW_MS
	);
	const hasRecentNegativeSentiment =
		latestTouchpoint !== null &&
		latestTouchpoint.sentiment === 'negative' &&
		nowMs - latestTouchpoint.occurredAt.getTime() <= NEGATIVE_SENTIMENT_WINDOW_MS;
	const hasExpiringContract = accountContracts.some(
		(item) =>
			(item.status === 'active' || item.status === 'renewal_created') &&
			item.endDate <= renewalHorizonDate
	);
	const hasOverdueIncompleteTask = accountTasks.some(
		(task) =>
			task.status !== 'submitted' && task.status !== 'approved' && task.dueAt.getTime() < nowMs
	);

	const redReasons: string[] = [];
	if (hasBlockerOver3Days) {
		redReasons.push('Blocker klien aktif lebih dari 3 hari.');
	}
	if (hasRecentNegativeSentiment) {
		redReasons.push('Sentimen touchpoint terakhir negatif dalam 30 hari terakhir.');
	}
	if (hasExpiringContract && isInactive) {
		redReasons.push(
			`Kontrak berakhir dalam ${policy.renewalWindowDays} hari tanpa touchpoint selama ≥${policy.inactivityHealthDays} hari.`
		);
	}

	if (redReasons.length > 0) {
		return { healthStatus: 'red', healthReason: redReasons.join(' ') };
	}

	const yellowReasons: string[] = [];
	if (activeBlockers.length > 0) {
		yellowReasons.push('Terdapat blocker klien aktif.');
	}
	if (hasOverdueIncompleteTask) {
		yellowReasons.push('Ada tugas onboarding yang melewati tenggat waktu.');
	}
	if (isInactive) {
		yellowReasons.push(`Belum ada touchpoint dalam ≥${policy.inactivityHealthDays} hari.`);
	}

	if (yellowReasons.length > 0) {
		return { healthStatus: 'yellow', healthReason: yellowReasons.join(' ') };
	}

	return {
		healthStatus: 'green',
		healthReason: 'Aktivitas dan onboarding berjalan normal.'
	};
}

export async function evaluateAccountAutomations(
	input?: Date | { now?: Date; accountId?: number }
): Promise<AutomationDelta> {
	const now = input instanceof Date ? input : (input?.now ?? new Date());
	const accountId = input instanceof Date ? undefined : input?.accountId;

	const policy = await getActiveSlaPolicy();
	const nowMs = now.getTime();
	const overdueCutoffMs = nowMs - policy.clientDueGraceDays * DAY_MS;
	const renewalHorizonDate = toIsoDateString(new Date(nowMs + policy.renewalWindowDays * DAY_MS));

	const [accounts, tasks, blockers, touchpoints, contracts] = await Promise.all(
		accountId !== undefined
			? [
					db.select().from(clientAccount).where(eq(clientAccount.id, accountId)),
					db.select().from(onboardingTask).where(eq(onboardingTask.accountId, accountId)),
					db.select().from(accountBlocker).where(eq(accountBlocker.accountId, accountId)),
					db.select().from(touchpointLog).where(eq(touchpointLog.accountId, accountId)),
					db.select().from(contract).where(eq(contract.accountId, accountId))
				]
			: [
					db.select().from(clientAccount),
					db.select().from(onboardingTask),
					db.select().from(accountBlocker),
					db.select().from(touchpointLog),
					db.select().from(contract)
				]
	);

	const tasksByAccount = Map.groupBy(tasks, (task) => task.accountId);
	const blockersByAccount = Map.groupBy(blockers, (blocker) => blocker.accountId);
	const contractsByAccount = Map.groupBy(contracts, (item) => item.accountId);
	const latestTouchpointByAccount = indexLatestTouchpoints(touchpoints);
	const accountById = new Map(accounts.map((accountRow) => [accountRow.id, accountRow]));

	let blockersOpened = 0;
	let blockersResolved = 0;
	let healthUpdated = 0;
	let renewalsCreated = 0;

	for (const accountRow of accounts) {
		if (accountRow.status === 'churned') continue;

		const accountTasks = tasksByAccount.get(accountRow.id) ?? [];
		const activeBlockers = (blockersByAccount.get(accountRow.id) ?? []).filter(
			(blocker) => blocker.isActive
		);
		const overdueClientTasks = accountTasks.filter(
			(task) =>
				task.ownerType === 'client' &&
				task.status !== 'submitted' &&
				task.status !== 'approved' &&
				task.dueAt.getTime() < overdueCutoffMs
		);

		const blockerResult = await syncAccountBlockers(
			accountRow.id,
			overdueClientTasks,
			activeBlockers,
			now
		);
		blockersOpened += blockerResult.blockersOpened;
		blockersResolved += blockerResult.blockersResolved;

		const nextStatus = computeNextAccountStatus(
			accountRow,
			accountTasks,
			overdueClientTasks.length,
			now
		);
		const nextHealth = computeAccountHealth({
			accountRow,
			accountTasks,
			activeBlockers: blockerResult.remainingActiveBlockers,
			latestTouchpoint: latestTouchpointByAccount.get(accountRow.id) ?? null,
			accountContracts: contractsByAccount.get(accountRow.id) ?? [],
			policy,
			renewalHorizonDate,
			nowMs
		});

		const statusChanged =
			nextStatus.status !== accountRow.status ||
			nextStatus.slaPausedAt?.getTime() !== accountRow.slaPausedAt?.getTime() ||
			nextStatus.slaPausedTotalMs !== accountRow.slaPausedTotalMs ||
			nextStatus.onboardingCompletedAt?.getTime() !== accountRow.onboardingCompletedAt?.getTime();
		const healthChanged =
			nextHealth.healthStatus !== accountRow.healthStatus ||
			nextHealth.healthReason !== accountRow.healthReason;

		if (statusChanged || healthChanged) {
			await db
				.update(clientAccount)
				.set({
					...nextStatus,
					...nextHealth
				})
				.where(eq(clientAccount.id, accountRow.id));
			if (healthChanged) {
				healthUpdated++;
			}
		}
	}

	for (const contractRow of contracts) {
		if (contractRow.status !== 'active' || contractRow.endDate > renewalHorizonDate) continue;
		const accountRow = accountById.get(contractRow.accountId);
		if (!accountRow || accountRow.status === 'churned') continue;

		const created = await db.transaction(async (tx) => {
			const [lockedContract] = await tx
				.select({ id: contract.id, status: contract.status })
				.from(contract)
				.where(eq(contract.id, contractRow.id))
				.limit(1);
			if (!lockedContract || lockedContract.status !== 'active') return false;

			const { dealId } = await insertExpansionDeal(tx, {
				accountId: contractRow.accountId,
				ownerId: accountRow.accountManagerId,
				valueIdr: contractRow.valueIdr
			});

			const [updateResult] = await tx
				.update(contract)
				.set({ status: 'renewal_created', renewalDealId: dealId })
				.where(and(eq(contract.id, contractRow.id), eq(contract.status, 'active')));
			return updateResult.affectedRows === 1;
		});

		if (created) renewalsCreated++;
	}

	return {
		blockersOpened,
		blockersResolved,
		healthUpdated,
		renewalsCreated
	};
}
