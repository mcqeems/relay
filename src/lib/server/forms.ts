import { fail } from '@sveltejs/kit';
import { safeExternalHref } from '#lib/shared/format.ts';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function actionFail<Extra extends Record<string, unknown> = Record<string, never>>(
	status: number,
	message: string,
	extra?: Extra
) {
	return fail(status, { message, ...extra });
}

export function isOneOf<Value extends string>(
	value: string,
	allowed: readonly Value[]
): value is Value {
	return (allowed as readonly string[]).includes(value);
}

export function parseString(
	formData: FormData,
	key: string,
	options?: { trim?: boolean; maxLen?: number }
): string {
	const raw = formData.get(key);
	if (typeof raw !== 'string') return '';
	const value = options?.trim === false ? raw : raw.trim();
	if (options?.maxLen !== undefined && options.maxLen >= 0) {
		return value.slice(0, options.maxLen);
	}
	return value;
}

export function parseIntId(raw: FormDataEntryValue | string | null | undefined): number | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!/^\d+$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function parseIntInRange(
	raw: FormDataEntryValue | string | null | undefined,
	min: number,
	max: number
): number | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!/^-?\d+$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) return null;
	return parsed;
}

export function parseBigIntIdr(raw: FormDataEntryValue | string | null | undefined): number | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!/^\d+$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

export function parseBoolean(formData: FormData, key: string): boolean {
	const raw = formData.get(key);
	if (typeof raw !== 'string') return false;
	return raw === 'true' || raw === 'on' || raw === '1';
}

export function parseOptionalId(raw: FormDataEntryValue | null): number | null | 'invalid' {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed || trimmed === 'none' || trimmed === '__none__') return null;
	const parsed = parseIntId(trimmed);
	return parsed === null ? 'invalid' : parsed;
}

export function parseOptionalUserId(raw: FormDataEntryValue | null): string | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed || trimmed === 'none' || trimmed === '__none__') return null;
	return trimmed.slice(0, 36);
}

export function parseProbability(raw: FormDataEntryValue | null, fallback: number): number | null {
	if (typeof raw !== 'string' || !raw.trim()) return fallback;
	return parseIntInRange(raw, 0, 100);
}

export function parseSafeUrl(raw: string): string | null {
	return safeExternalHref(raw);
}

export function parseIsoDateOnly(raw: FormDataEntryValue | string | null): string | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!ISO_DATE_PATTERN.test(trimmed)) return null;
	const parsed = new Date(`${trimmed}T00:00:00Z`);
	if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
		return null;
	}
	return trimmed;
}

export function parseOptionalIsoDate(raw: FormDataEntryValue | null): string | null | 'invalid' {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!trimmed) return null;
	return parseIsoDateOnly(trimmed) ?? 'invalid';
}

export function parseDueDateWib(raw: string): Date | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;
	if (ISO_DATE_PATTERN.test(trimmed)) {
		const validDate = parseIsoDateOnly(trimmed);
		if (!validDate) return null;
		const parsed = new Date(`${validDate}T23:59:00+07:00`);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	const parsed = new Date(trimmed);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function parseOccurredAt(raw: string): Date | null {
	const trimmed = raw.trim();
	if (!trimmed) return new Date();
	if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
		const datePart = trimmed.slice(0, 10);
		if (!parseIsoDateOnly(datePart)) return null;
		const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
		const parsed = new Date(`${withSeconds}+07:00`);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	if (ISO_DATE_PATTERN.test(trimmed)) {
		const validDate = parseIsoDateOnly(trimmed);
		if (!validDate) return null;
		const parsed = new Date(`${validDate}T12:00:00+07:00`);
		return Number.isNaN(parsed.getTime()) ? null : parsed;
	}
	const parsed = new Date(trimmed);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function slugify(input: string): string {
	return input
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 64);
}
