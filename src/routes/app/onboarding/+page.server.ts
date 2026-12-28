import { desc, inArray } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { canEditOnboarding, requireUser } from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	clientAccount,
	contract,
	deal,
	onboardingTask,
	organization,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import { computeEffectiveSlaMs, getActiveSlaPolicy } from '#lib/server/domain/sla.ts';

function priorityWeight(account: { status: string; healthStatus: string }): number {
	if (account.healthStatus === 'red') return 0;
	if (account.status === 'blocked_by_client') return 1;
	if (account.healthStatus === 'yellow') return 2;
	if (account.status === 'onboarding') return 3;
	if (account.status === 'active') return 4;
	return 5;
}

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const now = new Date();

	const [automations, policy] = await Promise.all([
		evaluateAccountAutomations(now),
		getActiveSlaPolicy()
	]);

	const accounts = await db
		.select()
		.from(clientAccount)
		.orderBy(desc(clientAccount.updatedAt), desc(clientAccount.id));

	const accountIds = accounts.map((account) => account.id);
	const organizationIds = [...new Set(accounts.map((account) => account.organizationId))];
	const dealIds = [...new Set(accounts.map((account) => account.dealId))];
	const packageIds = [
		...new Set(
			accounts.map((account) => account.packageId).filter((id): id is number => id !== null)
		)
	];
	const managerIds = [
		...new Set(
			accounts.map((account) => account.accountManagerId).filter((id): id is string => id !== null)
		)
	];

	const [organizations, deals, packages, managers, tasks, blockers, contracts] =
		accounts.length === 0
			? [[], [], [], [], [], [], []]
			: await Promise.all([
					db
						.select({ id: organization.id, name: organization.name })
						.from(organization)
						.where(inArray(organization.id, organizationIds)),
					db.select({ id: deal.id, title: deal.title }).from(deal).where(inArray(deal.id, dealIds)),
					packageIds.length > 0
						? db
								.select({ id: servicePackage.id, name: servicePackage.name })
								.from(servicePackage)
								.where(inArray(servicePackage.id, packageIds))
						: Promise.resolve([]),
					managerIds.length > 0
						? db
								.select({ id: user.id, name: user.name })
								.from(user)
								.where(inArray(user.id, managerIds))
						: Promise.resolve([]),
					db
						.select({
							accountId: onboardingTask.accountId,
							status: onboardingTask.status
						})
						.from(onboardingTask)
						.where(inArray(onboardingTask.accountId, accountIds)),
					db
						.select({
							accountId: accountBlocker.accountId,
							isActive: accountBlocker.isActive
						})
						.from(accountBlocker)
						.where(inArray(accountBlocker.accountId, accountIds)),
					db
						.select({
							accountId: contract.accountId,
							status: contract.status,
							endDate: contract.endDate
						})
						.from(contract)
						.where(inArray(contract.accountId, accountIds))
				]);

	const organizationNameById = new Map(organizations.map((row) => [row.id, row.name]));
	const dealTitleById = new Map(deals.map((row) => [row.id, row.title]));
	const packageNameById = new Map(packages.map((row) => [row.id, row.name]));
	const managerNameById = new Map(managers.map((row) => [row.id, row.name]));

	const taskStatsByAccount = new Map<
		number,
		{ total: number; approved: number; submitted: number }
	>();
	for (const task of tasks) {
		const stats = taskStatsByAccount.get(task.accountId) ?? {
			total: 0,
			approved: 0,
			submitted: 0
		};
		stats.total++;
		if (task.status === 'approved') stats.approved++;
		else if (task.status === 'submitted') stats.submitted++;
		taskStatsByAccount.set(task.accountId, stats);
	}

	const activeBlockersByAccount = new Map<number, number>();
	for (const blocker of blockers) {
		if (!blocker.isActive) continue;
		activeBlockersByAccount.set(
			blocker.accountId,
			(activeBlockersByAccount.get(blocker.accountId) ?? 0) + 1
		);
	}

	const nearestContractEndByAccount = new Map<number, string>();
	for (const contractRow of contracts) {
		if (contractRow.status !== 'active' && contractRow.status !== 'renewal_created') continue;
		const previous = nearestContractEndByAccount.get(contractRow.accountId);
		if (!previous || contractRow.endDate < previous) {
			nearestContractEndByAccount.set(contractRow.accountId, contractRow.endDate);
		}
	}

	const counts = {
		all: accounts.length,
		onboarding: 0,
		blocked_by_client: 0,
		active: 0,
		red: 0
	};

	const queueAccounts = accounts
		.map((account) => {
			if (account.status === 'onboarding') counts.onboarding++;
			else if (account.status === 'blocked_by_client') counts.blocked_by_client++;
			else if (account.status === 'active') counts.active++;
			if (account.healthStatus === 'red') counts.red++;

			const taskStats = taskStatsByAccount.get(account.id) ?? {
				total: 0,
				approved: 0,
				submitted: 0
			};

			return {
				id: account.id,
				organizationName:
					organizationNameById.get(account.organizationId) ?? 'Organisasi tidak dikenal',
				dealTitle: dealTitleById.get(account.dealId) ?? '-',
				packageName:
					account.packageId !== null
						? (packageNameById.get(account.packageId) ?? 'Tanpa paket')
						: 'Tanpa paket',
				accountManagerName:
					account.accountManagerId !== null
						? (managerNameById.get(account.accountManagerId) ?? null)
						: null,
				status: account.status,
				healthStatus: account.healthStatus,
				slaTargetDays: account.slaTargetDays,
				slaElapsedMs: computeEffectiveSlaMs(account, now),
				slaPaused: Boolean(account.slaPausedAt),
				onboardingCompletedAt: account.onboardingCompletedAt,
				tasksTotal: taskStats.total,
				tasksApproved: taskStats.approved,
				tasksSubmitted: taskStats.submitted,
				activeBlockerCount: activeBlockersByAccount.get(account.id) ?? 0,
				nearestContractEnd: nearestContractEndByAccount.get(account.id) ?? null
			};
		})
		.sort(
			(first, second) => priorityWeight(first) - priorityWeight(second) || first.id - second.id
		);

	return {
		canEdit: canEditOnboarding(currentUser.role),
		renewalWindowDays: policy.renewalWindowDays > 0 ? policy.renewalWindowDays : 60,
		automations,
		counts,
		accounts: queueAccounts
	};
};
