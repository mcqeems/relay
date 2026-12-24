import { fail, type RequestEvent } from '@sveltejs/kit';
import { and, asc, eq } from 'drizzle-orm';
import { parseBigIntIdr, parseIntId, parseString, requireRole } from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import { deal, organization, pipelineStage, servicePackage, user } from '#lib/server/db/schema.ts';
import { quoteStatusValues } from '#lib/server/db/schema.ts';
import type { LeadStatus, QuoteStatus } from '#lib/sections/pipeline/types.ts';

export const ALLOWED_EDIT_ROLES = ['sales', 'admin'] as const;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function parseCheckbox(fd: FormData, key: string): boolean {
	const raw = fd.get(key);
	if (typeof raw !== 'string') return false;
	return raw === 'true' || raw === 'on' || raw === '1';
}

export function parseOptionalId(raw: FormDataEntryValue | null): number | null | 'invalid' {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed || trimmed === 'none') return null;
	const parsed = parseIntId(trimmed);
	return parsed === null ? 'invalid' : parsed;
}

export function parseOptionalOwnerId(raw: FormDataEntryValue | null): string | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed || trimmed === 'none') return null;
	return trimmed.slice(0, 36);
}

export function parseProbability(raw: FormDataEntryValue | null, fallback: number): number | null {
	if (typeof raw !== 'string' || !raw.trim()) return fallback;
	const num = Number(raw.trim());
	if (!Number.isInteger(num) || num < 0 || num > 100) return null;
	return num;
}

export function parseQuoteStatus(raw: FormDataEntryValue | null): QuoteStatus | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim() as QuoteStatus;
	return quoteStatusValues.includes(trimmed) ? trimmed : null;
}

export function parseEditableLeadStatus(
	raw: FormDataEntryValue | null
): Exclude<LeadStatus, 'converted'> | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (trimmed === 'new' || trimmed === 'qualified' || trimmed === 'disqualified') {
		return trimmed;
	}
	return null;
}

export function parseOptionalDate(raw: FormDataEntryValue | null): string | null | 'invalid' {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed) return null;
	if (!DATE_PATTERN.test(trimmed)) return 'invalid';
	const parsed = new Date(`${trimmed}T00:00:00Z`);
	if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
		return 'invalid';
	}
	return trimmed;
}

export function isForeignKeyConstraintError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const candidate = err as { code?: string; cause?: { code?: string } };
	return (
		candidate.code === 'ER_ROW_IS_REFERENCED_2' ||
		candidate.cause?.code === 'ER_ROW_IS_REFERENCED_2' ||
		candidate.code === 'ER_ROW_IS_REFERENCED' ||
		candidate.cause?.code === 'ER_ROW_IS_REFERENCED'
	);
}

export async function createDealAction(event: RequestEvent, forcedOrganizationId?: number) {
	const currentUser = requireRole(event, ALLOWED_EDIT_ROLES);
	const fd = await event.request.formData();

	const title = parseString(fd, 'title', { maxLen: 200 });
	const organizationId = forcedOrganizationId ?? parseIntId(fd.get('organizationId'));
	const packageId = parseOptionalId(fd.get('packageId'));
	const rawStageId = parseOptionalId(fd.get('stageId'));
	const rawOwnerId = parseOptionalOwnerId(fd.get('ownerId'));
	const valueIdr = parseBigIntIdr(fd.get('valueIdr'));
	const expectedCloseDate = parseOptionalDate(fd.get('expectedCloseDate'));
	const isExpansion = parseCheckbox(fd, 'isExpansion');

	if (!title) {
		return fail(400, { ok: false, action: 'createDeal', message: 'Judul deal wajib diisi.' });
	}
	if (!organizationId) {
		return fail(400, { ok: false, action: 'createDeal', message: 'Organisasi wajib dipilih.' });
	}
	if (packageId === 'invalid') {
		return fail(400, { ok: false, action: 'createDeal', message: 'Paket layanan tidak valid.' });
	}
	if (rawStageId === 'invalid') {
		return fail(400, { ok: false, action: 'createDeal', message: 'Tahap pipeline tidak valid.' });
	}
	if (valueIdr === null) {
		return fail(400, {
			ok: false,
			action: 'createDeal',
			message: 'Nilai deal harus berupa angka rupiah bulat (>= 0).'
		});
	}
	if (expectedCloseDate === 'invalid') {
		return fail(400, {
			ok: false,
			action: 'createDeal',
			message: 'Format target tanggal closing tidak valid.'
		});
	}

	const [orgRow] = await db
		.select({ id: organization.id })
		.from(organization)
		.where(eq(organization.id, organizationId))
		.limit(1);
	if (!orgRow) {
		return fail(404, { ok: false, action: 'createDeal', message: 'Organisasi tidak ditemukan.' });
	}

	if (packageId !== null) {
		const [pkgRow] = await db
			.select({ id: servicePackage.id })
			.from(servicePackage)
			.where(eq(servicePackage.id, packageId))
			.limit(1);
		if (!pkgRow) {
			return fail(404, {
				ok: false,
				action: 'createDeal',
				message: 'Paket layanan tidak ditemukan.'
			});
		}
	}

	let targetStage;
	if (rawStageId !== null) {
		const [foundStage] = await db
			.select()
			.from(pipelineStage)
			.where(eq(pipelineStage.id, rawStageId))
			.limit(1);
		targetStage = foundStage;
	} else {
		const [defaultStage] = await db
			.select()
			.from(pipelineStage)
			.where(
				and(
					eq(pipelineStage.isClosedWon, false),
					eq(pipelineStage.isClosedLost, false),
					eq(pipelineStage.requiresQuote, false)
				)
			)
			.orderBy(asc(pipelineStage.position), asc(pipelineStage.id))
			.limit(1);
		targetStage = defaultStage;
	}

	if (!targetStage) {
		return fail(400, {
			ok: false,
			action: 'createDeal',
			message: 'Tahap pipeline awal belum tersedia. Pilih tahap yang valid atau hubungi admin.'
		});
	}
	if (targetStage.requiresQuote) {
		return fail(400, {
			ok: false,
			action: 'createDeal',
			message: `Deal baru tidak dapat langsung dibuat di tahap "${targetStage.name}" karena memerlukan penawaran terlebih dahulu.`
		});
	}
	if (targetStage.isClosedWon) {
		return fail(400, {
			ok: false,
			action: 'createDeal',
			message: 'Deal baru tidak dapat langsung dibuat dengan status Closed-Won.'
		});
	}

	const ownerId = rawOwnerId ?? currentUser.id;
	const [ownerRow] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.id, ownerId))
		.limit(1);
	if (!ownerRow) {
		return fail(400, {
			ok: false,
			action: 'createDeal',
			message: 'Pemilik deal tidak ditemukan.'
		});
	}

	const defaultProb = targetStage.isClosedLost ? 0 : targetStage.defaultProbability;
	const probability = parseProbability(fd.get('probability'), defaultProb);
	if (probability === null) {
		return fail(400, {
			ok: false,
			action: 'createDeal',
			message: 'Probabilitas harus berupa bilangan bulat antara 0 sampai 100.'
		});
	}

	const [inserted] = await db.insert(deal).values({
		organizationId,
		stageId: targetStage.id,
		packageId,
		ownerId,
		title,
		valueIdr,
		probability: targetStage.isClosedLost ? 0 : probability,
		expectedCloseDate,
		isLocked: false,
		isExpansion
	});

	return {
		action: 'createDeal',
		dealId: Number(inserted.insertId),
		organizationId,
		message: `Deal "${title}" berhasil dibuat di tahap ${targetStage.name}.`
	};
}
