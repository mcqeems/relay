import { desc, inArray } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	clientAccount,
	contract,
	deal,
	onboardingTask,
	organization,
	servicePackage,
	touchpointLog,
	user
} from '#lib/server/db/schema.ts';
import { canEditOnboarding, requireUser } from '#lib/server/authz.ts';
import { computeEffectiveSlaMs, evaluateAccountAutomations } from '#lib/server/domain/rules.ts';

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const now = new Date();

	const automations = await evaluateAccountAutomations(now);

	const accounts = await db
		.select()
		.from(clientAccount)
		.orderBy(desc(clientAccount.updatedAt), desc(clientAccount.id));

	if (accounts.length === 0) {
		return {
			user: {
				id: currentUser.id,
				name: currentUser.name,
				role: currentUser.role
			},
			canEdit: canEditOnboarding(currentUser.role),
			automations,
			counts: {
				all: 0,
				onboarding: 0,
				blocked_by_client: 0,
				active: 0,
				red: 0
			},
			accounts: []
		};
	}

	const accountIds = accounts.map((a) => a.id);
	const orgIds = [...new Set(accounts.map((a) => a.organizationId))];
	const dealIds = [...new Set(accounts.map((a) => a.dealId))];
	const packageIds = [
		...new Set(accounts.map((a) => a.packageId).filter((id): id is number => id !== null))
	];
	const amIds = [
		...new Set(accounts.map((a) => a.accountManagerId).filter((id): id is string => id !== null))
	];

	const [orgs, deals, packages, managers, tasks, blockers, touchpoints, contracts] =
		await Promise.all([
			db.select().from(organization).where(inArray(organization.id, orgIds)),
			db.select().from(deal).where(inArray(deal.id, dealIds)),
			packageIds.length > 0
				? db.select().from(servicePackage).where(inArray(servicePackage.id, packageIds))
				: Promise.resolve([]),
			amIds.length > 0
				? db
						.select({ id: user.id, name: user.name, email: user.email })
						.from(user)
						.where(inArray(user.id, amIds))
				: Promise.resolve([]),
			db.select().from(onboardingTask).where(inArray(onboardingTask.accountId, accountIds)),
			db.select().from(accountBlocker).where(inArray(accountBlocker.accountId, accountIds)),
			db
				.select()
				.from(touchpointLog)
				.where(inArray(touchpointLog.accountId, accountIds))
				.orderBy(desc(touchpointLog.occurredAt), desc(touchpointLog.id)),
			db.select().from(contract).where(inArray(contract.accountId, accountIds))
		]);

	const orgById = new Map(orgs.map((o) => [o.id, o]));
	const dealById = new Map(deals.map((d) => [d.id, d]));
	const pkgById = new Map(packages.map((p) => [p.id, p]));
	const amById = new Map(managers.map((m) => [m.id, m]));

	const tasksByAccount = new Map<number, typeof tasks>();
	for (const t of tasks) {
		const list = tasksByAccount.get(t.accountId);
		if (list) list.push(t);
		else tasksByAccount.set(t.accountId, [t]);
	}

	const activeBlockersByAccount = new Map<number, number>();
	for (const b of blockers) {
		if (!b.isActive) continue;
		activeBlockersByAccount.set(b.accountId, (activeBlockersByAccount.get(b.accountId) ?? 0) + 1);
	}

	const latestTpByAccount = new Map<number, (typeof touchpoints)[number]>();
	for (const tp of touchpoints) {
		if (!latestTpByAccount.has(tp.accountId)) {
			latestTpByAccount.set(tp.accountId, tp);
		}
	}

	const nextContractEndByAccount = new Map<number, string>();
	for (const c of contracts) {
		if (c.status !== 'active' && c.status !== 'renewal_created') continue;
		const prev = nextContractEndByAccount.get(c.accountId);
		if (!prev || c.endDate < prev) {
			nextContractEndByAccount.set(c.accountId, c.endDate);
		}
	}

	const priorityWeight = (a: (typeof accounts)[number]) => {
		if (a.healthStatus === 'red') return 0;
		if (a.status === 'blocked_by_client') return 1;
		if (a.healthStatus === 'yellow') return 2;
		if (a.status === 'onboarding') return 3;
		if (a.status === 'active') return 4;
		return 5;
	};

	const enriched = accounts
		.map((acc) => {
			const acctTasks = tasksByAccount.get(acc.id) ?? [];
			const approvedTasks = acctTasks.filter((t) => t.status === 'approved').length;
			const submittedTasks = acctTasks.filter((t) => t.status === 'submitted').length;
			const overdueTasks = acctTasks.filter(
				(t) =>
					t.status !== 'submitted' && t.status !== 'approved' && t.dueAt.getTime() < now.getTime()
			).length;
			const org = orgById.get(acc.organizationId);
			const dealRow = dealById.get(acc.dealId);
			const pkg = acc.packageId !== null ? pkgById.get(acc.packageId) : null;
			const am = acc.accountManagerId !== null ? amById.get(acc.accountManagerId) : null;
			const latestTp = latestTpByAccount.get(acc.id) ?? null;

			return {
				id: acc.id,
				organizationName: org?.name ?? 'Organisasi tidak dikenal',
				organizationSector: org?.sector ?? null,
				dealTitle: dealRow?.title ?? '-',
				packageName: pkg?.name ?? 'Tanpa paket',
				accountManagerName: am?.name ?? null,
				status: acc.status,
				healthStatus: acc.healthStatus,
				healthReason: acc.healthReason ?? 'Aktivitas dan onboarding berjalan normal.',
				slaTargetDays: acc.slaTargetDays,
				slaElapsedMs: computeEffectiveSlaMs(acc, now),
				slaPaused: Boolean(acc.slaPausedAt),
				onboardingCompletedAt: acc.onboardingCompletedAt,
				portalEnabled: acc.portalEnabled,
				tasksTotal: acctTasks.length,
				tasksApproved: approvedTasks,
				tasksSubmitted: submittedTasks,
				tasksOverdue: overdueTasks,
				activeBlockerCount: activeBlockersByAccount.get(acc.id) ?? 0,
				lastTouchpointAt: latestTp?.occurredAt ?? null,
				lastTouchpointSentiment: latestTp?.sentiment ?? null,
				nearestContractEnd: nextContractEndByAccount.get(acc.id) ?? null,
				_priority: priorityWeight(acc)
			};
		})
		.sort((a, b) => a._priority - b._priority || a.id - b.id)
		.map(({ _priority: _ignored, ...rest }) => rest);

	return {
		user: {
			id: currentUser.id,
			name: currentUser.name,
			role: currentUser.role
		},
		canEdit: canEditOnboarding(currentUser.role),
		automations,
		counts: {
			all: enriched.length,
			onboarding: enriched.filter((a) => a.status === 'onboarding').length,
			blocked_by_client: enriched.filter((a) => a.status === 'blocked_by_client').length,
			active: enriched.filter((a) => a.status === 'active').length,
			red: enriched.filter((a) => a.healthStatus === 'red').length
		},
		accounts: enriched
	};
};
