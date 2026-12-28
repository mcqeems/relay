import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { userRoleValues, type UserRole } from '#lib/shared/enums.ts';

export { userRoleValues };
export type { UserRole };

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
