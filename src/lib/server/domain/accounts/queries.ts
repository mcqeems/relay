import { error, type RequestEvent } from '@sveltejs/kit';
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	clientAccount,
	contact,
	contract,
	deal,
	dealStakeholder,
	handoffBrief,
	onboardingTask,
	organization,
	servicePackage,
	touchpointLog,
	user
} from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import { computeEffectiveSlaMs, getActiveSlaPolicy } from '#lib/server/domain/sla.ts';
import { parseIntId } from '#lib/server/forms.ts';
import { DAY_MS, daysUntilIsoDate } from '#lib/shared/format.ts';

export const ALLOWED_ACCOUNT_EDIT_ROLES = ['am', 'admin'] as const;

export type AccountRecord = typeof clientAccount.$inferSelect;

export async function requireAccount(rawId: string | undefined): Promise<AccountRecord> {
	const accountId = parseIntId(rawId);
	if (!accountId) {
		error(404, 'Akun klien tidak ditemukan.');
	}

	const [account] = await db
		.select()
		.from(clientAccount)
		.where(eq(clientAccount.id, accountId))
		.limit(1);

	if (!account) {
		error(404, 'Akun klien tidak ditemukan.');
	}

	return account;
}

export async function listAccountTasks(accountId: number) {
	return db
		.select()
		.from(onboardingTask)
		.where(eq(onboardingTask.accountId, accountId))
		.orderBy(asc(onboardingTask.position), asc(onboardingTask.id));
}

export async function withAccountAction<Result>(
	event: RequestEvent,
	handler: (context: {
		currentUser: ReturnType<typeof requireRole>;
		account: AccountRecord;
		formData: FormData;
	}) => Promise<Result>
): Promise<Result> {
	const currentUser = requireRole(event, ALLOWED_ACCOUNT_EDIT_ROLES);
	const account = await requireAccount(event.params.id);
	const formData = await event.request.formData();
	return handler({ currentUser, account, formData });
}

