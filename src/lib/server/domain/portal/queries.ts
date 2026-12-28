import { error } from '@sveltejs/kit';
import { and, asc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	clientAccount,
	onboardingTask,
	organization,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { listAccountTasks } from '#lib/server/domain/accounts/queries.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import { getActiveSlaPolicy } from '#lib/server/domain/sla.ts';
import { DAY_MS } from '#lib/shared/format.ts';

type PortalAccountStatus = 'onboarding' | 'blocked_by_client' | 'active';

export const INVALID_PORTAL_TOKEN_MESSAGE = 'Tautan portal tidak valid atau sudah dinonaktifkan.';

export async function findEnabledPortalAccount(token: string) {
	if (!token || token.length > 64) {
		return null;
	}

	const [row] = await db
		.select({
			id: clientAccount.id,
			status: clientAccount.status,
			slaTargetDays: clientAccount.slaTargetDays,
			portalEnabled: clientAccount.portalEnabled,
			organizationName: organization.name,
			packageName: servicePackage.name,
			accountManagerName: user.name
		})
		.from(clientAccount)
		.innerJoin(organization, eq(clientAccount.organizationId, organization.id))
		.leftJoin(servicePackage, eq(clientAccount.packageId, servicePackage.id))
		.leftJoin(user, eq(clientAccount.accountManagerId, user.id))
		.where(eq(clientAccount.portalToken, token))
		.limit(1);

	if (!row || !row.portalEnabled || row.status === 'churned') {
		return null;
	}

	return {
		...row,
		status: row.status as PortalAccountStatus
	};
}

export async function loadPortalAccountData(token: string) {
	const initialAccount = await findEnabledPortalAccount(token);
	if (!initialAccount) {
		error(404, INVALID_PORTAL_TOKEN_MESSAGE);
	}

	const now = new Date();
	await evaluateAccountAutomations({ now, accountId: initialAccount.id });

	const account = await findEnabledPortalAccount(token);
	if (!account) {
		error(404, INVALID_PORTAL_TOKEN_MESSAGE);
	}

	const [taskRows, activeBlockerRows, slaPolicy] = await Promise.all([
		listAccountTasks(account.id),
		db
			.select({
				taskId: onboardingTask.id,
				title: onboardingTask.title
			})
			.from(accountBlocker)
			.innerJoin(
				onboardingTask,
				and(
					eq(accountBlocker.taskId, onboardingTask.id),
					eq(onboardingTask.accountId, account.id),
					eq(onboardingTask.ownerType, 'client')
				)
			)
			.where(and(eq(accountBlocker.accountId, account.id), eq(accountBlocker.isActive, true)))
			.orderBy(asc(onboardingTask.position), asc(onboardingTask.id)),
		getActiveSlaPolicy()
	]);

	const overdueCutoffMs = now.getTime() - slaPolicy.clientDueGraceDays * DAY_MS;
	const activeBlockerTaskIds = new Set(activeBlockerRows.map((row) => row.taskId));
	const uniqueBlockers: Array<{ taskId: number; title: string }> = [];
	const seenTaskIds = new Set<number>();
	for (const row of activeBlockerRows) {
		if (!seenTaskIds.has(row.taskId)) {
			seenTaskIds.add(row.taskId);
			uniqueBlockers.push(row);
		}
	}

	const tasks = taskRows.map((task) => {
		const isClientTask = task.ownerType === 'client';
		const isOpenClientTask =
			isClientTask && task.status !== 'submitted' && task.status !== 'approved';
		return {
			id: task.id,
			title: task.title,
			ownerType: task.ownerType,
			requirementType: task.requirementType,
			status: task.status,
			dueAt: task.dueAt.toISOString(),
			submittedUrl: isClientTask ? task.submittedUrl : null,
			submittedText: isClientTask ? task.submittedText : null,
			position: task.position,
			isOverdue:
				isOpenClientTask &&
				(activeBlockerTaskIds.has(task.id) || task.dueAt.getTime() < overdueCutoffMs)
		};
	});

	const completedCount = tasks.filter((task) => task.status === 'approved').length;
	const submittedCount = tasks.filter((task) => task.status === 'submitted').length;

	return {
		account: {
			organizationName: account.organizationName,
			packageName: account.packageName,
			accountManagerName: account.accountManagerName,
			status: account.status,
			slaTargetDays: account.slaTargetDays
		},
		tasks,
		activeBlockers: uniqueBlockers,
		progress: {
			total: tasks.length,
			completed: completedCount,
			submitted: submittedCount
		}
	};
}
