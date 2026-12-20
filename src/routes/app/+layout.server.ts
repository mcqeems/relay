import { count, inArray, eq } from 'drizzle-orm';
import type { LayoutServerLoad } from './$types';
import { db } from '#lib/server/db/index.ts';
import { clientAccount, handoffBrief } from '#lib/server/db/schema.ts';
import { requireUser } from '#lib/server/authz.ts';

export const load: LayoutServerLoad = async (event) => {
	const user = requireUser(event);

	const [[pendingHandoffRow], [blockedAccountRow]] = await Promise.all([
		db
			.select({ total: count() })
			.from(handoffBrief)
			.where(inArray(handoffBrief.status, ['submitted', 'clarification_requested'])),
		db
			.select({ total: count() })
			.from(clientAccount)
			.where(eq(clientAccount.status, 'blocked_by_client'))
	]);

	return {
		user: {
			id: user.id,
			name: user.name,
			email: user.email,
			role: user.role,
			image: user.image ?? null
		},
		badges: {
			pendingHandoffs: Number(pendingHandoffRow?.total ?? 0),
			blockedAccounts: Number(blockedAccountRow?.total ?? 0)
		}
	};
};
