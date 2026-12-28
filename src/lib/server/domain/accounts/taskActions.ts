import type { RequestEvent } from '@sveltejs/kit';
import { and, eq, max } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { accountBlocker, onboardingTask } from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import {
	actionFail,
	isOneOf,
	parseDueDateWib,
	parseIntId,
	parseOptionalId,
	parseString
} from '#lib/server/forms.ts';
import { requirementTypeValues, taskOwnerTypeValues, taskStatusValues } from '#lib/shared/enums.ts';
import { withAccountAction } from './queries.ts';

export function createTaskAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const title = parseString(formData, 'title', { maxLen: 200 });
		const ownerType = parseString(formData, 'ownerType');
		const requirementType = parseString(formData, 'requirementType');
		const dueAt = parseDueDateWib(parseString(formData, 'dueAt'));

		if (!title) return actionFail(400, 'Judul tugas wajib diisi.');
		if (!isOneOf(ownerType, taskOwnerTypeValues)) {
			return actionFail(400, 'Pemilik tugas tidak valid.');
		}
		if (!isOneOf(requirementType, requirementTypeValues)) {
			return actionFail(400, 'Jenis bukti tugas tidak valid.');
		}
		if (!dueAt) return actionFail(400, 'Tanggal tenggat tugas wajib valid.');

		const [positionRow] = await db
			.select({ maxPosition: max(onboardingTask.position) })
			.from(onboardingTask)
			.where(eq(onboardingTask.accountId, account.id));

		await db.insert(onboardingTask).values({
			accountId: account.id,
			title,
			ownerType,
			requirementType,
			status: 'pending',
			dueAt,
			position: (positionRow?.maxPosition ?? 0) + 1
		});

		await evaluateAccountAutomations({ accountId: account.id });

		return {
			message: `Tugas "${title}" berhasil ditambahkan.`
		};
	});
}

export function updateTaskStatusAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const taskId = parseIntId(formData.get('taskId'));
		const nextStatus = parseString(formData, 'status');
		if (!taskId) return actionFail(400, 'ID tugas tidak valid.');
		if (!isOneOf(nextStatus, taskStatusValues)) {
			return actionFail(400, 'Status tugas tidak valid.');
		}

		const [existing] = await db
			.select()
			.from(onboardingTask)
			.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)))
			.limit(1);
		if (!existing) return actionFail(404, 'Tugas tidak ditemukan pada akun ini.');

		const completedAt =
			nextStatus === 'approved'
				? (existing.completedAt ?? new Date())
				: nextStatus === 'submitted'
					? existing.completedAt
					: null;

		await db
			.update(onboardingTask)
			.set({ status: nextStatus, completedAt })
			.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)));

		await evaluateAccountAutomations({ accountId: account.id });

		const actionLabel =
			nextStatus === 'approved'
				? 'disetujui'
				: nextStatus === 'in_progress'
					? existing.status === 'submitted'
						? 'dikembalikan untuk revisi'
						: 'ditandai berjalan'
					: nextStatus === 'pending'
						? 'dikembalikan ke menunggu'
						: 'ditandai diajukan';

		return {
			message: `Tugas "${existing.title}" ${actionLabel}.`
		};
	});
}

export function deleteTaskAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const taskId = parseIntId(formData.get('taskId'));
		if (!taskId) return actionFail(400, 'ID tugas tidak valid.');

		const deletedTitle = await db.transaction(async (tx) => {
			const [existing] = await tx
				.select({ id: onboardingTask.id, title: onboardingTask.title })
				.from(onboardingTask)
				.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)))
				.limit(1);
			if (!existing) return null;

			await tx
				.update(accountBlocker)
				.set({ isActive: false, resolvedAt: new Date() })
				.where(
					and(
						eq(accountBlocker.accountId, account.id),
						eq(accountBlocker.taskId, taskId),
						eq(accountBlocker.isActive, true)
					)
				);

			await tx
				.delete(onboardingTask)
				.where(and(eq(onboardingTask.id, taskId), eq(onboardingTask.accountId, account.id)));

			return existing.title;
		});

		if (!deletedTitle) {
			return actionFail(404, 'Tugas tidak ditemukan pada akun ini.');
		}

		await evaluateAccountAutomations({ accountId: account.id });

		return {
			message: `Tugas "${deletedTitle}" berhasil dihapus.`
		};
	});
}

export function addBlockerAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const reason = parseString(formData, 'reason', { maxLen: 1000 });
		if (!reason) return actionFail(400, 'Alasan hambatan (blocker) wajib diisi.');

		const parsedTaskId = parseOptionalId(formData.get('taskId'));
		if (parsedTaskId === 'invalid') {
			return actionFail(400, 'Tugas terkait tidak valid.');
		}

		let linkedTaskId: number | null = null;
		if (parsedTaskId !== null) {
			const [taskRow] = await db
				.select({ id: onboardingTask.id })
				.from(onboardingTask)
				.where(and(eq(onboardingTask.id, parsedTaskId), eq(onboardingTask.accountId, account.id)))
				.limit(1);
			if (!taskRow) return actionFail(400, 'Tugas terkait tidak ditemukan.');
			linkedTaskId = taskRow.id;
		}

		await db.insert(accountBlocker).values({
			accountId: account.id,
			taskId: linkedTaskId,
			reason,
			isActive: true,
			openedAt: new Date()
		});

		await evaluateAccountAutomations({ accountId: account.id });

		return {
			message: 'Hambatan manual berhasil ditambahkan.'
		};
	});
}

export function resolveBlockerAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const blockerId = parseIntId(formData.get('blockerId'));
		if (!blockerId) return actionFail(400, 'ID hambatan tidak valid.');

		const [existing] = await db
			.select()
			.from(accountBlocker)
			.where(and(eq(accountBlocker.id, blockerId), eq(accountBlocker.accountId, account.id)))
			.limit(1);
		if (!existing) return actionFail(404, 'Hambatan tidak ditemukan.');

		await db
			.update(accountBlocker)
			.set({ isActive: false, resolvedAt: new Date() })
			.where(and(eq(accountBlocker.id, blockerId), eq(accountBlocker.accountId, account.id)));

		await evaluateAccountAutomations({ accountId: account.id });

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
					warning:
						'Blocker otomatis dibuka ulang karena tugas klien terkait masih melewati tenggat waktu. Setujui atau ubah status tugas agar blocker tertutup permanen.',
					message: 'Override blocker dijalankan.'
				};
			}
		}

		return {
			message: 'Hambatan berhasil ditandai selesai.'
		};
	});
}
