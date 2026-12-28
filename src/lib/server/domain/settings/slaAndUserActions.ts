import type { RequestEvent } from '@sveltejs/kit';
import { count, eq, ne } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { user as userTable } from '#lib/server/db/auth.schema.ts';
import { db } from '#lib/server/db/index.ts';
import { slaPolicy } from '#lib/server/db/schema.ts';
import {
	actionFail,
	isOneOf,
	parseIntId,
	parseIntInRange,
	parseString
} from '#lib/server/forms.ts';
import { userRoleValues } from '#lib/shared/enums.ts';
import { roleLabels } from '#lib/shared/labels.ts';

export async function updateSlaPolicyAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const id = parseIntId(formData.get('id'));
	const name = parseString(formData, 'name', { maxLen: 120 });
	const handoffReviewHours = parseIntInRange(formData.get('handoffReviewHours'), 1, 720);
	const onboardingTargetDays = parseIntInRange(formData.get('onboardingTargetDays'), 1, 365);
	const clientDueGraceDays = parseIntInRange(formData.get('clientDueGraceDays'), 0, 90);
	const renewalWindowDays = parseIntInRange(formData.get('renewalWindowDays'), 1, 365);
	const inactivityHealthDays = parseIntInRange(formData.get('inactivityHealthDays'), 1, 365);

	if (!name) return actionFail(400, 'Nama kebijakan SLA wajib diisi.');
	if (handoffReviewHours === null) {
		return actionFail(400, 'Batas review handoff harus antara 1 sampai 720 jam.');
	}
	if (onboardingTargetDays === null) {
		return actionFail(400, 'Target onboarding harus antara 1 sampai 365 hari.');
	}
	if (clientDueGraceDays === null) {
		return actionFail(400, 'Masa tenggang klien harus antara 0 sampai 90 hari.');
	}
	if (renewalWindowDays === null) {
		return actionFail(400, 'Jendela auto-renewal harus antara 1 sampai 365 hari.');
	}
	if (inactivityHealthDays === null) {
		return actionFail(400, 'Batas inaktivitas health radar harus antara 1 sampai 365 hari.');
	}

	const policyValues = {
		name,
		handoffReviewHours,
		onboardingTargetDays,
		clientDueGraceDays,
		renewalWindowDays,
		inactivityHealthDays,
		isActive: true
	};

	await db.transaction(async (tx) => {
		const [existing] = id
			? await tx.select({ id: slaPolicy.id }).from(slaPolicy).where(eq(slaPolicy.id, id)).limit(1)
			: [];

		if (existing) {
			await tx.update(slaPolicy).set({ isActive: false }).where(ne(slaPolicy.id, existing.id));
			await tx.update(slaPolicy).set(policyValues).where(eq(slaPolicy.id, existing.id));
		} else {
			await tx.update(slaPolicy).set({ isActive: false });
			await tx.insert(slaPolicy).values(policyValues);
		}
	});

	return {
		message: `Kebijakan SLA "${name}" berhasil disimpan dan diaktifkan.`
	};
}

export async function updateUserRoleAction(event: RequestEvent) {
	requireRole(event, ['admin']);
	const formData = await event.request.formData();

	const userId = parseString(formData, 'userId', { maxLen: 64 });
	const nextRole = parseString(formData, 'role');

	if (!userId) return actionFail(400, 'ID pengguna tidak valid.');
	if (!isOneOf(nextRole, userRoleValues)) {
		return actionFail(400, 'Peran yang dipilih tidak valid.');
	}

	const outcome = await db.transaction(async (tx) => {
		const [target] = await tx
			.select({
				id: userTable.id,
				name: userTable.name,
				role: userTable.role
			})
			.from(userTable)
			.where(eq(userTable.id, userId))
			.limit(1);

		if (!target) {
			return { status: 404 as const, message: 'Pengguna tidak ditemukan.' };
		}

		if (target.role === 'admin' && nextRole !== 'admin') {
			const [adminCountRow] = await tx
				.select({ total: count() })
				.from(userTable)
				.where(eq(userTable.role, 'admin'));
			if (Number(adminCountRow?.total ?? 0) <= 1) {
				return {
					status: 400 as const,
					message:
						'Tidak dapat menurunkan peran admin terakhir. Tetapkan admin lain terlebih dahulu agar akses Pengaturan tidak terkunci.'
				};
			}
		}

		if (target.role !== nextRole) {
			await tx.update(userTable).set({ role: nextRole }).where(eq(userTable.id, userId));
		}

		return {
			status: 200 as const,
			message: `Peran "${target.name}" berhasil diperbarui menjadi ${roleLabels[nextRole]}.`
		};
	});

	if (outcome.status !== 200) {
		return actionFail(outcome.status, outcome.message);
	}

	return { message: outcome.message };
}
