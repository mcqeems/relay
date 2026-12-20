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
		const rawName = formData.get('name');
		const rawEmail = formData.get('email');
		const rawPassword = formData.get('password');
		const name = typeof rawName === 'string' ? rawName.trim() : '';
		const email = typeof rawEmail === 'string' ? rawEmail.trim() : '';
		const password = typeof rawPassword === 'string' ? rawPassword : '';

		if (!name || !email || !password) {
			return fail(400, { name, email, message: 'Nama, email, dan kata sandi wajib diisi.' });
		}
		if (password.length < 8 || password.length > 128) {
			return fail(400, { name, email, message: 'Kata sandi harus 8–128 karakter.' });
		}

		try {
			await auth.api.signUpEmail({
				body: { name, email, password }
			});
		} catch (error) {
			if (error instanceof APIError) {
				return fail(400, { name, email, message: error.message || 'Pendaftaran gagal.' });
			}
			return fail(500, { name, email, message: 'Terjadi kesalahan. Silakan coba lagi.' });
		}

		return redirect(302, '/app');
	}
};
