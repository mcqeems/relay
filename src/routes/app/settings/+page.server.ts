import { fail } from '@sveltejs/kit';
import { asc, count, desc, eq, ne, sql } from 'drizzle-orm';
import type { Actions, PageServerLoad } from './$types';
import {
	parseIntId,
	parseString,
	requireRole,
	userRoleValues,
	type UserRole
} from '#lib/server/authz.ts';
import { db } from '#lib/server/db/index.ts';
import { user as userTable } from '#lib/server/db/auth.schema.ts';
import {
	clientAccount,
	deal,
	handoffBrief,
	packageTaskTemplate,
	pipelineStage,
	requirementTypeValues,
	servicePackage,
	slaPolicy,
	taskOwnerTypeValues
} from '#lib/server/db/schema.ts';

type TaskOwnerType = (typeof taskOwnerTypeValues)[number];
type RequirementType = (typeof requirementTypeValues)[number];

function parseNonNegInt(
	raw: FormDataEntryValue | string | null | undefined,
	min: number,
	max: number
): number | null {
	if (typeof raw !== 'string') return null;
	const trimmed = raw.trim();
	if (!/^-?\d+$/.test(trimmed)) return null;
	const parsed = Number(trimmed);
	if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) return null;
	return parsed;
}

function parseBool(fd: FormData, key: string): boolean {
	const value = fd.get(key);
	return value === 'true' || value === 'on' || value === '1';
}

function slugify(raw: string): string {
	return raw
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 64);
}

function isDuplicateEntryError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const candidate = err as { code?: string; cause?: { code?: string } };
	return candidate.code === 'ER_DUP_ENTRY' || candidate.cause?.code === 'ER_DUP_ENTRY';
}

function isForeignKeyError(err: unknown): boolean {
	if (!err || typeof err !== 'object') return false;
	const candidate = err as { code?: string; cause?: { code?: string } };
	return (
		candidate.code === 'ER_ROW_IS_REFERENCED_2' ||
		candidate.cause?.code === 'ER_ROW_IS_REFERENCED_2' ||
		candidate.code === 'ER_ROW_IS_REFERENCED' ||
		candidate.cause?.code === 'ER_ROW_IS_REFERENCED'
	);
}