export async function loadAccountDetail(rawId: string | undefined, origin: string) {
	const initialAccount = await requireAccount(rawId);
	const now = new Date();

	await evaluateAccountAutomations({ now, accountId: initialAccount.id });

	const [account] = await db
		.select()
		.from(clientAccount)
		.where(eq(clientAccount.id, initialAccount.id))
		.limit(1);
	if (!account) {
		error(404, 'Akun klien tidak ditemukan.');
	}

	const [
		organizationRows,
		dealRows,
		briefRows,
		packageRows,
		managers,
		tasks,
		blockers,
		touchpoints,
		contracts,
		stakeholders,
		slaPolicy
	] = await Promise.all([
		db.select().from(organization).where(eq(organization.id, account.organizationId)).limit(1),
		db.select().from(deal).where(eq(deal.id, account.dealId)).limit(1),
		db.select().from(handoffBrief).where(eq(handoffBrief.dealId, account.dealId)).limit(1),
		account.packageId !== null
			? db.select().from(servicePackage).where(eq(servicePackage.id, account.packageId)).limit(1)
			: Promise.resolve([]),
		db
			.select({ id: user.id, name: user.name, email: user.email, role: user.role })
			.from(user)
			.where(inArray(user.role, ['am', 'admin']))
			.orderBy(asc(user.name)),
		listAccountTasks(account.id),
		db
			.select()
			.from(accountBlocker)
			.where(eq(accountBlocker.accountId, account.id))
			.orderBy(
				desc(accountBlocker.isActive),
				desc(accountBlocker.openedAt),
				desc(accountBlocker.id)
			),
		db
			.select()
			.from(touchpointLog)
			.where(eq(touchpointLog.accountId, account.id))
			.orderBy(desc(touchpointLog.occurredAt), desc(touchpointLog.id)),
		db
			.select()
			.from(contract)
			.where(eq(contract.accountId, account.id))
			.orderBy(desc(contract.endDate), desc(contract.id)),
		db
			.select({
				id: dealStakeholder.id,
				roleType: dealStakeholder.roleType,
				notes: dealStakeholder.notes,
				contactId: contact.id,
				contactName: contact.name,
				contactEmail: contact.email,
				contactPhone: contact.phone,
				contactTitle: contact.title,
				isDecisionMaker: contact.isDecisionMaker
			})
			.from(dealStakeholder)
			.innerJoin(contact, eq(dealStakeholder.contactId, contact.id))
			.where(eq(dealStakeholder.dealId, account.dealId))
			.orderBy(desc(contact.isDecisionMaker), asc(contact.name)),
		getActiveSlaPolicy()
	]);

	const organizationRow = organizationRows[0];
	const dealRow = dealRows[0];
	if (!organizationRow || !dealRow) {
		error(404, 'Data organisasi atau deal terkait tidak ditemukan.');
	}

	const briefRow = briefRows[0] ?? null;
	const referencedUserIds = [
		...new Set(
			[
				account.accountManagerId,
				briefRow?.submittedBy ?? null,
				briefRow?.reviewedBy ?? null,
				...touchpoints.map((item) => item.authorId)
			].filter((id): id is string => id !== null)
		)
	];
	const referencedUsers =
		referencedUserIds.length > 0
			? await db
					.select({ id: user.id, name: user.name, email: user.email })
					.from(user)
					.where(inArray(user.id, referencedUserIds))
			: [];
	const userById = new Map(referencedUsers.map((member) => [member.id, member]));
	const taskTitleById = new Map(tasks.map((task) => [task.id, task.title]));

	const packageRow = packageRows[0] ?? null;
	const foundManager =
		account.accountManagerId !== null
			? managers.find((manager) => manager.id === account.accountManagerId)
			: undefined;
	const accountManager =
		account.accountManagerId !== null
			? foundManager
				? {
						id: foundManager.id,
						name: foundManager.name,
						email: foundManager.email,
						role: foundManager.role === 'admin' ? ('admin' as const) : ('am' as const)
					}
				: {
						id: account.accountManagerId,
						name: userById.get(account.accountManagerId)?.name ?? 'AM',
						email: userById.get(account.accountManagerId)?.email ?? '',
						role: 'am' as const
					}
			: null;

	const nowMs = now.getTime();
	const clientOverdueCutoffMs = nowMs - slaPolicy.clientDueGraceDays * DAY_MS;

	return {
		account: {
			...account,
			slaElapsedMs: computeEffectiveSlaMs(account, now),
			slaPaused: Boolean(account.slaPausedAt),
			portalUrl: `${origin}/portal/${account.portalToken}`
		},
		organization: {
			id: organizationRow.id,
			name: organizationRow.name,
			sector: organizationRow.sector,
			website: organizationRow.website
		},
		deal: {
			id: dealRow.id,
			title: dealRow.title,
			valueIdr: dealRow.valueIdr,
			isExpansion: dealRow.isExpansion,
			closedWonAt: dealRow.closedWonAt
		},
		brief: briefRow
			? {
					id: briefRow.id,
					status: briefRow.status,
					promisedDeliverables: briefRow.promisedDeliverables,
					specialDiscounts: briefRow.specialDiscounts,
					deadlinesSummary: briefRow.deadlinesSummary,
					constraintsNotes: briefRow.constraintsNotes,
					submittedAt: briefRow.submittedAt,
					reviewedAt: briefRow.reviewedAt,
					submitterName: briefRow.submittedBy
						? (userById.get(briefRow.submittedBy)?.name ?? null)
						: null,
					reviewerName: briefRow.reviewedBy
						? (userById.get(briefRow.reviewedBy)?.name ?? null)
						: null
				}
			: null,
		servicePackage: packageRow
			? {
					id: packageRow.id,
					name: packageRow.name,
					description: packageRow.description,
					defaultSlaDays: packageRow.defaultSlaDays
				}
			: null,
		accountManager,
		managers: managers.map((manager) => ({
			id: manager.id,
			name: manager.name,
			email: manager.email,
			role: manager.role === 'admin' ? ('admin' as const) : ('am' as const)
		})),
		tasks: tasks.map((task) => {
			const isOpen = task.status !== 'submitted' && task.status !== 'approved';
			const cutoffMs = task.ownerType === 'client' ? clientOverdueCutoffMs : nowMs;
			return {
				id: task.id,
				accountId: task.accountId,
				title: task.title,
				ownerType: task.ownerType,
				requirementType: task.requirementType,
				status: task.status,
				dueAt: task.dueAt,
				submittedUrl: task.submittedUrl,
				submittedText: task.submittedText,
				completedAt: task.completedAt,
				position: task.position,
				isOverdue: isOpen && task.dueAt.getTime() < cutoffMs
			};
		}),
		blockers: blockers.map((blocker) => ({
			id: blocker.id,
			accountId: blocker.accountId,
			taskId: blocker.taskId,
			taskTitle: blocker.taskId !== null ? (taskTitleById.get(blocker.taskId) ?? null) : null,
			reason: blocker.reason,
			isActive: blocker.isActive,
			openedAt: blocker.openedAt,
			resolvedAt: blocker.resolvedAt
		})),
		touchpoints: touchpoints.map((item) => ({
			id: item.id,
			accountId: item.accountId,
			authorId: item.authorId,
			authorName: item.authorId ? (userById.get(item.authorId)?.name ?? 'Tim RELAY') : 'Sistem',
			channel: item.channel,
			sentiment: item.sentiment,
			summary: item.summary,
			occurredAt: item.occurredAt
		})),
		contracts: contracts.map((item) => ({
			id: item.id,
			accountId: item.accountId,
			renewalDealId: item.renewalDealId,
			title: item.title,
			valueIdr: item.valueIdr,
			startDate: item.startDate,
			endDate: item.endDate,
			status: item.status,
			daysUntilExpiry: daysUntilIsoDate(item.endDate, now)
		})),
		stakeholders,
		slaPolicy
	};
}
