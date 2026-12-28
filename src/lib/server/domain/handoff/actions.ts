import type { RequestEvent } from '@sveltejs/kit';
import { and, eq, inArray, ne } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { getErrorMessage, isDuplicateEntryError } from '#lib/server/db/errors.ts';
import { db } from '#lib/server/db/index.ts';
import {
	contact,
	deal,
	dealStakeholder,
	handoffBrief,
	pipelineStage,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { actionFail, isOneOf, parseIntId, parseString } from '#lib/server/forms.ts';
import { stakeholderRoleValues } from '#lib/shared/enums.ts';
import {
	approveHandoffBrief,
	ensureHandoffBriefForClosedWon,
	requestHandoffClarification
} from './rules.ts';

async function resolveBriefForSalesEdit(formData: FormData) {
	const briefId = parseIntId(formData.get('briefId'));
	const dealId = parseIntId(formData.get('dealId'));

	if (briefId !== null) {
		const [existing] = await db
			.select()
			.from(handoffBrief)
			.where(eq(handoffBrief.id, briefId))
			.limit(1);
		if (existing) return existing;
	}

	if (dealId !== null) {
		const [dealRow] = await db
			.select({ id: deal.id, isClosedWon: pipelineStage.isClosedWon })
			.from(deal)
			.innerJoin(pipelineStage, eq(deal.stageId, pipelineStage.id))
			.where(eq(deal.id, dealId))
			.limit(1);
		if (!dealRow || !dealRow.isClosedWon) return null;
		return ensureHandoffBriefForClosedWon(dealId);
	}

	return null;
}

export async function saveOrSubmitBriefAction(event: RequestEvent, mode: 'draft' | 'submit') {
	const currentUser = requireRole(event, ['sales', 'admin']);
	const formData = await event.request.formData();

	const brief = await resolveBriefForSalesEdit(formData);
	if (!brief) {
		return actionFail(404, 'Handoff brief atau deal Closed-Won tidak ditemukan.');
	}

	if (brief.status === 'approved') {
		return actionFail(
			409,
			mode === 'submit'
				? 'Brief yang sudah disetujui tidak dapat diajukan ulang.'
				: 'Brief yang sudah disetujui tidak dapat diubah lagi.'
		);
	}

	if (brief.status === 'submitted') {
		return actionFail(
			409,
			mode === 'submit'
				? 'Brief sudah diajukan dan sedang menunggu review Account Manager.'
				: 'Brief sedang menunggu review Account Manager dan tidak dapat diubah sementara.'
		);
	}

	const rawPackageId = parseString(formData, 'packageId');
	const promisedDeliverables = parseString(formData, 'promisedDeliverables', { maxLen: 5000 });
	const specialDiscounts = parseString(formData, 'specialDiscounts', { maxLen: 2000 }) || null;
	const deadlinesSummary = parseString(formData, 'deadlinesSummary', { maxLen: 2000 }) || null;
	const constraintsNotes = parseString(formData, 'constraintsNotes', { maxLen: 5000 }) || null;

	let packageId: number | null = null;
	if (rawPackageId !== '') {
		packageId = parseIntId(rawPackageId);
		if (packageId === null) {
			return actionFail(400, 'Paket layanan yang dipilih tidak valid.');
		}
	}

	if (mode === 'submit' && (packageId === null || !promisedDeliverables)) {
		return actionFail(
			400,
			'Lengkapi paket layanan dan deliverables wajib sebelum mengajukan review.'
		);
	}

	if (packageId !== null) {
		const [servicePackageRow] = await db
			.select({ id: servicePackage.id })
			.from(servicePackage)
			.where(eq(servicePackage.id, packageId))
			.limit(1);
		if (!servicePackageRow) {
			return actionFail(400, 'Paket layanan yang dipilih tidak ditemukan.');
		}
	}

	const [updated] = await db
		.update(handoffBrief)
		.set({
			packageId,
			promisedDeliverables,
			specialDiscounts,
			deadlinesSummary,
			constraintsNotes,
			...(mode === 'submit'
				? { status: 'submitted' as const, submittedBy: currentUser.id, submittedAt: new Date() }
				: {})
		})
		.where(
			and(
				eq(handoffBrief.id, brief.id),
				ne(handoffBrief.status, 'approved'),
				ne(handoffBrief.status, 'submitted')
			)
		);

	if (updated.affectedRows !== 1) {
		return actionFail(
			409,
			'Status handoff brief sudah berubah. Muat ulang halaman untuk melanjutkan.'
		);
	}

	return {
		message:
			mode === 'submit'
				? 'Handoff brief diajukan dan siap ditinjau Account Manager.'
				: 'Draf handoff brief berhasil disimpan.'
	};
}

export async function approveBriefAction(event: RequestEvent) {
	const currentUser = requireRole(event, ['am', 'admin']);
	const formData = await event.request.formData();

	const briefId = parseIntId(formData.get('briefId'));
	const accountManagerId = parseString(formData, 'accountManagerId', { maxLen: 64 });

	if (briefId === null) {
		return actionFail(400, 'ID handoff brief tidak valid.');
	}
	if (!accountManagerId) {
		return actionFail(400, 'Pilih Account Manager sebelum mengaktifkan akun klien.');
	}

	const [manager] = await db
		.select({ id: user.id })
		.from(user)
		.where(and(eq(user.id, accountManagerId), inArray(user.role, ['am', 'admin'])))
		.limit(1);
	if (!manager) {
		return actionFail(400, 'Account Manager harus berasal dari tim AM atau Admin Ops.');
	}

	try {
		const result = await approveHandoffBrief({
			briefId,
			reviewerId: currentUser.id,
			accountManagerId: manager.id
		});
		return {
			accountId: result.accountId,
			portalToken: result.portalToken,
			message: 'Handoff brief diterima. Akun klien, tugas onboarding, dan portal siap digunakan.'
		};
	} catch (error) {
		return actionFail(409, getErrorMessage(error, 'Gagal menyetujui handoff brief.'));
	}
}

export async function requestClarificationAction(event: RequestEvent) {
	const currentUser = requireRole(event, ['am', 'admin']);
	const formData = await event.request.formData();

	const briefId = parseIntId(formData.get('briefId'));
	const reason = parseString(formData, 'reason', { maxLen: 2000 });

	if (briefId === null) {
		return actionFail(400, 'ID handoff brief tidak valid.');
	}
	if (!reason) {
		return actionFail(400, 'Jelaskan poin yang perlu diklarifikasi oleh tim Sales.');
	}

	try {
		await requestHandoffClarification({
			briefId,
			reviewerId: currentUser.id,
			reason
		});
		return {
			message: 'Permintaan klarifikasi berhasil dikirim kembali ke tim Sales.'
		};
	} catch (error) {
		return actionFail(409, getErrorMessage(error, 'Gagal mengirim permintaan klarifikasi.'));
	}
}

export async function addStakeholderAction(event: RequestEvent) {
	requireRole(event, ['sales', 'admin']);
	const formData = await event.request.formData();

	const dealId = parseIntId(formData.get('dealId'));
	const contactId = parseIntId(formData.get('contactId'));
	const rawRoleType = parseString(formData, 'roleType');
	const notes = parseString(formData, 'notes', { maxLen: 1000 }) || null;

	if (dealId === null) {
		return actionFail(400, 'ID deal tidak valid.');
	}
	if (contactId === null || !isOneOf(rawRoleType, stakeholderRoleValues)) {
		return actionFail(400, 'Lengkapi kontak dan peran stakeholder.');
	}

	const [dealRow] = await db
		.select({
			id: deal.id,
			organizationId: deal.organizationId,
			briefStatus: handoffBrief.status
		})
		.from(deal)
		.leftJoin(handoffBrief, eq(handoffBrief.dealId, deal.id))
		.where(eq(deal.id, dealId))
		.limit(1);

	if (!dealRow) {
		return actionFail(404, 'Deal tidak ditemukan.');
	}
	if (dealRow.briefStatus === 'approved') {
		return actionFail(409, 'Stakeholder tidak dapat diubah setelah handoff brief disetujui.');
	}

	const [contactRow] = await db
		.select({ id: contact.id })
		.from(contact)
		.where(and(eq(contact.id, contactId), eq(contact.organizationId, dealRow.organizationId)))
		.limit(1);
	if (!contactRow) {
		return actionFail(400, 'Kontak tidak ditemukan pada organisasi klien terkait.');
	}

	try {
		await db.insert(dealStakeholder).values({
			dealId: dealRow.id,
			contactId: contactRow.id,
			roleType: rawRoleType,
			notes
		});
	} catch (error) {
		if (isDuplicateEntryError(error)) {
			return actionFail(409, 'Kontak ini sudah terdaftar sebagai stakeholder pada deal ini.');
		}
		throw error;
	}

	return { message: 'Stakeholder berhasil ditambahkan.' };
}

export async function removeStakeholderAction(event: RequestEvent) {
	requireRole(event, ['sales', 'admin']);
	const formData = await event.request.formData();

	const stakeholderId = parseIntId(formData.get('stakeholderId'));
	const requestedDealId = parseIntId(formData.get('dealId'));

	if (stakeholderId === null) {
		return actionFail(400, 'ID stakeholder tidak valid.');
	}

	const [existing] = await db
		.select({
			id: dealStakeholder.id,
			dealId: dealStakeholder.dealId,
			briefStatus: handoffBrief.status
		})
		.from(dealStakeholder)
		.innerJoin(deal, eq(dealStakeholder.dealId, deal.id))
		.leftJoin(handoffBrief, eq(handoffBrief.dealId, deal.id))
		.where(eq(dealStakeholder.id, stakeholderId))
		.limit(1);

	if (!existing || (requestedDealId !== null && existing.dealId !== requestedDealId)) {
		return actionFail(404, 'Data stakeholder tidak ditemukan.');
	}
	if (existing.briefStatus === 'approved') {
		return actionFail(409, 'Stakeholder tidak dapat dihapus setelah handoff brief disetujui.');
	}

	await db.delete(dealStakeholder).where(eq(dealStakeholder.id, existing.id));
	return { message: 'Stakeholder berhasil dihapus.' };
}
