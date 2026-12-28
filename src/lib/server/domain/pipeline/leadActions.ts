import type { RequestEvent } from '@sveltejs/kit';
import { and, eq, ne, sql } from 'drizzle-orm';
import { requireRole } from '#lib/server/authz.ts';
import { DomainRuleError } from '#lib/server/db/errors.ts';
import { db } from '#lib/server/db/index.ts';
import {
	contact,
	deal,
	dealStakeholder,
	lead,
	organization,
	servicePackage,
	user
} from '#lib/server/db/schema.ts';
import { findFirstOpenStage } from '#lib/server/domain/expansion.ts';
import {
	EMAIL_PATTERN,
	actionFail,
	isOneOf,
	parseBigIntIdr,
	parseBoolean,
	parseIntId,
	parseOptionalId,
	parseOptionalUserId,
	parseString
} from '#lib/server/forms.ts';
import { ALLOWED_PIPELINE_EDIT_ROLES } from './queries.ts';

const EDITABLE_LEAD_STATUSES = ['new', 'qualified', 'disqualified'] as const;

export async function createLeadAction(event: RequestEvent) {
	const currentUser = requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const formData = await event.request.formData();

	const companyName = parseString(formData, 'companyName', { maxLen: 200 });
	const contactName = parseString(formData, 'contactName', { maxLen: 160 });
	const contactEmail = parseString(formData, 'contactEmail', { maxLen: 255 }) || null;
	const source = parseString(formData, 'source', { maxLen: 100 }) || null;
	const notes = parseString(formData, 'notes', { maxLen: 2000 }) || null;
	const organizationId = parseOptionalId(formData.get('organizationId'));
	const ownerId = parseOptionalUserId(formData.get('ownerId')) ?? currentUser.id;

	if (!companyName) return actionFail(400, 'Nama perusahaan prospek wajib diisi.');
	if (!contactName) return actionFail(400, 'Nama kontak prospek wajib diisi.');
	if (contactEmail && !EMAIL_PATTERN.test(contactEmail)) {
		return actionFail(400, 'Format email kontak tidak valid.');
	}
	if (organizationId === 'invalid') return actionFail(400, 'Organisasi tidak valid.');

	if (organizationId !== null) {
		const [organizationRow] = await db
			.select({ id: organization.id })
			.from(organization)
			.where(eq(organization.id, organizationId))
			.limit(1);
		if (!organizationRow) {
			return actionFail(404, 'Organisasi tidak ditemukan.');
		}
	}

	const [ownerRow] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.id, ownerId))
		.limit(1);
	if (!ownerRow) {
		return actionFail(400, 'Pemilik prospek tidak ditemukan.');
	}

	await db.insert(lead).values({
		organizationId,
		ownerId,
		companyName,
		contactName,
		contactEmail,
		source,
		status: 'new',
		notes
	});

	return {
		message: `Prospek "${companyName}" berhasil ditambahkan.`
	};
}

export async function updateLeadStatusAction(event: RequestEvent) {
	requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const formData = await event.request.formData();

	const leadId = parseIntId(formData.get('leadId'));
	const rawStatus = parseString(formData, 'status');
	const status = isOneOf(rawStatus, EDITABLE_LEAD_STATUSES) ? rawStatus : null;
	if (!leadId || !status) {
		return actionFail(400, 'ID atau status prospek tidak valid.');
	}

	const [leadRow] = await db
		.select({ id: lead.id, status: lead.status })
		.from(lead)
		.where(eq(lead.id, leadId))
		.limit(1);
	if (!leadRow) return actionFail(404, 'Prospek tidak ditemukan.');
	if (leadRow.status === 'converted') {
		return actionFail(400, 'Prospek yang sudah dikonversi tidak dapat diubah statusnya.');
	}

	await db
		.update(lead)
		.set({ status })
		.where(and(eq(lead.id, leadRow.id), ne(lead.status, 'converted')));

	return {
		message: 'Status prospek berhasil diperbarui.'
	};
}

