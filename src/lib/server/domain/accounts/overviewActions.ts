import type { RequestEvent } from '@sveltejs/kit';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { clientAccount, user } from '#lib/server/db/schema.ts';
import { evaluateAccountAutomations } from '#lib/server/domain/automations.ts';
import { generatePortalToken } from '#lib/server/domain/sla.ts';
import { actionFail, isOneOf, parseOptionalUserId, parseString } from '#lib/server/forms.ts';
import { accountStatusValues } from '#lib/shared/enums.ts';
import { withAccountAction } from './queries.ts';

export function togglePortalAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const enabledRaw = parseString(formData, 'enabled');
		const nextEnabled =
			enabledRaw === 'true' ? true : enabledRaw === 'false' ? false : !account.portalEnabled;

		await db
			.update(clientAccount)
			.set({ portalEnabled: nextEnabled })
			.where(eq(clientAccount.id, account.id));

		return {
			message: nextEnabled
				? 'Portal klien diaktifkan. Klien dapat mengakses tautan magic link.'
				: 'Portal klien dinonaktifkan sementara.'
		};
	});
}

export function rotatePortalTokenAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account }) => {
		await db
			.update(clientAccount)
			.set({ portalToken: generatePortalToken() })
			.where(eq(clientAccount.id, account.id));

		return {
			message: 'Token magic link berhasil diputar. Tautan lama tidak lagi berlaku.'
		};
	});
}

export function updateAccountAction(event: RequestEvent) {
	return withAccountAction(event, async ({ account, formData }) => {
		const statusRaw = parseString(formData, 'status');
		if (!isOneOf(statusRaw, accountStatusValues)) {
			return actionFail(400, 'Status akun tidak valid.');
		}

		const managerId = parseOptionalUserId(formData.get('accountManagerId'));
		let nextManagerId: string | null = null;
		if (managerId) {
			const [manager] = await db
				.select({ id: user.id })
				.from(user)
				.where(and(eq(user.id, managerId), inArray(user.role, ['am', 'admin'])))
				.limit(1);
			if (!manager) {
				return actionFail(400, 'Account Manager yang dipilih tidak valid.');
			}
			nextManagerId = manager.id;
		}

		const nextCompletedAt =
			statusRaw === 'active'
				? (account.onboardingCompletedAt ?? new Date())
				: statusRaw === 'onboarding' || statusRaw === 'blocked_by_client'
					? null
					: account.onboardingCompletedAt;

		await db
			.update(clientAccount)
			.set({
				status: statusRaw,
				accountManagerId: nextManagerId,
				onboardingCompletedAt: nextCompletedAt
			})
			.where(eq(clientAccount.id, account.id));

		if (statusRaw !== 'churned') {
			await evaluateAccountAutomations({ accountId: account.id });
		}

		const [refreshed] = await db
			.select({ status: clientAccount.status })
			.from(clientAccount)
			.where(eq(clientAccount.id, account.id))
			.limit(1);

		if (refreshed && refreshed.status !== statusRaw) {
			return {
				warning:
					'Account Manager diperbarui, namun status tetap disesuaikan otomatis menjadi "Terhambat Klien" karena masih ada tugas klien melewati tenggat.',
				message: 'Data akun diperbarui.'
			};
		}

		return {
			message: 'Status dan Account Manager berhasil diperbarui.'
		};
	});
}
