import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { auth } from '#lib/server/auth.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	if (event.locals.user) {
		return redirect(302, '/app');
	}
	return {};
};

export const actions: Actions = {
	default: async (event) => {
		const formData = await event.request.formData();
		const rawEmail = formData.get('email');
		const rawPassword = formData.get('password');
		const email = typeof rawEmail === 'string' ? rawEmail.trim() : '';
		const password = typeof rawPassword === 'string' ? rawPassword : '';

		if (!email || !password) {
			return fail(400, { email, message: 'Email dan kata sandi wajib diisi.' });
		}

		try {
			await auth.api.signInEmail({
				body: { email, password }
			});
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, { email, message: error.message || 'Email atau kata sandi salah.' });
			}
			return fail(500, { email, message: 'Terjadi kesalahan. Silakan coba lagi.' });
		}

		return redirect(302, '/app');
	}
};
