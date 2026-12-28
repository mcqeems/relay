import type { RequestEvent } from '@sveltejs/kit';
import { count, eq } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import { pipelineStage, proposalQuote } from '#lib/server/db/schema.ts';
import { actionFail, isOneOf, parseBigIntIdr, parseIntId, parseString } from '#lib/server/forms.ts';
import { quoteStatusValues, type QuoteStatus } from '#lib/shared/enums.ts';
import {
	ALLOWED_PIPELINE_EDIT_ROLES,
	findOrganizationDeal,
	findOrganizationQuote,
	requireOrganizationId
} from './queries.ts';

function parseQuoteStatus(raw: FormDataEntryValue | null): QuoteStatus | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	return isOneOf(trimmed, quoteStatusValues) ? trimmed : null;
}

export async function createQuoteAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const dealId = parseIntId(formData.get('dealId'));
	const title = parseString(formData, 'title', { maxLen: 200 });
	const amountIdr = parseBigIntIdr(formData.get('amountIdr'));
	const termsSummary = parseString(formData, 'termsSummary', { maxLen: 2000 }) || null;
	const status = parseQuoteStatus(formData.get('status')) ?? 'draft';

	if (!dealId) return actionFail(400, 'ID deal tidak valid.');
	if (!title) return actionFail(400, 'Judul penawaran wajib diisi.', { dealId });
	if (amountIdr === null) {
		return actionFail(400, 'Nilai penawaran harus berupa angka rupiah bulat (>= 0).', { dealId });
	}

	const dealRow = await findOrganizationDeal(organizationId, dealId);
	if (!dealRow) return actionFail(404, 'Deal tidak ditemukan.');
	if (dealRow.isLocked) {
		return actionFail(
			400,
			'Penawaran baru tidak dapat ditambahkan pada deal yang sudah terkunci.',
			{
				dealId
			}
		);
	}

	await db.insert(proposalQuote).values({
		dealId,
		title,
		amountIdr,
		termsSummary,
		status
	});

	return {
		dealId,
		message: `Penawaran "${title}" berhasil ditambahkan.`
	};
}

export async function updateQuoteStatusAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const quoteId = parseIntId(formData.get('quoteId'));
	const status = parseQuoteStatus(formData.get('status'));
	if (!quoteId || !status) {
		return actionFail(400, 'ID atau status penawaran tidak valid.');
	}

	const quote = await findOrganizationQuote(organizationId, quoteId);
	if (!quote) {
		return actionFail(404, 'Penawaran tidak ditemukan pada organisasi ini.');
	}
	if (quote.dealIsLocked) {
		return actionFail(400, 'Status penawaran tidak dapat diubah karena deal sudah terkunci.', {
			dealId: quote.dealId
		});
	}

	await db.update(proposalQuote).set({ status }).where(eq(proposalQuote.id, quote.quoteId));

	return {
		dealId: quote.dealId,
		message: 'Status penawaran berhasil diperbarui.'
	};
}

export async function deleteQuoteAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const quoteId = parseIntId(formData.get('quoteId'));
	if (!quoteId) return actionFail(400, 'ID penawaran tidak valid.');

	const outcome = await db.transaction(async (tx) => {
		const quote = await findOrganizationQuote(organizationId, quoteId, tx);
		if (!quote) {
			return { status: 404, message: 'Penawaran tidak ditemukan pada organisasi ini.' } as const;
		}
		if (quote.dealIsLocked) {
			return {
				status: 400,
				message: 'Penawaran tidak dapat dihapus karena deal sudah terkunci.',
				dealId: quote.dealId
			} as const;
		}

		const [stageRow] = await tx
			.select({ requiresQuote: pipelineStage.requiresQuote, name: pipelineStage.name })
			.from(pipelineStage)
			.where(eq(pipelineStage.id, quote.dealStageId))
			.limit(1);

		if (stageRow?.requiresQuote) {
			const [quoteStats] = await tx
				.select({ total: count(proposalQuote.id) })
				.from(proposalQuote)
				.where(eq(proposalQuote.dealId, quote.dealId));
			if (Number(quoteStats?.total ?? 0) <= 1) {
				return {
					status: 400,
					message: `Penawaran terakhir tidak dapat dihapus selama deal berada di tahap "${stageRow.name}".`,
					dealId: quote.dealId
				} as const;
			}
		}

		await tx.delete(proposalQuote).where(eq(proposalQuote.id, quote.quoteId));

		return {
			status: 200,
			data: {
				dealId: quote.dealId,
				message: `Penawaran "${quote.quoteTitle}" berhasil dihapus.`
			}
		} as const;
	});

	if (outcome.status !== 200) {
		return actionFail(
			outcome.status,
			outcome.message,
			'dealId' in outcome ? { dealId: outcome.dealId } : undefined
		);
	}
	return outcome.data;
}
