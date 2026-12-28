import type { RequestEvent } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import { packageTaskTemplate, servicePackage } from '#lib/server/db/schema.ts';
import {
	actionFail,
	isOneOf,
	parseIntId,
	parseIntInRange,
	parseString
} from '#lib/server/forms.ts';
import { requirementTypeValues, taskOwnerTypeValues } from '#lib/shared/enums.ts';

function parsePackageForm(formData: FormData) {
	const name = parseString(formData, 'name', { maxLen: 120 });
	const description = parseString(formData, 'description', { maxLen: 1000 }) || null;
	const defaultSlaDays = parseIntInRange(formData.get('defaultSlaDays'), 1, 365);

	if (!name) return { ok: false, error: 'Nama paket wajib diisi.' } as const;
	if (defaultSlaDays === null) {
		return { ok: false, error: 'Target SLA default harus antara 1 sampai 365 hari.' } as const;
	}

	return { ok: true, values: { name, description, defaultSlaDays } } as const;
}

function parseTemplateForm(formData: FormData) {
	const title = parseString(formData, 'title', { maxLen: 200 });
	const ownerType = parseString(formData, 'ownerType');
	const requirementType = parseString(formData, 'requirementType');
	const dueOffsetDays = parseIntInRange(formData.get('dueOffsetDays'), 0, 365);
	const position = parseIntInRange(formData.get('position'), 0, 999);

	if (!title) return { ok: false, error: 'Judul tugas template wajib diisi.' } as const;
	if (!isOneOf(ownerType, taskOwnerTypeValues)) {
		return { ok: false, error: 'Penanggung jawab tidak valid.' } as const;
	}
	if (!isOneOf(requirementType, requirementTypeValues)) {
		return { ok: false, error: 'Tipe bukti tidak valid.' } as const;
	}
	if (dueOffsetDays === null) {
		return { ok: false, error: 'Tenggat (H+hari) harus antara 0 sampai 365.' } as const;
	}
	if (position === null) {
		return { ok: false, error: 'Posisi urutan harus antara 0 sampai 999.' } as const;
	}

	return {
		ok: true,
		values: { title, ownerType, requirementType, dueOffsetDays, position }
	} as const;
}

export async function createPackageAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const parsed = parsePackageForm(await event.request.formData());
	if (!parsed.ok) return actionFail(400, parsed.error);

	await db.insert(servicePackage).values(parsed.values);

	return {
		message: `Paket layanan "${parsed.values.name}" berhasil ditambahkan.`
	};
}

export async function updatePackageAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const id = parseIntId(formData.get('id'));
	if (!id) return actionFail(400, 'ID paket tidak valid.');

	const parsed = parsePackageForm(formData);
	if (!parsed.ok) return actionFail(400, parsed.error);

	const [result] = await db
		.update(servicePackage)
		.set(parsed.values)
		.where(eq(servicePackage.id, id));
	if (result.affectedRows === 0) return actionFail(404, 'Paket layanan tidak ditemukan.');

	return {
		message: `Paket layanan "${parsed.values.name}" berhasil diperbarui.`
	};
}

export async function deletePackageAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const id = parseIntId(formData.get('id'));
	if (!id) return actionFail(400, 'ID paket tidak valid.');

	const [existing] = await db
		.select({ id: servicePackage.id, name: servicePackage.name })
		.from(servicePackage)
		.where(eq(servicePackage.id, id))
		.limit(1);
	if (!existing) return actionFail(404, 'Paket layanan tidak ditemukan.');

	await db.delete(servicePackage).where(eq(servicePackage.id, id));

	return {
		message: `Paket layanan "${existing.name}" berhasil dihapus.`
	};
}

export async function createTemplateAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const packageId = parseIntId(formData.get('packageId'));
	if (!packageId) return actionFail(400, 'Paket layanan tidak valid.');

	const parsed = parseTemplateForm(formData);
	if (!parsed.ok) return actionFail(400, parsed.error);

	const [packageRow] = await db
		.select({ id: servicePackage.id })
		.from(servicePackage)
		.where(eq(servicePackage.id, packageId))
		.limit(1);
	if (!packageRow) return actionFail(404, 'Paket layanan tidak ditemukan.');

	await db.insert(packageTaskTemplate).values({
		packageId,
		...parsed.values
	});

	return {
		message: `Template tugas "${parsed.values.title}" berhasil ditambahkan.`
	};
}

export async function updateTemplateAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const id = parseIntId(formData.get('id'));
	if (!id) return actionFail(400, 'ID template tidak valid.');

	const parsed = parseTemplateForm(formData);
	if (!parsed.ok) return actionFail(400, parsed.error);

	const [result] = await db
		.update(packageTaskTemplate)
		.set(parsed.values)
		.where(eq(packageTaskTemplate.id, id));
	if (result.affectedRows === 0) return actionFail(404, 'Template tugas tidak ditemukan.');

	return {
		message: `Template tugas "${parsed.values.title}" berhasil diperbarui.`
	};
}

export async function deleteTemplateAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const id = parseIntId(formData.get('id'));
	if (!id) return actionFail(400, 'ID template tidak valid.');

	const [existing] = await db
		.select({ id: packageTaskTemplate.id, title: packageTaskTemplate.title })
		.from(packageTaskTemplate)
		.where(eq(packageTaskTemplate.id, id))
		.limit(1);
	if (!existing) return actionFail(404, 'Template tugas tidak ditemukan.');

	await db.delete(packageTaskTemplate).where(eq(packageTaskTemplate.id, id));

	return {
		message: `Template tugas "${existing.title}" berhasil dihapus.`
	};
}
