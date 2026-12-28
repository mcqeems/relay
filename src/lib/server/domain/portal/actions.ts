import { error, type RequestEvent } from '@sveltejs/kit';
import { and, eq, ne } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { onboardingTask } from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import { actionFail, parseIntId, parseSafeUrl, parseString } from '#lib/server/forms.ts';
import { INVALID_PORTAL_TOKEN_MESSAGE, findEnabledPortalAccount } from './queries.ts';

const MAX_URL_LENGTH = 2048;
const MAX_TEXT_LENGTH = 4000;

export async function submitRequirementAction(event: RequestEvent) {
	const account = await findEnabledPortalAccount(event.params.token ?? '');
	if (!account) {
		error(404, INVALID_PORTAL_TOKEN_MESSAGE);
	}

	const formData = await event.request.formData();
	const taskId = parseIntId(formData.get('taskId'));
	if (!taskId) {
		return actionFail(400, 'Tugas tidak valid.');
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
		return actionFail(404, 'Tugas tidak ditemukan atau bukan bagian dari tugas klien.');
	}
	if (task.status === 'approved') {
		return actionFail(400, 'Tahap ini sudah disetujui dan tidak dapat diubah lagi.');
	}

	const rawText = parseString(formData, 'submittedText');
	if (rawText.length > MAX_TEXT_LENGTH) {
		return actionFail(400, 'Catatan atau jawaban terlalu panjang (maksimal 4.000 karakter).');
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
		const rawUrl = parseString(formData, 'submittedUrl');
		if (rawUrl.length > MAX_URL_LENGTH) {
			return actionFail(400, 'Tautan terlalu panjang (maksimal 2.048 karakter).');
		}
		const safeUrl = parseSafeUrl(rawUrl);
		if (!safeUrl) {
			return actionFail(400, 'Masukkan tautan valid yang diawali https:// atau http://.');
		}
		updateValues = {
			submittedUrl: safeUrl,
			submittedText: rawText || null,
			status: 'submitted'
		};
		successMessage = 'Tautan berhasil dikirim dan menunggu verifikasi tim RELAY.';
	} else if (task.requirementType === 'form') {
		if (!rawText) {
			return actionFail(400, 'Mohon lengkapi informasi yang diminta sebelum mengirim.');
		}
		updateValues = {
			submittedText: rawText,
			status: 'submitted'
		};
		successMessage = 'Formulir berhasil dikirim dan menunggu verifikasi tim RELAY.';
	} else if (task.requirementType === 'approval') {
		updateValues = {
			submittedText: rawText || null,
			status: 'approved',
			completedAt: now
		};
		successMessage = 'Tahap berhasil disetujui. Terima kasih atas konfirmasi Anda.';
	} else {
		updateValues = {
			submittedText: rawText || null,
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
		return actionFail(409, 'Status tugas sudah diperbarui sebelumnya. Silakan muat ulang halaman.');
	}

	await evaluateAccountAutomations({ now, accountId: account.id });

	return {
		taskId,
		message: successMessage
	};
}
