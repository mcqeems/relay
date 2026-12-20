import { randomBytes } from 'node:crypto';
import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { userRoleValues, type UserRole } from '#lib/server/db/auth.schema.ts';
import { slaPolicy } from '#lib/server/db/schema.ts';

export { userRoleValues };
export type { UserRole };

export interface ActiveSlaPolicy {
	handoffReviewHours: number;
	onboardingTargetDays: number;
	clientDueGraceDays: number;
	renewalWindowDays: number;
	inactivityHealthDays: number;
}

const DEFAULT_SLA_POLICY: ActiveSlaPolicy = {
	handoffReviewHours: 24,
	onboardingTargetDays: 14,
	clientDueGraceDays: 0,
	renewalWindowDays: 60,
	inactivityHealthDays: 14
};

export function requireUser(event: Pick<RequestEvent, 'locals'>): NonNullable<App.Locals['user']> {
	if (!event.locals.user) {
		redirect(302, '/login');
	}
	return event.locals.user;
}

export function requireRole(
	event: Pick<RequestEvent, 'locals'>,
	allowed: readonly UserRole[]
): NonNullable<App.Locals['user']> {
	const currentUser = requireUser(event);
	if (!allowed.includes(currentUser.role)) {
		error(403, 'Akses ditolak.');
	}
	return currentUser;
}

export function canEditPipeline(role: UserRole): boolean {
	return role === 'sales' || role === 'admin';
}

export function canSubmitHandoff(role: UserRole): boolean {
	return role === 'sales' || role === 'admin';
}

export function canReviewHandoff(role: UserRole): boolean {
	return role === 'am' || role === 'admin';
}

export function canEditOnboarding(role: UserRole): boolean {
	return role === 'am' || role === 'admin';
}

export function canManageSettings(role: UserRole): boolean {
	return role === 'admin';
}

export function parseString(
	fd: FormData,
	key: string,
	opts?: { trim?: boolean; maxLen?: number }
): string {
	const raw = fd.get(key);
	if (typeof raw !== 'string') return '';
	const value = opts?.trim === false ? raw : raw.trim();
	if (opts?.maxLen !== undefined && opts.maxLen >= 0) {
		return value.slice(0, opts.maxLen);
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

export function parseBigIntIdr(raw: FormDataEntryValue | string | null | undefined): number | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!/^\d+$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}

export function parseSafeUrl(raw: string): string | null {
	const trimmed = raw.trim();
	if (!trimmed) return null;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
			return null;
		}
		return parsed.toString();
	} catch {
		return null;
	}
}

export async function getActiveSlaPolicy(): Promise<ActiveSlaPolicy> {
	const [row] = await db
		.select({
			handoffReviewHours: slaPolicy.handoffReviewHours,
			onboardingTargetDays: slaPolicy.onboardingTargetDays,
			clientDueGraceDays: slaPolicy.clientDueGraceDays,
			renewalWindowDays: slaPolicy.renewalWindowDays,
			inactivityHealthDays: slaPolicy.inactivityHealthDays
		})
		.from(slaPolicy)
		.where(eq(slaPolicy.isActive, true))
		.orderBy(desc(slaPolicy.updatedAt), desc(slaPolicy.id))
		.limit(1);

	return row ?? { ...DEFAULT_SLA_POLICY };
}

export function generatePortalToken(): string {
	return randomBytes(24).toString('base64url');
}
