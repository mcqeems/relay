import { ORIGIN, BETTER_AUTH_SECRET } from '$app/env/private';
import { getRequestEvent } from '$app/server';
import { betterAuth } from 'better-auth/minimal';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { sveltekitCookies } from 'better-auth/svelte-kit';
import { count } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { user } from '#lib/server/db/auth.schema.ts';

export const auth = betterAuth({
	baseURL: ORIGIN,
	secret: BETTER_AUTH_SECRET,
	database: drizzleAdapter(db, { provider: 'mysql' }),
	emailAndPassword: { enabled: true },
	user: {
		additionalFields: {
			role: {
				type: 'string',
				required: true,
				defaultValue: 'sales',
				input: false
			}
		}
	},
	databaseHooks: {
		user: {
			create: {
				before: async (newUser) => {
					const [{ total }] = await db.select({ total: count() }).from(user);
					return {
						data: {
							...newUser,
							role: total === 0 ? 'admin' : 'sales'
						}
					};
				}
			}
		}
	},
	plugins: [
		sveltekitCookies(getRequestEvent) // make sure this is the last plugin in the array
	]
});
