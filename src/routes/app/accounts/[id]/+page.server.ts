import { error, fail } from '@sveltejs/kit';
import { and, asc, desc, eq, inArray, max } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	accountStatusValues,
	clientAccount,
	contact,
	contract,
	contractStatusValues,
	deal,
	dealStakeholder,
	handoffBrief,
	onboardingTask,
	organization,
	requirementTypeValues,
	servicePackage,
	taskOwnerTypeValues,
	taskStatusValues,
	touchpointChannelValues,
	touchpointLog,
	touchpointSentimentValues,
	user
} from '#lib/server/db/schema.ts';
import {
	canEditOnboarding,
	generatePortalToken,
	getActiveSlaPolicy,
	parseBigIntIdr,
	parseIntId,
	parseString,
	requireRole,
	requireUser
} from '#lib/server/authz.ts';
import {
	computeEffectiveSlaMs,
	createExpansionDeal,
	evaluateAccountAutomations
} from '#lib/server/domain/rules.ts';

const DAY_MS = 86_400_000;

function isOneOf<T extends string>(allowed: readonly T[], value: string): value is T {
	return (allowed as readonly string[]).includes(value);
}

function parseDueDate(raw: string): Date | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;
	if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
		const candidate = new Date(`${trimmed}T23:59:00+07:00`);
		if (Number.isNaN(candidate.getTime())) return null;
		return candidate;
	}
	const parsed = new Date(trimmed);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseOccurredAt(raw: string): Date | null {
	const trimmed = raw.trim();
	if (!trimmed) return new Date();
	// Treat datetime-local without timezone as WIB (+07:00) for consistent local semantics.
	if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
		const withSec = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
		const parsed = new Date(`${withSec}+07:00`);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	const parsed = new Date(trimmed);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function parseIsoDateOnly(raw: string): string | null {
	const trimmed = raw.trim();
	if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
	const parsed = new Date(`${trimmed}T00:00:00.000Z`);
	if (Number.isNaN(parsed.getTime())) return null;
	return parsed.toISOString().slice(0, 10) === trimmed ? trimmed : null;
}

function daysUntilDateString(dateStr: string, now: Date): number {
	const todayUtc = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`);
	const targetUtc = Date.parse(`${dateStr}T00:00:00.000Z`);
	return Math.round((targetUtc - todayUtc) / DAY_MS);
}

async function getAccountOr404(rawId: string) {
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

export const load: PageServerLoad = async (event) => {
	const currentUser = requireUser(event);
	const initialAccount = await getAccountOr404(event.params.id);
	const now = new Date();

	await evaluateAccountAutomations(now);

	const [account] = await db
		.select()
		.from(clientAccount)
		.where(eq(clientAccount.id, initialAccount.id))
		.limit(1);
	if (!account) {
		error(404, 'Akun klien tidak ditemukan.');
	}

	const [
		orgRows,
		dealRows,
		briefRows,
		pkgRows,
		allPackages,
		managers,
		tasks,
		blockers,
		touchpoints,
		contracts,
		stakeholderRows,
		slaPolicy
	] = await Promise.all([
		db.select().from(organization).where(eq(organization.id, account.organizationId)).limit(1),
		db.select().from(deal).where(eq(deal.id, account.dealId)).limit(1),
		db.select().from(handoffBrief).where(eq(handoffBrief.dealId, account.dealId)).limit(1),
		account.packageId !== null
			? db.select().from(servicePackage).where(eq(servicePackage.id, account.packageId)).limit(1)
			: Promise.resolve([]),
		db.select().from(servicePackage).orderBy(asc(servicePackage.name)),
		db
			.select({ id: user.id, name: user.name, email: user.email, role: user.role })
			.from(user)
			.where(inArray(user.role, ['am', 'admin']))
			.orderBy(asc(user.name)),
		db
			.select()
			.from(onboardingTask)
			.where(eq(onboardingTask.accountId, account.id))
			.orderBy(asc(onboardingTask.position), asc(onboardingTask.id)),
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

	const orgRow = orgRows[0];
	const dealRow = dealRows[0];
	if (!orgRow || !dealRow) {
		error(404, 'Data organisasi atau deal terkait tidak ditemukan.');
	}

	const briefRow = briefRows[0] ?? null;
	const referencedUserIds = [
		...new Set(
			[
				account.accountManagerId,
				briefRow?.submittedBy ?? null,
				briefRow?.reviewedBy ?? null,
				...touchpoints.map((tp) => tp.authorId)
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
	const userNameById = new Map(referencedUsers.map((u) => [u.id, u.name]));
	const taskTitleById = new Map(tasks.map((t) => [t.id, t.title]));

	const pkg = pkgRows[0] ?? null;
	const foundManager =
		account.accountManagerId !== null
			? managers.find((m) => m.id === account.accountManagerId)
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
						name: userNameById.get(account.accountManagerId) ?? 'AM',
						email: referencedUsers.find((u) => u.id === account.accountManagerId)?.email ?? '',
						role: 'am' as const
					}
			: null;

	return {
		user: {
			id: currentUser.id,
			name: currentUser.name,
			role: currentUser.role
		},
		canEdit: canEditOnboarding(currentUser.role),
		account: {
			...account,
			slaElapsedMs: computeEffectiveSlaMs(account, now),
			slaPaused: Boolean(account.slaPausedAt),
			portalUrl: `${event.url.origin}/portal/${account.portalToken}`
		},
		organization: {
			id: orgRow.id,
			name: orgRow.name,
			sector: orgRow.sector,
			website: orgRow.website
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
						? (userNameById.get(briefRow.submittedBy) ?? null)
						: null,
					reviewerName: briefRow.reviewedBy ? (userNameById.get(briefRow.reviewedBy) ?? null) : null
				}
			: null,
		pkg: pkg
			? {
					id: pkg.id,
					name: pkg.name,
					description: pkg.description,
					defaultSlaDays: pkg.defaultSlaDays
				}
			: null,
		accountManager,
		packages: allPackages.map((p) => ({ id: p.id, name: p.name })),
		managers: managers.map((m) => ({
			id: m.id,
			name: m.name,
			email: m.email,
			role: m.role === 'admin' ? ('admin' as const) : ('am' as const)
		})),
		tasks: tasks.map((t) => ({
			id: t.id,
			accountId: t.accountId,
			title: t.title,
			ownerType: t.ownerType,
			requirementType: t.requirementType,
			status: t.status,
			dueAt: t.dueAt,
			submittedUrl: t.submittedUrl,
			submittedText: t.submittedText,
			completedAt: t.completedAt,
			position: t.position
		})),
		blockers: blockers.map((b) => ({
			id: b.id,
			accountId: b.accountId,
			taskId: b.taskId,
			taskTitle: b.taskId !== null ? (taskTitleById.get(b.taskId) ?? null) : null,
			reason: b.reason,
			isActive: b.isActive,
			openedAt: b.openedAt,
			resolvedAt: b.resolvedAt
		})),
		touchpoints: touchpoints.map((tp) => ({
			id: tp.id,
			accountId: tp.accountId,
			authorId: tp.authorId,
			authorName: tp.authorId ? (userNameById.get(tp.authorId) ?? 'Tim RELAY') : 'Sistem',
			channel: tp.channel,
			sentiment: tp.sentiment,
			summary: tp.summary,
			occurredAt: tp.occurredAt
		})),
		contracts: contracts.map((c) => ({
			id: c.id,
			accountId: c.accountId,
			renewalDealId: c.renewalDealId,
			title: c.title,
			valueIdr: c.valueIdr,
			startDate: c.startDate,
			endDate: c.endDate,
			status: c.status,
			daysUntilExpiry: daysUntilDateString(c.endDate, now)
		})),
		stakeholders: stakeholderRows,
		slaPolicy
	};
};

export const actions: Actions = {
	togglePortal: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();
		const enabledRaw = parseString(fd, 'enabled');
		const nextEnabled =
			enabledRaw === 'true' ? true : enabledRaw === 'false' ? false : !account.portalEnabled;

		await db
			.update(clientAccount)
			.set({ portalEnabled: nextEnabled })
			.where(eq(clientAccount.id, account.id));

		return {
			ok: true,
			scope: 'overview',
			message: nextEnabled
				? 'Portal klien diaktifkan. Klien dapat mengakses tautan magic link.'
				: 'Portal klien dinonaktifkan sementara.'
		};
	},

	rotatePortalToken: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const nextToken = generatePortalToken();

		await db
			.update(clientAccount)
			.set({ portalToken: nextToken })
			.where(eq(clientAccount.id, account.id));

		return {
			ok: true,
			scope: 'overview',
			message: 'Token magic link berhasil diputar. Tautan lama tidak lagi berlaku.'
		};
	},

	updateAccount: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const statusRaw = parseString(fd, 'status');
		if (!isOneOf(accountStatusValues, statusRaw)) {
			return fail(400, { scope: 'overview', message: 'Status akun tidak valid.' });
		}

		const managerRaw = parseString(fd, 'accountManagerId');
		let nextManagerId: string | null = null;
		if (managerRaw && managerRaw !== '__none__') {
			const [manager] = await db
				.select({ id: user.id })
				.from(user)
				.where(and(eq(user.id, managerRaw), inArray(user.role, ['am', 'admin'])))
				.limit(1);
			if (!manager) {
				return fail(400, {
					scope: 'overview',
					message: 'Account Manager yang dipilih tidak valid.'
				});
			}
			nextManagerId = manager.id;
		}

		const nextCompletedAt =
			statusRaw === 'active'
				? (account.onboardingCompletedAt ?? new Date())
				: statusRaw === 'onboarding' || statusRaw === 'blocked_by_client'
					? null
					: account.onboardingCompletedAt;

		await db
			.update(clientAccount)
			.set({
				status: statusRaw,
				accountManagerId: nextManagerId,
				onboardingCompletedAt: nextCompletedAt
			})
			.where(eq(clientAccount.id, account.id));

		if (statusRaw !== 'churned') {
			await evaluateAccountAutomations();
		}

		const [refreshed] = await db
			.select({ status: clientAccount.status })
			.from(clientAccount)
			.where(eq(clientAccount.id, account.id))
			.limit(1);

		if (refreshed && refreshed.status !== statusRaw) {
			return {
				ok: true,
				scope: 'overview',
				warning:
					'Account Manager diperbarui, namun status tetap disesuaikan otomatis menjadi "Terhambat Klien" karena masih ada tugas klien melewati tenggat.',
				message: 'Data akun diperbarui.'
			};
		}

		return {
			ok: true,
			scope: 'overview',
			message: 'Status dan Account Manager berhasil diperbarui.'
		};
	},

	createTask: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const title = parseString(fd, 'title', { maxLen: 200 });
		const ownerTypeRaw = parseString(fd, 'ownerType');
		const requirementTypeRaw = parseString(fd, 'requirementType');
		const dueAt = parseDueDate(parseString(fd, 'dueAt'));

		if (!title) {
			return fail(400, { scope: 'tasks', message: 'Judul tugas wajib diisi.' });
		}
		if (!isOneOf(taskOwnerTypeValues, ownerTypeRaw)) {
			return fail(400, { scope: 'tasks', message: 'Pemilik tugas tidak valid.' });
		}
		if (!isOneOf(requirementTypeValues, requirementTypeRaw)) {
			return fail(400, { scope: 'tasks', message: 'Jenis bukti tugas tidak valid.' });
		}
		if (!dueAt) {
			return fail(400, { scope: 'tasks', message: 'Tanggal tenggat tugas wajib valid.' });
		}

		const [posRow] = await db
			.select({ maxPos: max(onboardingTask.position) })
			.from(onboardingTask)
			.where(eq(onboardingTask.accountId, account.id));
		const nextPos = (posRow?.maxPos ?? 0) + 1;

		await db.insert(onboardingTask).values({
			accountId: account.id,
			title,
			ownerType: ownerTypeRaw,
			requirementType: requirementTypeRaw,
			status: 'pending',
			dueAt,
			position: nextPos
		});

		await evaluateAccountAutomations();

		return {
			ok: true,
			scope: 'tasks',
			message: `Tugas "${title}" berhasil ditambahkan.`
		};
	},

	updateTaskStatus: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const taskId = parseIntId(fd.get('taskId'));
		const statusRaw = parseString(fd, 'status');
		if (!taskId) {
			return fail(400, { scope: 'tasks', message: 'ID tugas tidak valid.' });
		}
		if (!isOneOf(taskStatusValues, statusRaw)) {
			return fail(400, { scope: 'tasks', message: 'Status tugas tidak valid.' });
		}

		const [existing] = await db
			.select()
			.from(onboardingTask)
			.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)))
			.limit(1);
		if (!existing) {
			return fail(404, { scope: 'tasks', message: 'Tugas tidak ditemukan pada akun ini.' });
		}

		const completedAt =
			statusRaw === 'approved'
				? (existing.completedAt ?? new Date())
				: statusRaw === 'submitted'
					? existing.completedAt
					: null;

		await db
			.update(onboardingTask)
			.set({ status: statusRaw, completedAt })
			.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)));

		await evaluateAccountAutomations();

		const actionLabel =
			statusRaw === 'approved'
				? 'disetujui'
				: statusRaw === 'in_progress'
					? existing.status === 'submitted'
						? 'dikembalikan untuk revisi'
						: 'ditandai berjalan'
					: statusRaw === 'pending'
						? 'dikembalikan ke menunggu'
						: 'ditandai diajukan';

		return {
			ok: true,
			scope: 'tasks',
			message: `Tugas "${existing.title}" ${actionLabel}.`
		};
	},

	deleteTask: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const taskId = parseIntId(fd.get('taskId'));
		if (!taskId) {
			return fail(400, { scope: 'tasks', message: 'ID tugas tidak valid.' });
		}

		const [existing] = await db
			.select({ id: onboardingTask.id, title: onboardingTask.title })
			.from(onboardingTask)
			.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)))
			.limit(1);
		if (!existing) {
			return fail(404, { scope: 'tasks', message: 'Tugas tidak ditemukan pada akun ini.' });
		}

		// Resolve linked active blockers before deleting so they do not become orphaned manual blockers.
		await db
			.update(accountBlocker)
			.set({ isActive: false, resolvedAt: new Date() })
			.where(
				and(
					eq(accountBlocker.accountId, account.id),
					eq(accountBlocker.taskId, taskId),
					eq(accountBlocker.isActive, true)
				)
			);

		await db
			.delete(onboardingTask)
			.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)));

		await evaluateAccountAutomations();

		return {
			ok: true,
			scope: 'tasks',
			message: `Tugas "${existing.title}" berhasil dihapus.`
		};
	},

	addBlocker: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const reason = parseString(fd, 'reason', { maxLen: 1000 });
		if (!reason) {
			return fail(400, { scope: 'tasks', message: 'Alasan hambatan (blocker) wajib diisi.' });
		}

		const taskIdRaw = parseString(fd, 'taskId');
		let linkedTaskId: number | null = null;
		if (taskIdRaw && taskIdRaw !== '__none__') {
			const parsedTaskId = parseIntId(taskIdRaw);
			if (!parsedTaskId) {
				return fail(400, { scope: 'tasks', message: 'Tugas terkait tidak valid.' });
			}
			const [taskRow] = await db
				.select({ id: onboardingTask.id })
				.from(onboardingTask)
				.where(and(eq(onboardingTask.id, parsedTaskId), eq(onboardingTask.accountId, account.id)))
				.limit(1);
			if (!taskRow) {
				return fail(400, { scope: 'tasks', message: 'Tugas terkait tidak ditemukan.' });
			}
			linkedTaskId = taskRow.id;
		}

		await db.insert(accountBlocker).values({
			accountId: account.id,
			taskId: linkedTaskId,
			reason,
			isActive: true,
			openedAt: new Date()
		});

		await evaluateAccountAutomations();

		return {
			ok: true,
			scope: 'tasks',
			message: 'Hambatan manual berhasil ditambahkan.'
		};
	},

	resolveBlocker: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const blockerId = parseIntId(fd.get('blockerId'));
		if (!blockerId) {
			return fail(400, { scope: 'tasks', message: 'ID hambatan tidak valid.' });
		}

		const [existing] = await db
			.select()
			.from(accountBlocker)
			.where(and(eq(accountBlocker.id, blockerId), eq(accountBlocker.accountId, account.id)))
			.limit(1);
		if (!existing) {
			return fail(404, { scope: 'tasks', message: 'Hambatan tidak ditemukan.' });
		}

		await db
			.update(accountBlocker)
			.set({ isActive: false, resolvedAt: new Date() })
			.where(and(eq(accountBlocker.id, blockerId), eq(accountBlocker.accountId, account.id)));

		await evaluateAccountAutomations();

		if (existing.taskId !== null) {
			const [reopened] = await db
				.select({ id: accountBlocker.id })
				.from(accountBlocker)
				.where(
					and(
						eq(accountBlocker.accountId, account.id),
						eq(accountBlocker.taskId, existing.taskId),
						eq(accountBlocker.isActive, true)
					)
				)
				.limit(1);
			if (reopened) {
				return {
					ok: true,
					scope: 'tasks',
					warning:
						'Blocker otomatis dibuka ulang karena tugas klien terkait masih melewati tenggat waktu. Setujui atau ubah status tugas agar blocker tertutup permanen.',
					message: 'Override blocker dijalankan.'
				};
			}
		}

		return {
			ok: true,
			scope: 'tasks',
			message: 'Hambatan berhasil ditandai selesai.'
		};
	},

	addTouchpoint: async (event) => {
		const currentUser = requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const channelRaw = parseString(fd, 'channel');
		const sentimentRaw = parseString(fd, 'sentiment');
		const summary = parseString(fd, 'summary', { maxLen: 2000 });
		const occurredAt = parseOccurredAt(parseString(fd, 'occurredAt'));

		if (!isOneOf(touchpointChannelValues, channelRaw)) {
			return fail(400, { scope: 'health', message: 'Saluran interaksi tidak valid.' });
		}
		if (!isOneOf(touchpointSentimentValues, sentimentRaw)) {
			return fail(400, { scope: 'health', message: 'Sentimen interaksi tidak valid.' });
		}
		if (!summary) {
			return fail(400, { scope: 'health', message: 'Ringkasan interaksi wajib diisi.' });
		}
		if (!occurredAt) {
			return fail(400, { scope: 'health', message: 'Waktu interaksi tidak valid.' });
		}

		await db.insert(touchpointLog).values({
			accountId: account.id,
			authorId: currentUser.id,
			channel: channelRaw,
			sentiment: sentimentRaw,
			summary,
			occurredAt
		});

		await evaluateAccountAutomations();

		return {
			ok: true,
			scope: 'health',
			message: 'Touchpoint berhasil dicatat dan skor kesehatan akun diperbarui.'
		};
	},

	deleteTouchpoint: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const touchpointId = parseIntId(fd.get('touchpointId'));
		if (!touchpointId) {
			return fail(400, { scope: 'health', message: 'ID touchpoint tidak valid.' });
		}

		await db
			.delete(touchpointLog)
			.where(and(eq(touchpointLog.id, touchpointId), eq(touchpointLog.accountId, account.id)));

		await evaluateAccountAutomations();

		return {
			ok: true,
			scope: 'health',
			message: 'Catatan touchpoint berhasil dihapus.'
		};
	},

	createContract: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const title = parseString(fd, 'title', { maxLen: 200 });
		const valueIdr = parseBigIntIdr(fd.get('valueIdr'));
		const startDate = parseIsoDateOnly(parseString(fd, 'startDate'));
		const endDate = parseIsoDateOnly(parseString(fd, 'endDate'));
		const statusRaw = parseString(fd, 'status') || 'active';

		if (!title) {
			return fail(400, { scope: 'contracts', message: 'Judul kontrak wajib diisi.' });
		}
		if (valueIdr === null) {
			return fail(400, {
				scope: 'contracts',
				message: 'Nilai kontrak harus berupa angka bulat Rupiah yang valid.'
			});
		}
		if (!startDate || !endDate) {
			return fail(400, {
				scope: 'contracts',
				message: 'Tanggal mulai dan berakhir kontrak wajib valid.'
			});
		}
		if (endDate < startDate) {
			return fail(400, {
				scope: 'contracts',
				message: 'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.'
			});
		}
		if (!isOneOf(contractStatusValues, statusRaw)) {
			return fail(400, { scope: 'contracts', message: 'Status kontrak tidak valid.' });
		}

		await db.insert(contract).values({
			accountId: account.id,
			title,
			valueIdr,
			startDate,
			endDate,
			status: statusRaw
		});

		const autoResult = await evaluateAccountAutomations();

		return {
			ok: true,
			scope: 'contracts',
			message:
				autoResult.renewalsCreated > 0
					? `Kontrak "${title}" ditambahkan dan deal perpanjangan H-60 otomatis dibuat di pipeline.`
					: `Kontrak "${title}" berhasil ditambahkan.`
		};
	},

	updateContractStatus: async (event) => {
		requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const contractId = parseIntId(fd.get('contractId'));
		const statusRaw = parseString(fd, 'status');
		if (!contractId) {
			return fail(400, { scope: 'contracts', message: 'ID kontrak tidak valid.' });
		}
		if (!isOneOf(contractStatusValues, statusRaw)) {
			return fail(400, { scope: 'contracts', message: 'Status kontrak tidak valid.' });
		}

		const [existing] = await db
			.select({ id: contract.id, title: contract.title })
			.from(contract)
			.where(and(eq(contract.id, contractId), eq(contract.accountId, account.id)))
			.limit(1);
		if (!existing) {
			return fail(404, { scope: 'contracts', message: 'Kontrak tidak ditemukan.' });
		}

		await db
			.update(contract)
			.set({ status: statusRaw })
			.where(and(eq(contract.id, contractId), eq(contract.accountId, account.id)));

		await evaluateAccountAutomations();

		return {
			ok: true,
			scope: 'contracts',
			message: `Status kontrak "${existing.title}" diperbarui.`
		};
	},

	createExpansion: async (event) => {
		const currentUser = requireRole(event, ['am', 'admin']);
		const account = await getAccountOr404(event.params.id);
		const fd = await event.request.formData();

		const title = parseString(fd, 'title', { maxLen: 200 });
		const valueRaw = parseString(fd, 'valueIdr');
		let valueIdr: number | undefined;
		if (valueRaw) {
			const parsed = parseBigIntIdr(valueRaw);
			if (parsed === null) {
				return fail(400, {
					scope: 'contracts',
					message: 'Nilai estimasi ekspansi harus berupa angka bulat Rupiah.'
				});
			}
			valueIdr = parsed;
		}

		const { dealId } = await createExpansionDeal({
			accountId: account.id,
			ownerId: currentUser.id,
			title: title || undefined,
			valueIdr
		});

		return {
			ok: true,
			scope: 'contracts',
			expansionDealId: dealId,
			message: 'Deal ekspansi berhasil dibuat di pipeline.'
		};
	}
};
