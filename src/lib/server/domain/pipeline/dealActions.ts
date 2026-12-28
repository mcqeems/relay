import type { RequestEvent } from '@sveltejs/kit';
import { and, asc, count, eq } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { isForeignKeyConstraintError } from '#lib/server/db/errors.ts';
import { db } from '#lib/server/db/index.ts';
import {
	clientAccount,
	deal,
	organization,
	pipelineStage,
	proposalQuote,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { ensureHandoffBriefForClosedWon } from '#lib/server/domain/handoff/rules.ts';
import {
	actionFail,
	parseBigIntIdr,
	parseBoolean,
	parseIntId,
	parseOptionalId,
	parseOptionalIsoDate,
	parseOptionalUserId,
	parseProbability,
	parseString
} from '#lib/server/forms.ts';
import {
	ALLOWED_PIPELINE_EDIT_ROLES,
	findOrganizationDeal,
	requireOrganizationId
} from './queries.ts';

async function validatePackageAndOwner({
	packageId,
	ownerId
}: {
	packageId: number | null;
	ownerId: string | null;
}): Promise<{ status: number; message: string } | null> {
	if (packageId !== null) {
		const [packageRow] = await db
			.select({ id: servicePackage.id })
			.from(servicePackage)
			.where(eq(servicePackage.id, packageId))
			.limit(1);
		if (!packageRow) {
			return { status: 404, message: 'Paket layanan tidak ditemukan.' };
		}
	}

	if (ownerId !== null) {
		const [ownerRow] = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(user.id, ownerId))
			.limit(1);
		if (!ownerRow) {
			return { status: 400, message: 'Pemilik deal tidak ditemukan.' };
		}
	}

	return null;
}

export async function createDealAction(event: RequestEvent, forcedOrganizationId?: number) {
	const currentUser = requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const formData = await event.request.formData();

	const title = parseString(formData, 'title', { maxLen: 200 });
	const organizationId = forcedOrganizationId ?? parseIntId(formData.get('organizationId'));
	const packageId = parseOptionalId(formData.get('packageId'));
	const rawStageId = parseOptionalId(formData.get('stageId'));
	const ownerId = parseOptionalUserId(formData.get('ownerId')) ?? currentUser.id;
	const valueIdr = parseBigIntIdr(formData.get('valueIdr'));
	const expectedCloseDate = parseOptionalIsoDate(formData.get('expectedCloseDate'));
	const isExpansion = parseBoolean(formData, 'isExpansion');

	if (!title) return actionFail(400, 'Judul deal wajib diisi.');
	if (!organizationId) return actionFail(400, 'Organisasi wajib dipilih.');
	if (packageId === 'invalid') return actionFail(400, 'Paket layanan tidak valid.');
	if (rawStageId === 'invalid') return actionFail(400, 'Tahap pipeline tidak valid.');
	if (valueIdr === null) {
		return actionFail(400, 'Nilai deal harus berupa angka rupiah bulat (>= 0).');
	}
	if (expectedCloseDate === 'invalid') {
		return actionFail(400, 'Format target tanggal closing tidak valid.');
	}

	const [organizationRow] = await db
		.select({ id: organization.id })
		.from(organization)
		.where(eq(organization.id, organizationId))
		.limit(1);
	if (!organizationRow) {
		return actionFail(404, 'Organisasi tidak ditemukan.');
	}

	const referenceError = await validatePackageAndOwner({ packageId, ownerId });
	if (referenceError) {
		return actionFail(referenceError.status, referenceError.message);
	}

	const [targetStage] =
		rawStageId !== null
			? await db.select().from(pipelineStage).where(eq(pipelineStage.id, rawStageId)).limit(1)
			: await db
					.select()
					.from(pipelineStage)
					.where(
						and(
							eq(pipelineStage.isClosedWon, false),
							eq(pipelineStage.isClosedLost, false),
							eq(pipelineStage.requiresQuote, false)
						)
					)
					.orderBy(asc(pipelineStage.position), asc(pipelineStage.id))
					.limit(1);

	if (!targetStage) {
		return actionFail(
			400,
			'Tahap pipeline awal belum tersedia. Pilih tahap yang valid atau hubungi admin.'
		);
	}
	if (targetStage.requiresQuote) {
		return actionFail(
			400,
			`Deal baru tidak dapat langsung dibuat di tahap "${targetStage.name}" karena memerlukan penawaran terlebih dahulu.`
		);
	}
	if (targetStage.isClosedWon) {
		return actionFail(400, 'Deal baru tidak dapat langsung dibuat dengan status Closed-Won.');
	}

	const defaultProbability = targetStage.isClosedLost ? 0 : targetStage.defaultProbability;
	const probability = parseProbability(formData.get('probability'), defaultProbability);
	if (probability === null) {
		return actionFail(400, 'Probabilitas harus berupa bilangan bulat antara 0 sampai 100.');
	}

	const [inserted] = await db.insert(deal).values({
		organizationId,
		stageId: targetStage.id,
		packageId,
		ownerId,
		title,
		valueIdr,
		probability: targetStage.isClosedLost ? 0 : probability,
		expectedCloseDate,
		isLocked: false,
		isExpansion
	});

	return {
		dealId: Number(inserted.insertId),
		organizationId,
		message: `Deal "${title}" berhasil dibuat di tahap ${targetStage.name}.`
	};
}

