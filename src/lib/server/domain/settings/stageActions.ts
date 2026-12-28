import type { RequestEvent } from '@sveltejs/kit';
import { count, eq } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { isDuplicateEntryError, isForeignKeyConstraintError } from '#lib/server/db/errors.ts';
import { db } from '#lib/server/db/index.ts';
import { deal, pipelineStage } from '#lib/server/db/schema.ts';
import {
	actionFail,
	parseBoolean,
	parseIntId,
	parseIntInRange,
	parseString,
	slugify
} from '#lib/server/forms.ts';

function parseStageForm(formData: FormData) {
	const name = parseString(formData, 'name', { maxLen: 100 });
	const rawSlug = parseString(formData, 'slug', { maxLen: 64 });
	const slug = slugify(rawSlug || name);
	const position = parseIntInRange(formData.get('position'), 0, 999);
	const defaultProbability = parseIntInRange(formData.get('defaultProbability'), 0, 100);
	const requiresQuote = parseBoolean(formData, 'requiresQuote');
	const isClosedWon = parseBoolean(formData, 'isClosedWon');
	const isClosedLost = parseBoolean(formData, 'isClosedLost');

	if (!name) return { ok: false, error: 'Nama tahapan wajib diisi.' } as const;
	if (!slug) {
		return {
			ok: false,
			error: 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.'
		} as const;
	}
	if (position === null) {
		return { ok: false, error: 'Posisi urutan harus berupa angka 0 sampai 999.' } as const;
	}
	if (defaultProbability === null) {
		return { ok: false, error: 'Probabilitas default harus berupa angka 0 sampai 100.' } as const;
	}
	if (isClosedWon && isClosedLost) {
		return {
			ok: false,
			error: 'Tahapan tidak boleh sekaligus menjadi Closed-Won dan Closed-Lost.'
		} as const;
	}

	return {
		ok: true,
		values: {
			name,
			slug,
			position,
			requiresQuote,
			isClosedWon,
			isClosedLost,
			defaultProbability
		}
	} as const;
}

export async function createStageAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const parsed = parseStageForm(await event.request.formData());
	if (!parsed.ok) return actionFail(400, parsed.error);

	try {
		await db.insert(pipelineStage).values(parsed.values);
	} catch (error) {
		if (isDuplicateEntryError(error)) {
			return actionFail(409, `Slug "${parsed.values.slug}" sudah digunakan tahapan lain.`);
		}
		throw error;
	}

	return {
		message: `Tahapan "${parsed.values.name}" berhasil ditambahkan.`
	};
}

export async function updateStageAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const id = parseIntId(formData.get('id'));
	if (!id) return actionFail(400, 'ID tahapan tidak valid.');

	const parsed = parseStageForm(formData);
	if (!parsed.ok) return actionFail(400, parsed.error);

	const [existing] = await db
		.select({ id: pipelineStage.id })
		.from(pipelineStage)
		.where(eq(pipelineStage.id, id))
		.limit(1);
	if (!existing) return actionFail(404, 'Tahapan tidak ditemukan.');

	try {
		await db.update(pipelineStage).set(parsed.values).where(eq(pipelineStage.id, id));
	} catch (error) {
		if (isDuplicateEntryError(error)) {
			return actionFail(409, `Slug "${parsed.values.slug}" sudah digunakan tahapan lain.`);
		}
		throw error;
	}

	return {
		message: `Tahapan "${parsed.values.name}" berhasil diperbarui.`
	};
}

export async function deleteStageAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const id = parseIntId(formData.get('id'));
	if (!id) return actionFail(400, 'ID tahapan tidak valid.');

	const [existing] = await db
		.select({ id: pipelineStage.id, name: pipelineStage.name })
		.from(pipelineStage)
		.where(eq(pipelineStage.id, id))
		.limit(1);
	if (!existing) return actionFail(404, 'Tahapan tidak ditemukan.');

	const [dealRef] = await db.select({ total: count() }).from(deal).where(eq(deal.stageId, id));
	const dealCount = Number(dealRef?.total ?? 0);
	if (dealCount > 0) {
		return actionFail(
			400,
			`Tahapan "${existing.name}" tidak dapat dihapus karena masih digunakan oleh ${dealCount} deal. Pindahkan deal tersebut terlebih dahulu.`
		);
	}

	try {
		await db.delete(pipelineStage).where(eq(pipelineStage.id, id));
	} catch (error) {
		if (isForeignKeyConstraintError(error)) {
			return actionFail(
				400,
				`Tahapan "${existing.name}" masih direferensikan oleh data deal dan tidak dapat dihapus.`
			);
		}
		throw error;
	}

	return {
		message: `Tahapan "${existing.name}" berhasil dihapus.`
	};
}