export const load: PageServerLoad = async (event) => {
	const currentUser = requireRole(event, ['admin']);

	const [
		stages,
		stageDealCounts,
		packages,
		templates,
		packageDealCounts,
		packageAccountCounts,
		packageBriefCounts,
		policies,
		users
	] = await Promise.all([
		db.select().from(pipelineStage).orderBy(asc(pipelineStage.position), asc(pipelineStage.id)),
		db
			.select({
				stageId: deal.stageId,
				total: sql<number>`count(*)`
			})
			.from(deal)
			.groupBy(deal.stageId),
		db.select().from(servicePackage).orderBy(asc(servicePackage.id)),
		db
			.select()
			.from(packageTaskTemplate)
			.orderBy(asc(packageTaskTemplate.position), asc(packageTaskTemplate.id)),
		db
			.select({
				packageId: deal.packageId,
				total: sql<number>`count(*)`
			})
			.from(deal)
			.groupBy(deal.packageId),
		db
			.select({
				packageId: clientAccount.packageId,
				total: sql<number>`count(*)`
			})
			.from(clientAccount)
			.groupBy(clientAccount.packageId),
		db
			.select({
				packageId: handoffBrief.packageId,
				total: sql<number>`count(*)`
			})
			.from(handoffBrief)
			.groupBy(handoffBrief.packageId),
		db
			.select()
			.from(slaPolicy)
			.orderBy(desc(slaPolicy.isActive), desc(slaPolicy.updatedAt), desc(slaPolicy.id)),
		db
			.select({
				id: userTable.id,
				name: userTable.name,
				email: userTable.email,
				role: userTable.role,
				image: userTable.image,
				createdAt: userTable.createdAt
			})
			.from(userTable)
			.orderBy(asc(userTable.createdAt), asc(userTable.email))
	]);

	const stageCountMap = new Map(stageDealCounts.map((r) => [r.stageId, Number(r.total)]));
	const pkgDealMap = new Map<number, number>();
	for (const r of packageDealCounts) {
		if (r.packageId !== null) pkgDealMap.set(r.packageId, Number(r.total));
	}
	const pkgAccountMap = new Map<number, number>();
	for (const r of packageAccountCounts) {
		if (r.packageId !== null) pkgAccountMap.set(r.packageId, Number(r.total));
	}
	const pkgBriefMap = new Map<number, number>();
	for (const r of packageBriefCounts) {
		if (r.packageId !== null) pkgBriefMap.set(r.packageId, Number(r.total));
	}
	const templatesByPackage = new Map<number, typeof templates>();
	for (const tpl of templates) {
		const list = templatesByPackage.get(tpl.packageId);
		if (list) list.push(tpl);
		else templatesByPackage.set(tpl.packageId, [tpl]);
	}

	const activePolicy = policies[0] ?? null;

	return {
		currentUserId: currentUser.id,
		stages: stages.map((stage) => ({
			id: stage.id,
			name: stage.name,
			slug: stage.slug,
			position: stage.position,
			requiresQuote: stage.requiresQuote,
			isClosedWon: stage.isClosedWon,
			isClosedLost: stage.isClosedLost,
			defaultProbability: stage.defaultProbability,
			dealCount: stageCountMap.get(stage.id) ?? 0
		})),
		packages: packages.map((pkg) => ({
			id: pkg.id,
			name: pkg.name,
			description: pkg.description ?? '',
			defaultSlaDays: pkg.defaultSlaDays,
			dealCount: pkgDealMap.get(pkg.id) ?? 0,
			accountCount: pkgAccountMap.get(pkg.id) ?? 0,
			briefCount: pkgBriefMap.get(pkg.id) ?? 0,
			templates: (templatesByPackage.get(pkg.id) ?? []).map((tpl) => ({
				id: tpl.id,
				packageId: tpl.packageId,
				title: tpl.title,
				ownerType: tpl.ownerType,
				requirementType: tpl.requirementType,
				dueOffsetDays: tpl.dueOffsetDays,
				position: tpl.position
			}))
		})),
		slaPolicy: activePolicy
			? {
					id: activePolicy.id,
					name: activePolicy.name,
					handoffReviewHours: activePolicy.handoffReviewHours,
					onboardingTargetDays: activePolicy.onboardingTargetDays,
					clientDueGraceDays: activePolicy.clientDueGraceDays,
					renewalWindowDays: activePolicy.renewalWindowDays,
					inactivityHealthDays: activePolicy.inactivityHealthDays,
					updatedAt: activePolicy.updatedAt.toISOString()
				}
			: null,
		users: users.map((u) => ({
			id: u.id,
			name: u.name,
			email: u.email,
			role: u.role,
			image: u.image ?? null,
			createdAt: u.createdAt.toISOString()
		}))
	};
};

