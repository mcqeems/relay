import type { RequestEvent } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { contract } from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import { createExpansionDeal } from '#lib/server/domain/expansion.ts';
import { getActiveSlaPolicy } from '#lib/server/domain/sla.ts';
import {
	actionFail,
	isOneOf,
	parseBigIntIdr,
	parseIntId,
	parseIsoDateOnly,
	parseString
} from '#lib/server/forms.ts';
import { contractStatusValues } from '#lib/shared/enums.ts';
import { withAccountAction } from './queries.ts';

export function createContractAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const title = parseString(formData, 'title', { maxLen: 200 });
		const valueIdr = parseBigIntIdr(formData.get('valueIdr'));
		const startDate = parseIsoDateOnly(parseString(formData, 'startDate'));
		const endDate = parseIsoDateOnly(parseString(formData, 'endDate'));
		const status = parseString(formData, 'status') || 'active';

		if (!title) return actionFail(400, 'Judul kontrak wajib diisi.');
		if (valueIdr === null) {
			return actionFail(400, 'Nilai kontrak harus berupa angka bulat Rupiah yang valid.');
		}
		if (!startDate || !endDate) {
			return actionFail(400, 'Tanggal mulai dan berakhir kontrak wajib valid.');
		}
		if (endDate < startDate) {
			return actionFail(400, 'Tanggal berakhir tidak boleh lebih awal dari tanggal mulai.');
		}
		if (!isOneOf(status, contractStatusValues)) {
			return actionFail(400, 'Status kontrak tidak valid.');
		}

		await db.insert(contract).values({
			accountId: account.id,
			title,
			valueIdr,
			startDate,
			endDate,
			status
		});

		const [autoResult, policy] = await Promise.all([
			evaluateAccountAutomations({ accountId: account.id }),
			getActiveSlaPolicy()
		]);

		return {
			message:
				autoResult.renewalsCreated > 0
					? `Kontrak "${title}" ditambahkan dan deal perpanjangan H-${policy.renewalWindowDays} otomatis dibuat di pipeline.`
					: `Kontrak "${title}" berhasil ditambahkan.`
		};
	});
}

export function updateContractStatusAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const contractId = parseIntId(formData.get('contractId'));
		const status = parseString(formData, 'status');
		if (!contractId) return actionFail(400, 'ID kontrak tidak valid.');
		if (!isOneOf(status, contractStatusValues)) {
			return actionFail(400, 'Status kontrak tidak valid.');
		}

		const [existing] = await db
			.select({ id: contract.id, title: contract.title })
			.from(contract)
			.where(and(eq(contract.id, contractId), eq(contract.accountId, account.id)))
			.limit(1);
		if (!existing) return actionFail(404, 'Kontrak tidak ditemukan.');

		await db
			.update(contract)
			.set({ status })
			.where(and(eq(contract.id, contractId), eq(contract.accountId, account.id)));

		await evaluateAccountAutomations({ accountId: account.id });

		return {
			message: `Status kontrak "${existing.title}" diperbarui.`
		};
	});
}

export function createExpansionAction(event: RequestEvent) {
	return withAccountAction(event, async ({ currentUser, account, formData }) => {
		const title = parseString(formData, 'title', { maxLen: 200 });
		const valueRaw = parseString(formData, 'valueIdr');
		let valueIdr: number | undefined;
		if (valueRaw) {
			const parsed = parseBigIntIdr(valueRaw);
			if (parsed === null) {
				return actionFail(400, 'Nilai estimasi ekspansi harus berupa angka bulat Rupiah.');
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
			expansionDealId: dealId,
			message: 'Deal ekspansi berhasil dibuat di pipeline.'
		};
	});
}
