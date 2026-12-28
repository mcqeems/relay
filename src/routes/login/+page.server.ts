import { fail, redirect } from '@sveltejs/kit';
import { APIError } from 'better-auth/api';
import { auth } from '#lib/server/auth.ts';
import { parseString } from '#lib/server/forms.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => {
	if (event.locals.user) return redirect(302, '/app');
	return {};
};

export const actions: Actions = {
	default: async (event) => {
		const formData = await event.request.formData();
		const email = parseString(formData, 'email');
		const password = parseString(formData, 'password', { trim: false });

		if (!email || !password) {
			return fail(400, { email, message: 'Email dan kata sandi wajib diisi.' });
		}

		try {
			await auth.api.signInEmail({ body: { email, password } });
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, { email, message: error.message || 'Email atau kata sandi salah.' });
			}
			return fail(500, { email, message: 'Terjadi kesalahan. Silakan coba lagi.' });
		}

		return redirect(302, '/app');
	}
};
