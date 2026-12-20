import type { Handle } from '@sveltejs/kit/hooks';
import { building } from '$app/env';
import { auth } from '#lib/server/auth.ts';
import { userRoleValues, type UserRole } from '#lib/server/db/auth.schema.ts';
import { svelteKitHandler } from 'better-auth/svelte-kit';

const toUserRole = (value: string): UserRole =>
	(userRoleValues as readonly string[]).includes(value) ? (value as UserRole) : 'sales';

const handleBetterAuth: Handle = async ({ event, resolve }) => {
	const session = await auth.api.getSession({ headers: event.request.headers });

	if (session) {
		event.locals.session = session.session;
		event.locals.user = { ...session.user, role: toUserRole(session.user.role) };
	}

	return svelteKitHandler({ event, resolve, auth, building });
};

export const handle: Handle = handleBetterAuth;