export const actions: Actions = {
	createStage: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const name = parseString(fd, 'name', { maxLen: 100 });
		const rawSlug = parseString(fd, 'slug', { maxLen: 64 });
		const slug = slugify(rawSlug || name);
		const position = parseNonNegInt(fd.get('position'), 0, 999);
		const defaultProbability = parseNonNegInt(fd.get('defaultProbability'), 0, 100);
		const requiresQuote = parseBool(fd, 'requiresQuote');
		const isClosedWon = parseBool(fd, 'isClosedWon');
		const isClosedLost = parseBool(fd, 'isClosedLost');

		if (!name) {
			return fail(400, { action: 'createStage', message: 'Nama tahapan wajib diisi.' });
		}
		if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
			return fail(400, {
				action: 'createStage',
				message: 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.'
			});
		}
		if (position === null) {
			return fail(400, {
				action: 'createStage',
				message: 'Posisi urutan harus berupa angka 0 sampai 999.'
			});
		}
		if (defaultProbability === null) {
			return fail(400, {
				action: 'createStage',
				message: 'Probabilitas default harus berupa angka 0 sampai 100.'
			});
		}
		if (isClosedWon && isClosedLost) {
			return fail(400, {
				action: 'createStage',
				message: 'Tahapan tidak boleh sekaligus menjadi Closed-Won dan Closed-Lost.'
			});
		}

		try {
			await db.insert(pipelineStage).values({
				name,
				slug,
				position,
				requiresQuote,
				isClosedWon,
				isClosedLost,
				defaultProbability
			});
		} catch (err) {
			if (isDuplicateEntryError(err)) {
				return fail(409, {
					action: 'createStage',
					message: `Slug "${slug}" sudah digunakan tahapan lain.`
				});
			}
			throw err;
		}

		return {
			action: 'createStage',
			ok: true,
			message: `Tahapan "${name}" berhasil ditambahkan.`
		};
	},

	updateStage: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const id = parseIntId(fd.get('id'));
		const name = parseString(fd, 'name', { maxLen: 100 });
		const rawSlug = parseString(fd, 'slug', { maxLen: 64 });
		const slug = slugify(rawSlug || name);
		const position = parseNonNegInt(fd.get('position'), 0, 999);
		const defaultProbability = parseNonNegInt(fd.get('defaultProbability'), 0, 100);
		const requiresQuote = parseBool(fd, 'requiresQuote');
		const isClosedWon = parseBool(fd, 'isClosedWon');
		const isClosedLost = parseBool(fd, 'isClosedLost');

		if (!id) {
			return fail(400, { action: 'updateStage', message: 'ID tahapan tidak valid.' });
		}
		if (!name) {
			return fail(400, { action: 'updateStage', message: 'Nama tahapan wajib diisi.' });
		}
		if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
			return fail(400, {
				action: 'updateStage',
				message: 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.'
			});
		}
		if (position === null) {
			return fail(400, {
				action: 'updateStage',
				message: 'Posisi urutan harus berupa angka 0 sampai 999.'
			});
		}
		if (defaultProbability === null) {
			return fail(400, {
				action: 'updateStage',
				message: 'Probabilitas default harus berupa angka 0 sampai 100.'
			});
		}
		if (isClosedWon && isClosedLost) {
			return fail(400, {
				action: 'updateStage',
				message: 'Tahapan tidak boleh sekaligus menjadi Closed-Won dan Closed-Lost.'
			});
		}

		const [existing] = await db
			.select({ id: pipelineStage.id })
			.from(pipelineStage)
			.where(eq(pipelineStage.id, id))
			.limit(1);
		if (!existing) {
			return fail(404, { action: 'updateStage', message: 'Tahapan tidak ditemukan.' });
		}

		const [dup] = await db
			.select({ id: pipelineStage.id })
			.from(pipelineStage)
			.where(sql`${pipelineStage.slug} = ${slug} AND ${pipelineStage.id} <> ${id}`)
			.limit(1);
		if (dup) {
			return fail(409, {
				action: 'updateStage',
				message: `Slug "${slug}" sudah digunakan tahapan lain.`
			});
		}

		try {
			await db
				.update(pipelineStage)
				.set({
					name,
					slug,
					position,
					requiresQuote,
					isClosedWon,
					isClosedLost,
					defaultProbability
				})
				.where(eq(pipelineStage.id, id));
		} catch (err) {
			if (isDuplicateEntryError(err)) {
				return fail(409, {
					action: 'updateStage',
					message: `Slug "${slug}" sudah digunakan tahapan lain.`
				});
			}
			throw err;
		}

		return {
			action: 'updateStage',
			ok: true,
			message: `Tahapan "${name}" berhasil diperbarui.`
		};
	},

	deleteStage: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();
		const id = parseIntId(fd.get('id'));
		if (!id) {
			return fail(400, { action: 'deleteStage', message: 'ID tahapan tidak valid.' });
		}

		const [existing] = await db
			.select({ id: pipelineStage.id, name: pipelineStage.name })
			.from(pipelineStage)
			.where(eq(pipelineStage.id, id))
			.limit(1);
		if (!existing) {
			return fail(404, { action: 'deleteStage', message: 'Tahapan tidak ditemukan.' });
		}

		const [dealRef] = await db.select({ total: count() }).from(deal).where(eq(deal.stageId, id));
		const dealCount = Number(dealRef?.total ?? 0);
		if (dealCount > 0) {
			return fail(400, {
				action: 'deleteStage',
				message: `Tahapan "${existing.name}" tidak dapat dihapus karena masih digunakan oleh ${dealCount} deal. Pindahkan deal tersebut terlebih dahulu.`
			});
		}

		try {
			await db.delete(pipelineStage).where(eq(pipelineStage.id, id));
		} catch (err) {
			if (isForeignKeyError(err)) {
				return fail(400, {
					action: 'deleteStage',
					message: `Tahapan "${existing.name}" masih direferensikan oleh data deal dan tidak dapat dihapus.`
				});
			}
			throw err;
		}

		return {
			action: 'deleteStage',
			ok: true,
			message: `Tahapan "${existing.name}" berhasil dihapus.`
		};
	},

	createPackage: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const name = parseString(fd, 'name', { maxLen: 120 });
		const description = parseString(fd, 'description', { maxLen: 1000 });
		const defaultSlaDays = parseNonNegInt(fd.get('defaultSlaDays'), 1, 365);

		if (!name) {
			return fail(400, { action: 'createPackage', message: 'Nama paket wajib diisi.' });
		}
		if (defaultSlaDays === null) {
			return fail(400, {
				action: 'createPackage',
				message: 'Target SLA default harus antara 1 sampai 365 hari.'
			});
		}

		await db.insert(servicePackage).values({
			name,
			description: description || null,
			defaultSlaDays
		});

		return {
			action: 'createPackage',
			ok: true,
			message: `Paket layanan "${name}" berhasil ditambahkan.`
		};
	},

	updatePackage: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const id = parseIntId(fd.get('id'));
		const name = parseString(fd, 'name', { maxLen: 120 });
		const description = parseString(fd, 'description', { maxLen: 1000 });
		const defaultSlaDays = parseNonNegInt(fd.get('defaultSlaDays'), 1, 365);

		if (!id) {
			return fail(400, { action: 'updatePackage', message: 'ID paket tidak valid.' });
		}
		if (!name) {
			return fail(400, { action: 'updatePackage', message: 'Nama paket wajib diisi.' });
		}
		if (defaultSlaDays === null) {
			return fail(400, {
				action: 'updatePackage',
				message: 'Target SLA default harus antara 1 sampai 365 hari.'
			});
		}

		const [res] = await db
			.update(servicePackage)
			.set({
				name,
				description: description || null,
				defaultSlaDays
			})
			.where(eq(servicePackage.id, id));
		if (res.affectedRows === 0) {
			return fail(404, { action: 'updatePackage', message: 'Paket layanan tidak ditemukan.' });
		}

		return {
			action: 'updatePackage',
			ok: true,
			message: `Paket layanan "${name}" berhasil diperbarui.`
		};
	},

	deletePackage: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();
		const id = parseIntId(fd.get('id'));
		if (!id) {
			return fail(400, { action: 'deletePackage', message: 'ID paket tidak valid.' });
		}

		const [existing] = await db
			.select({ id: servicePackage.id, name: servicePackage.name })
			.from(servicePackage)
			.where(eq(servicePackage.id, id))
			.limit(1);
		if (!existing) {
			return fail(404, { action: 'deletePackage', message: 'Paket layanan tidak ditemukan.' });
		}

		await db.delete(servicePackage).where(eq(servicePackage.id, id));

		return {
			action: 'deletePackage',
			ok: true,
			message: `Paket layanan "${existing.name}" berhasil dihapus.`
		};
	},

	createTemplate: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const packageId = parseIntId(fd.get('packageId'));
		const title = parseString(fd, 'title', { maxLen: 200 });
		const ownerTypeRaw = parseString(fd, 'ownerType');
		const requirementTypeRaw = parseString(fd, 'requirementType');
		const dueOffsetDays = parseNonNegInt(fd.get('dueOffsetDays'), 0, 365);
		const position = parseNonNegInt(fd.get('position'), 0, 999);

		if (!packageId) {
			return fail(400, { action: 'createTemplate', message: 'Paket layanan tidak valid.' });
		}
		if (!title) {
			return fail(400, { action: 'createTemplate', message: 'Judul tugas template wajib diisi.' });
		}
		if (!taskOwnerTypeValues.includes(ownerTypeRaw as TaskOwnerType)) {
			return fail(400, { action: 'createTemplate', message: 'Penanggung jawab tidak valid.' });
		}
		if (!requirementTypeValues.includes(requirementTypeRaw as RequirementType)) {
			return fail(400, { action: 'createTemplate', message: 'Tipe bukti tidak valid.' });
		}
		if (dueOffsetDays === null) {
			return fail(400, {
				action: 'createTemplate',
				message: 'Tenggat (H+hari) harus antara 0 sampai 365.'
			});
		}
		if (position === null) {
			return fail(400, {
				action: 'createTemplate',
				message: 'Posisi urutan harus antara 0 sampai 999.'
			});
		}

		const [pkg] = await db
			.select({ id: servicePackage.id })
			.from(servicePackage)
			.where(eq(servicePackage.id, packageId))
			.limit(1);
		if (!pkg) {
			return fail(404, { action: 'createTemplate', message: 'Paket layanan tidak ditemukan.' });
		}

		await db.insert(packageTaskTemplate).values({
			packageId,
			title,
			ownerType: ownerTypeRaw as TaskOwnerType,
			requirementType: requirementTypeRaw as RequirementType,
			dueOffsetDays,
			position
		});

		return {
			action: 'createTemplate',
			ok: true,
			message: `Template tugas "${title}" berhasil ditambahkan.`
		};
	},

	updateTemplate: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const id = parseIntId(fd.get('id'));
		const title = parseString(fd, 'title', { maxLen: 200 });
		const ownerTypeRaw = parseString(fd, 'ownerType');
		const requirementTypeRaw = parseString(fd, 'requirementType');
		const dueOffsetDays = parseNonNegInt(fd.get('dueOffsetDays'), 0, 365);
		const position = parseNonNegInt(fd.get('position'), 0, 999);

		if (!id) {
			return fail(400, { action: 'updateTemplate', message: 'ID template tidak valid.' });
		}
		if (!title) {
			return fail(400, { action: 'updateTemplate', message: 'Judul tugas template wajib diisi.' });
		}
		if (!taskOwnerTypeValues.includes(ownerTypeRaw as TaskOwnerType)) {
			return fail(400, { action: 'updateTemplate', message: 'Penanggung jawab tidak valid.' });
		}
		if (!requirementTypeValues.includes(requirementTypeRaw as RequirementType)) {
			return fail(400, { action: 'updateTemplate', message: 'Tipe bukti tidak valid.' });
		}
		if (dueOffsetDays === null) {
			return fail(400, {
				action: 'updateTemplate',
				message: 'Tenggat (H+hari) harus antara 0 sampai 365.'
			});
		}
		if (position === null) {
			return fail(400, {
				action: 'updateTemplate',
				message: 'Posisi urutan harus antara 0 sampai 999.'
			});
		}

		const [res] = await db
			.update(packageTaskTemplate)
			.set({
				title,
				ownerType: ownerTypeRaw as TaskOwnerType,
				requirementType: requirementTypeRaw as RequirementType,
				dueOffsetDays,
				position
			})
			.where(eq(packageTaskTemplate.id, id));
		if (res.affectedRows === 0) {
			return fail(404, { action: 'updateTemplate', message: 'Template tugas tidak ditemukan.' });
		}

		return {
			action: 'updateTemplate',
			ok: true,
			message: `Template tugas "${title}" berhasil diperbarui.`
		};
	},

	deleteTemplate: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();
		const id = parseIntId(fd.get('id'));
		if (!id) {
			return fail(400, { action: 'deleteTemplate', message: 'ID template tidak valid.' });
		}

		const [existing] = await db
			.select({ id: packageTaskTemplate.id, title: packageTaskTemplate.title })
			.from(packageTaskTemplate)
			.where(eq(packageTaskTemplate.id, id))
			.limit(1);
		if (!existing) {
			return fail(404, { action: 'deleteTemplate', message: 'Template tugas tidak ditemukan.' });
		}

		await db.delete(packageTaskTemplate).where(eq(packageTaskTemplate.id, id));

		return {
			action: 'deleteTemplate',
			ok: true,
			message: `Template tugas "${existing.title}" berhasil dihapus.`
		};
	},

	updateSlaPolicy: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const id = parseIntId(fd.get('id'));
		const name = parseString(fd, 'name', { maxLen: 120 });
		const handoffReviewHours = parseNonNegInt(fd.get('handoffReviewHours'), 1, 720);
		const onboardingTargetDays = parseNonNegInt(fd.get('onboardingTargetDays'), 1, 365);
		const clientDueGraceDays = parseNonNegInt(fd.get('clientDueGraceDays'), 0, 90);
		const renewalWindowDays = parseNonNegInt(fd.get('renewalWindowDays'), 1, 365);
		const inactivityHealthDays = parseNonNegInt(fd.get('inactivityHealthDays'), 1, 365);

		if (!name) {
			return fail(400, { action: 'updateSlaPolicy', message: 'Nama kebijakan SLA wajib diisi.' });
		}
		if (handoffReviewHours === null) {
			return fail(400, {
				action: 'updateSlaPolicy',
				message: 'Batas review handoff harus antara 1 sampai 720 jam.'
			});
		}
		if (onboardingTargetDays === null) {
			return fail(400, {
				action: 'updateSlaPolicy',
				message: 'Target onboarding harus antara 1 sampai 365 hari.'
			});
		}
		if (clientDueGraceDays === null) {
			return fail(400, {
				action: 'updateSlaPolicy',
				message: 'Masa tenggang klien harus antara 0 sampai 90 hari.'
			});
		}
		if (renewalWindowDays === null) {
			return fail(400, {
				action: 'updateSlaPolicy',
				message: 'Jendela auto-renewal harus antara 1 sampai 365 hari.'
			});
		}
		if (inactivityHealthDays === null) {
			return fail(400, {
				action: 'updateSlaPolicy',
				message: 'Batas inaktivitas health radar harus antara 1 sampai 365 hari.'
			});
		}

		if (id) {
			await db.transaction(async (tx) => {
				const [existing] = await tx
					.select({ id: slaPolicy.id })
					.from(slaPolicy)
					.where(eq(slaPolicy.id, id))
					.limit(1);
				if (existing) {
					await tx.update(slaPolicy).set({ isActive: false }).where(ne(slaPolicy.id, id));
					await tx
						.update(slaPolicy)
						.set({
							name,
							handoffReviewHours,
							onboardingTargetDays,
							clientDueGraceDays,
							renewalWindowDays,
							inactivityHealthDays,
							isActive: true
						})
						.where(eq(slaPolicy.id, id));
				} else {
					await tx.update(slaPolicy).set({ isActive: false });
					await tx.insert(slaPolicy).values({
						name,
						handoffReviewHours,
						onboardingTargetDays,
						clientDueGraceDays,
						renewalWindowDays,
						inactivityHealthDays,
						isActive: true
					});
				}
			});
		} else {
			await db.transaction(async (tx) => {
				await tx.update(slaPolicy).set({ isActive: false });
				await tx.insert(slaPolicy).values({
					name,
					handoffReviewHours,
					onboardingTargetDays,
					clientDueGraceDays,
					renewalWindowDays,
					inactivityHealthDays,
					isActive: true
				});
			});
		}

		return {
			action: 'updateSlaPolicy',
			ok: true,
			message: `Kebijakan SLA "${name}" berhasil disimpan dan diaktifkan.`
		};
	},

	updateUserRole: async (event) => {
		requireRole(event, ['admin']);
		const fd = await event.request.formData();

		const userId = parseString(fd, 'userId', { maxLen: 64 });
		const roleRaw = parseString(fd, 'role');

		if (!userId) {
			return fail(400, { action: 'updateUserRole', message: 'ID pengguna tidak valid.' });
		}
		if (!userRoleValues.includes(roleRaw as UserRole)) {
			return fail(400, { action: 'updateUserRole', message: 'Peran yang dipilih tidak valid.' });
		}
		const nextRole = roleRaw as UserRole;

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
				message: `Peran "${target.name}" berhasil diperbarui menjadi ${nextRole === 'admin' ? 'Admin Ops' : nextRole === 'am' ? 'Account Manager' : 'Sales'}.`
			};
		});

		if (outcome.status !== 200) {
			return fail(outcome.status, {
				action: 'updateUserRole',
				message: outcome.message
			});
		}

		return {
			action: 'updateUserRole',
			ok: true,
			message: outcome.message
		};
	}
};
