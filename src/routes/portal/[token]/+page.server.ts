import { error, fail } from '@sveltejs/kit';
import { and, asc, eq, ne } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	accountBlocker,
	clientAccount,
	onboardingTask,
	organization,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { parseIntId, parseSafeUrl } from '#lib/server/authz.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/rules.ts';
import type { Actions, PageServerLoad } from './$types';

const INVALID_TOKEN_MESSAGE = 'Tautan portal tidak valid atau sudah dinonaktifkan.';
const MAX_URL_LENGTH = 2048;
const MAX_TEXT_LENGTH = 4000;

type PublicAccountStatus = 'onboarding' | 'blocked_by_client' | 'active';

async function findEnabledPortalAccount(token: string) {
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
		status: row.status as PublicAccountStatus
	};
}

function readRawTrimmed(fd: FormData, key: string): string {
	const value = fd.get(key);
	return typeof value === 'string' ? value.trim() : '';
}

export const load: PageServerLoad = async (event) => {
	event.setHeaders({
		'cache-control': 'private, no-store',
		'referrer-policy': 'no-referrer',
		'x-robots-tag': 'noindex, nofollow'
	});

	const initialAccount = await findEnabledPortalAccount(event.params.token);
	if (!initialAccount) {
		error(404, INVALID_TOKEN_MESSAGE);
	}

	// Ensure overdue client tasks and blocker state are up to date before rendering.
	await evaluateAccountAutomations();

	const account = await findEnabledPortalAccount(event.params.token);
	if (!account) {
		error(404, INVALID_TOKEN_MESSAGE);
	}

	const [taskRows, activeBlockerRows] = await Promise.all([
		db
			.select({
				id: onboardingTask.id,
				title: onboardingTask.title,
				ownerType: onboardingTask.ownerType,
				requirementType: onboardingTask.requirementType,
				status: onboardingTask.status,
				dueAt: onboardingTask.dueAt,
				submittedUrl: onboardingTask.submittedUrl,
				submittedText: onboardingTask.submittedText,
				position: onboardingTask.position
			})
			.from(onboardingTask)
			.where(eq(onboardingTask.accountId, account.id))
			.orderBy(asc(onboardingTask.position), asc(onboardingTask.id)),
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
			.orderBy(asc(onboardingTask.position), asc(onboardingTask.id))
	]);

	const nowMs = Date.now();
	const activeBlockerTaskIds = new Set(activeBlockerRows.map((row) => row.taskId));
	const blockerTitles: string[] = [];
	const seenTitles = new Set<string>();
	for (const row of activeBlockerRows) {
		if (!seenTitles.has(row.title)) {
			seenTitles.add(row.title);
			blockerTitles.push(row.title);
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
				isOpenClientTask && (activeBlockerTaskIds.has(task.id) || task.dueAt.getTime() < nowMs)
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
		activeBlockers: {
			count: blockerTitles.length,
			titles: blockerTitles
		},
		progress: {
			total: tasks.length,
			completed: completedCount,
			submitted: submittedCount
		}
	};
};

export const actions: Actions = {
	submitRequirement: async (event) => {
		const account = await findEnabledPortalAccount(event.params.token);
		if (!account) {
			error(404, INVALID_TOKEN_MESSAGE);
		}

		const fd = await event.request.formData();
		const taskId = parseIntId(fd.get('taskId'));
		if (!taskId) {
			return fail(400, {
				success: false,
				taskId: null as number | null,
				message: 'Tugas tidak valid.'
			});
		}

		const [task] = await db
			.select({
				id: onboardingTask.id,
				requirementType: onboardingTask.requirementType,
				status: onboardingTask.status
			})
			.from(onboardingTask)
			.where(
				and(
					eq(onboardingTask.id, taskId),
					eq(onboardingTask.accountId, account.id),
					eq(onboardingTask.ownerType, 'client')
				)
			)
			.limit(1);

		if (!task) {
			return fail(404, {
				success: false,
				taskId,
				message: 'Tugas tidak ditemukan atau bukan bagian dari tugas klien.'
			});
		}

		if (task.status === 'approved') {
			return fail(400, {
				success: false,
				taskId,
				message: 'Tahap ini sudah disetujui dan tidak dapat diubah lagi.'
			});
		}

		const now = new Date();
		let updateValues: {
			submittedUrl?: string | null;
			submittedText?: string | null;
			status: 'submitted' | 'approved';
			completedAt?: Date | null;
		};
		let successMessage: string;

		if (task.requirementType === 'link') {
			const rawUrl = readRawTrimmed(fd, 'submittedUrl');
			const rawNote = readRawTrimmed(fd, 'submittedText');

			if (rawUrl.length > MAX_URL_LENGTH) {
				return fail(400, {
					success: false,
					taskId,
					submittedUrl: rawUrl.slice(0, MAX_URL_LENGTH),
					submittedText: rawNote.slice(0, MAX_TEXT_LENGTH),
					message: 'Tautan terlalu panjang (maksimal 2.048 karakter).'
				});
			}

			const safeUrl = parseSafeUrl(rawUrl);
			if (!safeUrl) {
				return fail(400, {
					success: false,
					taskId,
					submittedUrl: rawUrl,
					submittedText: rawNote.slice(0, MAX_TEXT_LENGTH),
					message: 'Masukkan tautan valid yang diawali https:// atau http://.'
				});
			}

			if (rawNote.length > MAX_TEXT_LENGTH) {
				return fail(400, {
					success: false,
					taskId,
					submittedUrl: rawUrl,
					submittedText: rawNote.slice(0, MAX_TEXT_LENGTH),
					message: 'Catatan tambahan terlalu panjang (maksimal 4.000 karakter).'
				});
			}

			updateValues = {
				submittedUrl: safeUrl,
				submittedText: rawNote || null,
				status: 'submitted'
			};
			successMessage = 'Tautan berhasil dikirim dan menunggu verifikasi tim RELAY.';
		} else if (task.requirementType === 'form') {
			const rawText = readRawTrimmed(fd, 'submittedText');
			if (!rawText) {
				return fail(400, {
					success: false,
					taskId,
					submittedText: '',
					message: 'Mohon lengkapi informasi yang diminta sebelum mengirim.'
				});
			}

			if (rawText.length > MAX_TEXT_LENGTH) {
				return fail(400, {
					success: false,
					taskId,
					submittedText: rawText.slice(0, MAX_TEXT_LENGTH),
					message: 'Jawaban terlalu panjang (maksimal 4.000 karakter).'
				});
			}

			updateValues = {
				submittedText: rawText,
				status: 'submitted'
			};
			successMessage = 'Formulir berhasil dikirim dan menunggu verifikasi tim RELAY.';
		} else if (task.requirementType === 'approval') {
			const rawNote = readRawTrimmed(fd, 'submittedText');
			if (rawNote.length > MAX_TEXT_LENGTH) {
				return fail(400, {
					success: false,
					taskId,
					submittedText: rawNote.slice(0, MAX_TEXT_LENGTH),
					message: 'Catatan persetujuan terlalu panjang (maksimal 4.000 karakter).'
				});
			}

			updateValues = {
				submittedText: rawNote || null,
				status: 'approved',
				completedAt: now
			};
			successMessage = 'Tahap berhasil disetujui. Terima kasih atas konfirmasi Anda.';
		} else {
			const rawNote = readRawTrimmed(fd, 'submittedText');
			if (rawNote.length > MAX_TEXT_LENGTH) {
				return fail(400, {
					success: false,
					taskId,
					submittedText: rawNote.slice(0, MAX_TEXT_LENGTH),
					message: 'Catatan terlalu panjang (maksimal 4.000 karakter).'
				});
			}

			updateValues = {
				submittedText: rawNote || null,
				status: 'submitted'
			};
			successMessage = 'Konfirmasi berhasil dikirim ke tim RELAY.';
		}

		const [result] = await db
			.update(onboardingTask)
			.set(updateValues)
			.where(
				and(
					eq(onboardingTask.id, task.id),
					eq(onboardingTask.accountId, account.id),
					eq(onboardingTask.ownerType, 'client'),
					ne(onboardingTask.status, 'approved')
				)
			);

		if (result.affectedRows !== 1) {
			return fail(409, {
				success: false,
				taskId,
				message: 'Status tugas sudah diperbarui sebelumnya. Silakan muat ulang halaman.'
			});
		}

		await evaluateAccountAutomations(now);

		return {
			success: true,
			taskId,
			message: successMessage
		};
	}
};
