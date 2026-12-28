import type { RequestEvent } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { touchpointLog } from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import {
	actionFail,
	isOneOf,
	parseIntId,
	parseOccurredAt,
	parseString
} from '#lib/server/forms.ts';
import { touchpointChannelValues, touchpointSentimentValues } from '#lib/shared/enums.ts';
import { withAccountAction } from './queries.ts';

export function addTouchpointAction(event: RequestEvent) {
	return withAccountAction(event, async ({ currentUser, account, formData }) => {
		const channel = parseString(formData, 'channel');
		const sentiment = parseString(formData, 'sentiment');
		const summary = parseString(formData, 'summary', { maxLen: 2000 });
		const occurredAt = parseOccurredAt(parseString(formData, 'occurredAt'));

		if (!isOneOf(channel, touchpointChannelValues)) {
			return actionFail(400, 'Saluran interaksi tidak valid.');
		}
		if (!isOneOf(sentiment, touchpointSentimentValues)) {
			return actionFail(400, 'Sentimen interaksi tidak valid.');
		}
		if (!summary) return actionFail(400, 'Ringkasan interaksi wajib diisi.');
		if (!occurredAt) return actionFail(400, 'Waktu interaksi tidak valid.');

		await db.insert(touchpointLog).values({
			accountId: account.id,
			authorId: currentUser.id,
			channel,
			sentiment,
			summary,
			occurredAt
		});

		await evaluateAccountAutomations({ accountId: account.id });

		return {
			message: 'Touchpoint berhasil dicatat dan skor kesehatan akun diperbarui.'
		};
	});
}

export function deleteTouchpointAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const touchpointId = parseIntId(formData.get('touchpointId'));
		if (!touchpointId) return actionFail(400, 'ID touchpoint tidak valid.');

		const [result] = await db
			.delete(touchpointLog)
			.where(and(eq(touchpointLog.id, touchpointId), eq(touchpointLog.accountId, account.id)));

		if (result.affectedRows !== 1) {
			return actionFail(404, 'Catatan touchpoint tidak ditemukan.');
		}

		await evaluateAccountAutomations({ accountId: account.id });

		return {
			message: 'Catatan touchpoint berhasil dihapus.'
		};
	});
}