export async function convertLeadAction(event: RequestEvent) {
	const currentUser = requireRole(event, ALLOWED_PIPELINE_EDIT_ROLES);
	const formData = await event.request.formData();

	const leadId = parseIntId(formData.get('leadId'));
	const shouldCreateDeal = parseBoolean(formData, 'createDeal');
	const dealTitleInput = parseString(formData, 'dealTitle', { maxLen: 200 });
	const rawValueIdr = formData.get('valueIdr');
	const valueIdr =
		typeof rawValueIdr === 'string' && rawValueIdr.trim() ? parseBigIntIdr(rawValueIdr) : 0;
	const packageId = parseOptionalId(formData.get('packageId'));

	if (!leadId) return actionFail(400, 'ID prospek tidak valid.');
	if (valueIdr === null) {
		return actionFail(400, 'Estimasi nilai deal harus berupa angka rupiah bulat (>= 0).');
	}
	if (packageId === 'invalid') return actionFail(400, 'Paket layanan tidak valid.');

	try {
		const outcome = await db.transaction(async (tx) => {
			const [leadRow] = await tx.select().from(lead).where(eq(lead.id, leadId)).limit(1);
			if (!leadRow) throw new DomainRuleError(404, 'Prospek tidak ditemukan.');
			if (leadRow.status === 'converted') {
				throw new DomainRuleError(400, 'Prospek ini sudah pernah dikonversi.');
			}
			if (leadRow.status === 'disqualified') {
				throw new DomainRuleError(400, 'Prospek yang didiskualifikasi tidak dapat dikonversi.');
			}

			if (shouldCreateDeal && packageId !== null) {
				const [packageRow] = await tx
					.select({ id: servicePackage.id })
					.from(servicePackage)
					.where(eq(servicePackage.id, packageId))
					.limit(1);
				if (!packageRow) {
					throw new DomainRuleError(404, 'Paket layanan yang dipilih tidak ditemukan.');
				}
			}

			let organizationId: number | null = null;
			if (leadRow.organizationId !== null) {
				const [linkedOrg] = await tx
					.select({ id: organization.id })
					.from(organization)
					.where(eq(organization.id, leadRow.organizationId))
					.limit(1);
				if (linkedOrg) organizationId = linkedOrg.id;
			}
			if (organizationId === null) {
				const [matchedOrg] = await tx
					.select({ id: organization.id })
					.from(organization)
					.where(sql`LOWER(${organization.name}) = LOWER(${leadRow.companyName})`)
					.limit(1);
				if (matchedOrg) {
					organizationId = matchedOrg.id;
				} else {
					const [createdOrg] = await tx.insert(organization).values({
						name: leadRow.companyName,
						notes: leadRow.notes
					});
					organizationId = Number(createdOrg.insertId);
				}
			}

			let contactId: number | null = null;
			if (leadRow.contactEmail) {
				const [matchedByEmail] = await tx
					.select({ id: contact.id })
					.from(contact)
					.where(
						and(
							eq(contact.organizationId, organizationId),
							sql`LOWER(${contact.email}) = LOWER(${leadRow.contactEmail})`
						)
					)
					.limit(1);
				if (matchedByEmail) contactId = matchedByEmail.id;
			}
			if (contactId === null) {
				const [matchedByName] = await tx
					.select({ id: contact.id })
					.from(contact)
					.where(
						and(
							eq(contact.organizationId, organizationId),
							sql`LOWER(${contact.name}) = LOWER(${leadRow.contactName})`
						)
					)
					.limit(1);
				if (matchedByName) contactId = matchedByName.id;
			}
			if (contactId === null) {
				const [createdContact] = await tx.insert(contact).values({
					organizationId,
					name: leadRow.contactName,
					email: leadRow.contactEmail,
					isDecisionMaker: true
				});
				contactId = Number(createdContact.insertId);
			}

			let createdDealId: number | null = null;
			if (shouldCreateDeal) {
				const openStage = await findFirstOpenStage(tx, { preferNoQuoteRequired: true });
				if (!openStage) {
					throw new DomainRuleError(400, 'Tahap pipeline terbuka belum dikonfigurasi.');
				}

				const resolvedTitle = (dealTitleInput || `Deal — ${leadRow.companyName}`).slice(0, 200);
				const [dealResult] = await tx.insert(deal).values({
					organizationId,
					stageId: openStage.id,
					packageId,
					ownerId: leadRow.ownerId ?? currentUser.id,
					title: resolvedTitle,
					valueIdr,
					probability: openStage.defaultProbability,
					isLocked: false,
					isExpansion: false
				});
				createdDealId = Number(dealResult.insertId);

				await tx.insert(dealStakeholder).values({
					dealId: createdDealId,
					contactId,
					roleType: 'decision_maker'
				});
			}

			const [leadUpdate] = await tx
				.update(lead)
				.set({ status: 'converted', organizationId })
				.where(and(eq(lead.id, leadRow.id), ne(lead.status, 'converted')));
			if (leadUpdate.affectedRows !== 1) {
				throw new DomainRuleError(400, 'Status prospek sudah berubah. Silakan muat ulang halaman.');
			}

			return {
				organizationId,
				contactId,
				dealId: createdDealId,
				companyName: leadRow.companyName
			};
		});

		return {
			organizationId: outcome.organizationId,
			contactId: outcome.contactId,
			dealId: outcome.dealId ?? undefined,
			message: outcome.dealId
				? `Prospek "${outcome.companyName}" berhasil dikonversi menjadi organisasi, kontak, dan deal baru.`
				: `Prospek "${outcome.companyName}" berhasil dikonversi menjadi organisasi dan kontak.`
		};
	} catch (error) {
		if (error instanceof DomainRuleError) {
			return actionFail(error.status, error.message);
		}
		throw error;
	}
}