export async function updateDealAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const dealId = parseIntId(formData.get('dealId'));
	if (!dealId) return actionFail(400, 'ID deal tidak valid.');

	const dealRow = await findOrganizationDeal(organizationId, dealId);
	if (!dealRow) return actionFail(404, 'Deal tidak ditemukan.');
	if (dealRow.isLocked) {
		return actionFail(
			400,
			'Deal yang sudah Closed-Won terkunci. Judul, nilai finansial, dan paket layanan tidak dapat diubah.',
			{ dealId: dealRow.id }
		);
	}

	const title = parseString(formData, 'title', { maxLen: 200 });
	const packageId = parseOptionalId(formData.get('packageId'));
	const ownerId = parseOptionalUserId(formData.get('ownerId'));
	const valueIdr = parseBigIntIdr(formData.get('valueIdr'));
	const probability = parseProbability(formData.get('probability'), dealRow.probability);
	const expectedCloseDate = parseOptionalIsoDate(formData.get('expectedCloseDate'));
	const isExpansion = parseBoolean(formData, 'isExpansion');

	if (!title) return actionFail(400, 'Judul deal wajib diisi.');
	if (packageId === 'invalid') return actionFail(400, 'Paket layanan tidak valid.');
	if (valueIdr === null) {
		return actionFail(400, 'Nilai deal harus berupa angka rupiah bulat (>= 0).');
	}
	if (probability === null) {
		return actionFail(400, 'Probabilitas harus berupa bilangan bulat antara 0 sampai 100.');
	}
	if (expectedCloseDate === 'invalid') {
		return actionFail(400, 'Format target tanggal closing tidak valid.');
	}

	const referenceError = await validatePackageAndOwner({ packageId, ownerId });
	if (referenceError) {
		return actionFail(referenceError.status, referenceError.message);
	}

	const [result] = await db
		.update(deal)
		.set({
			title,
			packageId,
			ownerId,
			valueIdr,
			probability,
			expectedCloseDate,
			isExpansion
		})
		.where(
			and(
				eq(deal.id, dealRow.id),
				eq(deal.organizationId, organizationId),
				eq(deal.isLocked, false)
			)
		);

	if (result.affectedRows !== 1) {
		return actionFail(400, 'Deal tidak dapat diubah karena sudah terkunci.', {
			dealId: dealRow.id
		});
	}

	return {
		dealId: dealRow.id,
		message: `Perubahan deal "${title}" berhasil disimpan.`
	};
}

