import type { RequestEvent } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import { contact, organization } from '#lib/server/db/schema.ts';
import {
	EMAIL_PATTERN,
	actionFail,
	parseBoolean,
	parseIntId,
	parseSafeUrl,
	parseString
} from '#lib/server/forms.ts';
import { ALLOWED_PIPELINE_EDIT_ROLES, requireOrganizationId } from './queries.ts';

function parseOrganizationForm(formData: FormData) {
	const name = parseString(formData, 'name', { maxLen: 200 });
	const sector = parseString(formData, 'sector', { maxLen: 120 }) || null;
	const rawWebsite = parseString(formData, 'website', { maxLen: 255 });
	const notes = parseString(formData, 'notes', { maxLen: 2000 }) || null;

	if (!name) {
		return { ok: false, error: 'Nama organisasi wajib diisi.' } as const;
	}

	let website: string | null = null;
	if (rawWebsite) {
		website = parseSafeUrl(rawWebsite);
		if (!website) {
			return {
				ok: false,
				error: 'URL website tidak valid. Gunakan awalan https:// atau http://.'
			} as const;
		}
	}

	return { ok: true, values: { name, sector, website, notes } } as const;
}

export async function createOrganizationAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const parsed = parseOrganizationForm(await event.request.formData());
	if (!parsed.ok) {
		return actionFail(400, parsed.error);
	}

	const [inserted] = await db.insert(organization).values(parsed.values);

	return {
		organizationId: Number(inserted.insertId),
		message: `Organisasi "${parsed.values.name}" berhasil ditambahkan.`
	};
}

export async function updateOrganizationAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const parsed = parseOrganizationForm(await event.request.formData());
	if (!parsed.ok) {
		return actionFail(400, parsed.error);
	}

	const [result] = await db
		.update(organization)
		.set(parsed.values)
		.where(eq(organization.id, organizationId));
	if (result.affectedRows !== 1) {
		return actionFail(404, 'Organisasi tidak ditemukan.');
	}

	return {
		organizationId,
		message: `Profil organisasi "${parsed.values.name}" berhasil diperbarui.`
	};
}

export async function createContactAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const name = parseString(formData, 'name', { maxLen: 160 });
	const email = parseString(formData, 'email', { maxLen: 255 }) || null;
	const phone = parseString(formData, 'phone', { maxLen: 40 }) || null;
	const title = parseString(formData, 'title', { maxLen: 120 }) || null;
	const isDecisionMaker = parseBoolean(formData, 'isDecisionMaker');

	if (!name) return actionFail(400, 'Nama kontak wajib diisi.');
	if (email && !EMAIL_PATTERN.test(email)) {
		return actionFail(400, 'Format email kontak tidak valid.');
	}

	const [organizationRow] = await db
		.select({ id: organization.id })
		.from(organization)
		.where(eq(organization.id, organizationId))
		.limit(1);
	if (!organizationRow) {
		return actionFail(404, 'Organisasi tidak ditemukan.');
	}

	await db.insert(contact).values({
		organizationId,
		name,
		email,
		phone,
		title,
		isDecisionMaker
	});

	return {
		organizationId,
		message: `Kontak "${name}" berhasil ditambahkan.`
	};
}

export async function deleteContactAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const contactId = parseIntId(formData.get('contactId'));
	if (!contactId) return actionFail(400, 'ID kontak tidak valid.');

	const [result] = await db
		.delete(contact)
		.where(and(eq(contact.id, contactId), eq(contact.organizationId, organizationId)));
	if (result.affectedRows !== 1) {
		return actionFail(404, 'Kontak tidak ditemukan.');
	}

	return {
		message: 'Kontak berhasil dihapus.'
	};
}