export async function moveDealAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const dealId = parseIntId(formData.get('dealId'));
	const targetStageId = parseIntId(formData.get('targetStageId'));
	if (!dealId || !targetStageId) {
		return actionFail(400, 'Data deal atau tahap tujuan tidak valid.');
	}

	const outcome = await db.transaction(async (tx) => {
		const dealRow = await findOrganizationDeal(organizationId, dealId, tx);
		if (!dealRow) {
			return { status: 404, message: 'Deal tidak ditemukan.' } as const;
		}
		if (dealRow.isLocked) {
			return {
				status: 400,
				message: 'Deal yang sudah Closed-Won terkunci dan tidak dapat dipindahkan ke tahap lain.',
				extra: { dealId: dealRow.id }
			} as const;
		}

		const [targetStage] = await tx
			.select()
			.from(pipelineStage)
			.where(eq(pipelineStage.id, targetStageId))
			.limit(1);
		if (!targetStage) {
			return { status: 404, message: 'Tahap tujuan tidak ditemukan.' } as const;
		}

		if (dealRow.stageId === targetStage.id) {
			return {
				status: 200,
				data: {
					dealId: dealRow.id,
					message: `Deal sudah berada di tahap ${targetStage.name}.`
				}
			} as const;
		}

		if (targetStage.requiresQuote) {
			const [quoteStats] = await tx
				.select({ total: count(proposalQuote.id) })
				.from(proposalQuote)
				.where(eq(proposalQuote.dealId, dealRow.id));
			if (Number(quoteStats?.total ?? 0) === 0) {
				return {
					status: 400,
					message: `Tahap "${targetStage.name}" memerlukan minimal 1 proposal/penawaran sebelum deal "${dealRow.title}" dapat dipindahkan.`,
					extra: {
						gateBlocked: true,
						dealId: dealRow.id,
						targetStageId: targetStage.id,
						dealTitle: dealRow.title,
						targetStageName: targetStage.name
					}
				} as const;
			}
		}

		const updatePatch = targetStage.isClosedWon
			? {
					stageId: targetStage.id,
					probability: 100,
					isLocked: true,
					closedWonAt: new Date()
				}
			: {
					stageId: targetStage.id,
					probability: targetStage.isClosedLost ? 0 : targetStage.defaultProbability
				};

		const [result] = await tx
			.update(deal)
			.set(updatePatch)
			.where(
				and(
					eq(deal.id, dealRow.id),
					eq(deal.organizationId, organizationId),
					eq(deal.isLocked, false)
				)
			);

		if (result.affectedRows !== 1) {
			return {
				status: 400,
				message: 'Deal sudah terkunci atau berubah. Silakan muat ulang halaman.',
				extra: { dealId: dealRow.id }
			} as const;
		}

		if (targetStage.isClosedWon) {
			await ensureHandoffBriefForClosedWon(dealRow.id, tx);
			return {
				status: 200,
				data: {
					dealId: dealRow.id,
					locked: true,
					message: `Deal "${dealRow.title}" berhasil dipindahkan ke ${targetStage.name}, dikunci otomatis, dan draf handoff brief telah disiapkan.`
				}
			} as const;
		}

		return {
			status: 200,
			data: {
				dealId: dealRow.id,
				message: `Deal "${dealRow.title}" dipindahkan ke tahap ${targetStage.name}.`
			}
		} as const;
	});

	if (outcome.status !== 200) {
		return actionFail(
			outcome.status,
			outcome.message,
			'extra' in outcome ? outcome.extra : undefined
		);
	}
	return outcome.data;
}

export async function deleteDealAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const organizationId = requireOrganizationId(event.params.orgId ?? '');
	const formData = await event.request.formData();

	const dealId = parseIntId(formData.get('dealId'));
	if (!dealId) return actionFail(400, 'ID deal tidak valid.');

	const dealRow = await findOrganizationDeal(organizationId, dealId);
	if (!dealRow) return actionFail(404, 'Deal tidak ditemukan.');
	if (dealRow.isLocked) {
		return actionFail(400, 'Deal yang sudah Closed-Won terkunci dan tidak dapat dihapus.', {
			dealId: dealRow.id
		});
	}

	const [linkedAccount] = await db
		.select({ id: clientAccount.id })
		.from(clientAccount)
		.where(eq(clientAccount.dealId, dealRow.id))
		.limit(1);
	if (linkedAccount) {
		return actionFail(400, 'Deal tidak dapat dihapus karena sudah terhubung dengan akun klien.', {
			dealId: dealRow.id
		});
	}

	try {
		const [result] = await db
			.delete(deal)
			.where(
				and(
					eq(deal.id, dealRow.id),
					eq(deal.organizationId, organizationId),
					eq(deal.isLocked, false)
				)
			);
		if (result.affectedRows !== 1) {
			return actionFail(400, 'Deal tidak dapat dihapus karena sudah terkunci.', {
				dealId: dealRow.id
			});
		}
	} catch (error) {
		if (isForeignKeyConstraintError(error)) {
			return actionFail(400, 'Deal tidak dapat dihapus karena masih dirujuk oleh data lain.', {
				dealId: dealRow.id
			});
		}
		throw error;
	}

	return {
		message: `Deal "${dealRow.title}" berhasil dihapus.`
	};
}
