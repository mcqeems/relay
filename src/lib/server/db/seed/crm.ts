import { and, eq } from 'drizzle-orm';
import type {
	HandoffStatus,
	LeadStatus,
	QuoteStatus,
	StakeholderRole
} from '../../../shared/enums.ts';
import * as schema from '../schema.ts';
import type { BaseSeedContext } from './config.ts';
import {
	findOrInsertId,
	mustGet,
	relativeDate,
	relativeDateString,
	type SeedDb
} from './helpers.ts';

type OrganizationSeed = {
	name: string;
	sector: string;
	website: string;
	notes: string;
	contacts: Array<{
		name: string;
		email: string;
		phone: string;
		title: string;
		isDecisionMaker: boolean;
	}>;
	lead: {
		contactName: string;
		contactEmail: string;
		source: string;
		status: LeadStatus;
		notes: string;
	};
};

type DealSeed = {
	key?: string;
	organizationName: string;
	stageSlug: string;
	packageName: string;
	title: string;
	valueIdr: number;
	probability: number;
	expectedCloseOffsetDays?: number;
	isLocked?: boolean;
	closedWonOffsetDays?: number;
	createdOffsetDays: number;
	quote?: {
		title: string;
		amountIdr: number;
		termsSummary: string;
		status: QuoteStatus;
	};
	stakeholders?: Array<{
		contactName: string;
		roleType: StakeholderRole;
		notes?: string;
	}>;
	brief?: {
		status: HandoffStatus;
		promisedDeliverables: string;
		submitted?: boolean;
		reviewed?: boolean;
		specialDiscounts?: string;
		deadlinesSummary?: string;
		constraintsNotes?: string;
		clarificationReason?: string;
		rejectionCount?: number;
		submittedOffsetDays?: number;
		reviewedOffsetDays?: number;
	};
};

const organizationSeeds: readonly OrganizationSeed[] = [
	{
		name: 'PT Nusantara Digital',
		sector: 'Teknologi & SaaS',
		website: 'https://nusantaradigital.example.id',
		notes: 'Klien enterprise dengan kebutuhan implementasi lintas divisi.',
		contacts: [
			{
				name: 'Budi Santoso',
				email: 'budi@nusantaradigital.example.id',
				phone: '0812-1000-2001',
				title: 'Head of Growth',
				isDecisionMaker: true
			},
			{
				name: 'Siti Rahma',
				email: 'siti@nusantaradigital.example.id',
				phone: '0812-1000-2002',
				title: 'Marketing Operations',
				isDecisionMaker: false
			}
		],
		lead: {
			contactName: 'Budi Santoso',
			contactEmail: 'budi@nusantaradigital.example.id',
			source: 'Referral',
			status: 'converted',
			notes: 'Sudah dikonversi menjadi proyek implementasi SaaS.'
		}
	},
	{
		name: 'Kopi Kenangan B2B',
		sector: 'F&B & Retail',
		website: 'https://b2b.kopikenangan.example.id',
		notes: 'Fokus kampanye corporate catering dan distribusi B2B.',
		contacts: [
			{
				name: 'Dimas Wijaya',
				email: 'dimas@kopikenangan.example.id',
				phone: '0813-2200-3301',
				title: 'VP Commercial',
				isDecisionMaker: true
			},
			{
				name: 'Tari Mahendra',
				email: 'tari@kopikenangan.example.id',
				phone: '0813-2200-3302',
				title: 'Brand Manager',
				isDecisionMaker: false
			}
		],
		lead: {
			contactName: 'Dimas Wijaya',
			contactEmail: 'dimas@kopikenangan.example.id',
			source: 'Webinar',
			status: 'converted',
			notes: 'Tertarik paket retainer kampanye B2B.'
		}
	},
	{
		name: 'Sinar Medika Group',
		sector: 'Kesehatan',
		website: 'https://sinarmedika.example.id',
		notes: 'Jaringan klinik membutuhkan penguatan kanal digital dan iklan lokal.',
		contacts: [
			{
				name: 'dr. Hendra Gunawan',
				email: 'hendra@sinarmedika.example.id',
				phone: '0811-4400-5501',
				title: 'Direktur Operasional',
				isDecisionMaker: true
			},
			{
				name: 'Larasati Putri',
				email: 'laras@sinarmedika.example.id',
				phone: '0811-4400-5502',
				title: 'Kepala Humas & Digital',
				isDecisionMaker: false
			}
		],
		lead: {
			contactName: 'dr. Hendra Gunawan',
			contactEmail: 'hendra@sinarmedika.example.id',
			source: 'Inbound Website',
			status: 'converted',
			notes: 'Onboarding terkendala kesiapan aset brand internal.'
		}
	},
	{
		name: 'Karya Kreatif Studio',
		sector: 'Agensi & Media',
		website: 'https://karyakreatif.example.id',
		notes: 'Studio kreatif sedang mengevaluasi retainer kampanye Q3.',
		contacts: [
			{
				name: 'Reno Aditya',
				email: 'reno@karyakreatif.example.id',
				phone: '0815-6600-7701',
				title: 'Founder',
				isDecisionMaker: true
			}
		],
		lead: {
			contactName: 'Reno Aditya',
			contactEmail: 'reno@karyakreatif.example.id',
			source: 'LinkedIn',
			status: 'qualified',
			notes: 'Proposal sudah dikirim, menunggu review anggaran.'
		}
	},
	{
		name: 'Logistik Cepat ID',
		sector: 'Logistik & Supply Chain',
		website: 'https://logistikcepat.example.id',
		notes: 'Perusahaan distribusi nasional dengan kebutuhan workspace CRM.',
		contacts: [
			{
				name: 'Ayu Lestari',
				email: 'ayu@logistikcepat.example.id',
				phone: '0817-8800-9901',
				title: 'Head of Supply Chain',
				isDecisionMaker: true
			},
			{
				name: 'Fajar Nugroho',
				email: 'fajar@logistikcepat.example.id',
				phone: '0817-8800-9902',
				title: 'IT Manager',
				isDecisionMaker: false
			}
		],
		lead: {
			contactName: 'Ayu Lestari',
			contactEmail: 'ayu@logistikcepat.example.id',
			source: 'Event Industri',
			status: 'new',
			notes: 'Prospek baru untuk implementasi CRM nasional.'
		}
	}
];

const dealSeeds: readonly DealSeed[] = [
	{
		organizationName: 'Logistik Cepat ID',
		stageSlug: 'prospek',
		packageName: 'Implementasi SaaS B2B',
		title: 'Implementasi Workspace Logistik Nasional',
		valueIdr: 185_000_000,
		probability: 20,
		expectedCloseOffsetDays: 30,
		createdOffsetDays: -7
	},
	{
		organizationName: 'Karya Kreatif Studio',
		stageSlug: 'negosiasi',
		packageName: 'Retainer Iklan & Sosmed',
		title: 'Retainer Kampanye Q3 Karya Kreatif',
		valueIdr: 96_000_000,
		probability: 60,
		expectedCloseOffsetDays: 14,
		createdOffsetDays: -14,
		quote: {
			title: 'Proposal Retainer 6 Bulan',
			amountIdr: 96_000_000,
			termsSummary: 'Termin bulanan 50% di muka, revisi konten maksimal 2x per batch.',
			status: 'sent'
		}
	},
	{
		organizationName: 'Karya Kreatif Studio',
		stageSlug: 'closed-lost',
		packageName: 'Implementasi SaaS B2B',
		title: 'Pilot Dashboard Analytics 2025',
		valueIdr: 65_000_000,
		probability: 0,
		createdOffsetDays: -45
	},
	{
		organizationName: 'Kopi Kenangan B2B',
		stageSlug: 'closed-won',
		packageName: 'Retainer Iklan & Sosmed',
		title: 'Ekspansi Iklan B2B Jabodetabek',
		valueIdr: 120_000_000,
		probability: 100,
		isLocked: true,
		closedWonOffsetDays: -2,
		createdOffsetDays: -18,
		brief: {
			status: 'draft',
			promisedDeliverables: ''
		}
	},
	{
		organizationName: 'Logistik Cepat ID',
		stageSlug: 'closed-won',
		packageName: 'Retainer Iklan & Sosmed',
		title: 'Audit Funnel & Kampanye Rekrutmen Kurir',
		valueIdr: 75_000_000,
		probability: 100,
		isLocked: true,
		closedWonOffsetDays: -3,
		createdOffsetDays: -21,
		stakeholders: [
			{
				contactName: 'Ayu Lestari',
				roleType: 'decision_maker',
				notes: 'Penyetuju anggaran rekrutmen regional.'
			},
			{
				contactName: 'Fajar Nugroho',
				roleType: 'technical',
				notes: 'PIC pixel tracking dan landing page.'
			}
		],
		brief: {
			status: 'submitted',
			promisedDeliverables: 'Audit funnel, 12 materi iklan Meta/Google, dan dashboard mingguan.',
			specialDiscounts: 'Diskon 5% untuk pembayaran semesteran.',
			deadlinesSummary: 'Kickoff H+2, kampanye aktif H+14.',
			constraintsNotes: 'Seluruh copywriting wajib lolos review tim legal.',
			submitted: true,
			submittedOffsetDays: -1
		}
	},
	{
		organizationName: 'Kopi Kenangan B2B',
		stageSlug: 'closed-won',
		packageName: 'Retainer Iklan & Sosmed',
		title: 'Peluncuran Paket Corporate Catering',
		valueIdr: 84_000_000,
		probability: 100,
		isLocked: true,
		closedWonOffsetDays: -5,
		createdOffsetDays: -24,
		stakeholders: [
			{ contactName: 'Dimas Wijaya', roleType: 'decision_maker' },
			{ contactName: 'Tari Mahendra', roleType: 'daily_operator' }
		],
		brief: {
			status: 'clarification_requested',
			promisedDeliverables:
				'30 konten video pendek, manajemen iklan LinkedIn, dan laporan bulanan.',
			specialDiscounts: 'Gratis 1 sesi fotografi produk.',
			deadlinesSummary: 'Peluncuran kampanye awal bulan depan.',
			constraintsNotes: 'Mengikuti panduan warna resmi B2B.',
			clarificationReason:
				'Mohon pastikan apakah target 30 konten video sudah termasuk biaya talent dan lokasi syuting.',
			rejectionCount: 1,
			submitted: true,
			reviewed: true,
			submittedOffsetDays: -4,
			reviewedOffsetDays: -3
		}
	},
	{
		key: 'nusantara',
		organizationName: 'PT Nusantara Digital',
		stageSlug: 'closed-won',
		packageName: 'Implementasi SaaS B2B',
		title: 'Implementasi SaaS CRM Nusantara',
		valueIdr: 240_000_000,
		probability: 100,
		isLocked: true,
		closedWonOffsetDays: -135,
		createdOffsetDays: -160,
		quote: {
			title: 'Proposal Implementasi & Lisensi 6 Bulan',
			amountIdr: 240_000_000,
			termsSummary: 'Kontrak 6 bulan termasuk migrasi data dan pelatihan 2 sesi.',
			status: 'accepted'
		},
		stakeholders: [
			{
				contactName: 'Budi Santoso',
				roleType: 'decision_maker',
				notes: 'Sponsor eksekutif proyek CRM.'
			},
			{
				contactName: 'Siti Rahma',
				roleType: 'daily_operator',
				notes: 'Admin harian dan PIC onboarding tim.'
			}
		],
		brief: {
			status: 'approved',
			promisedDeliverables:
				'Konfigurasi workspace, migrasi 5.000 kontak, UAT, dan 2 sesi training.',
			specialDiscounts: 'Tidak ada diskon khusus.',
			deadlinesSummary: 'Go-live maksimal 21 hari kerja.',
			constraintsNotes: 'Integrasi SSO mengikuti kebijakan IT internal.',
			submitted: true,
			reviewed: true,
			submittedOffsetDays: -134,
			reviewedOffsetDays: -133
		}
	},
	{
		key: 'sinar',
		organizationName: 'Sinar Medika Group',
		stageSlug: 'closed-won',
		packageName: 'Retainer Iklan & Sosmed',
		title: 'Retainer Digital & Kampanye Klinik',
		valueIdr: 150_000_000,
		probability: 100,
		isLocked: true,
		closedWonOffsetDays: -12,
		createdOffsetDays: -30,
		quote: {
			title: 'Proposal Retainer Digital 6 Bulan',
			amountIdr: 150_000_000,
			termsSummary: 'Kontrak 6 bulan untuk 4 cabang klinik di Jabodetabek.',
			status: 'accepted'
		},
		stakeholders: [
			{
				contactName: 'dr. Hendra Gunawan',
				roleType: 'decision_maker',
				notes: 'Pengambil keputusan utama kontrak.'
			},
			{
				contactName: 'Larasati Putri',
				roleType: 'daily_operator',
				notes: 'PIC komunikasi dan pengiriman aset brand.'
			}
		],
		brief: {
			status: 'approved',
			promisedDeliverables:
				'Strategi kampanye 4 cabang klinik, materi iklan, dan laporan mingguan.',
			specialDiscounts: 'Gratis setup landing page cabang utama.',
			deadlinesSummary: 'Target live kampanye dalam 14 hari.',
			constraintsNotes: 'Klaim medis wajib melalui review dokter penanggung jawab.',
			submitted: true,
			reviewed: true,
			submittedOffsetDays: -11,
			reviewedOffsetDays: -10
		}
	}
];

export type CrmSeedContext = {
	organizationIdByName: Map<string, number>;
	dealIdByKey: Map<string, number>;
};

export async function seedCrmData(db: SeedDb, config: BaseSeedContext): Promise<CrmSeedContext> {
	const organizationIdByName = new Map<string, number>();
	const contactIdByKey = new Map<string, number>();

	for (const organizationSeed of organizationSeeds) {
		const organizationId = await findOrInsertId(
			db,
			schema.organization,
			eq(schema.organization.name, organizationSeed.name),
			{
				name: organizationSeed.name,
				sector: organizationSeed.sector,
				website: organizationSeed.website,
				notes: organizationSeed.notes
			}
		);
		organizationIdByName.set(organizationSeed.name, organizationId);

		for (const contactSeed of organizationSeed.contacts) {
			const contactId = await findOrInsertId(
				db,
				schema.contact,
				and(
					eq(schema.contact.organizationId, organizationId),
					eq(schema.contact.name, contactSeed.name)
				),
				{ organizationId, ...contactSeed }
			);
			contactIdByKey.set(`${organizationSeed.name}:${contactSeed.name}`, contactId);
		}

		await findOrInsertId(
			db,
			schema.lead,
			and(
				eq(schema.lead.companyName, organizationSeed.name),
				eq(schema.lead.contactName, organizationSeed.lead.contactName)
			),
			{
				organizationId,
				ownerId: config.salesUserId,
				companyName: organizationSeed.name,
				...organizationSeed.lead
			}
		);
	}

	const dealIdByKey = new Map<string, number>();

	for (const dealSeed of dealSeeds) {
		const organizationId = mustGet(organizationIdByName, dealSeed.organizationName, 'organization');
		const stageId = mustGet(config.stageIdBySlug, dealSeed.stageSlug, 'stage');
		const packageId = mustGet(config.packageIdByName, dealSeed.packageName, 'package');

		const dealId = await findOrInsertId(
			db,
			schema.deal,
			and(eq(schema.deal.organizationId, organizationId), eq(schema.deal.title, dealSeed.title)),
			{
				organizationId,
				stageId,
				packageId,
				ownerId: config.salesUserId,
				title: dealSeed.title,
				valueIdr: dealSeed.valueIdr,
				probability: dealSeed.probability,
				expectedCloseDate:
					dealSeed.expectedCloseOffsetDays !== undefined
						? relativeDateString(dealSeed.expectedCloseOffsetDays)
						: null,
				isLocked: dealSeed.isLocked ?? false,
				closedWonAt:
					dealSeed.closedWonOffsetDays !== undefined
						? relativeDate(dealSeed.closedWonOffsetDays)
						: null,
				createdAt: relativeDate(dealSeed.createdOffsetDays)
			}
		);

		if (dealSeed.key) {
			dealIdByKey.set(dealSeed.key, dealId);
		}

		if (dealSeed.quote) {
			await findOrInsertId(
				db,
				schema.proposalQuote,
				and(
					eq(schema.proposalQuote.dealId, dealId),
					eq(schema.proposalQuote.title, dealSeed.quote.title)
				),
				{ dealId, ...dealSeed.quote }
			);
		}

		for (const stakeholder of dealSeed.stakeholders ?? []) {
			const contactId = mustGet(
				contactIdByKey,
				`${dealSeed.organizationName}:${stakeholder.contactName}`,
				'contact'
			);
			await findOrInsertId(
				db,
				schema.dealStakeholder,
				and(
					eq(schema.dealStakeholder.dealId, dealId),
					eq(schema.dealStakeholder.contactId, contactId)
				),
				{
					dealId,
					contactId,
					roleType: stakeholder.roleType,
					notes: stakeholder.notes ?? null
				}
			);
		}

		if (dealSeed.brief) {
			await findOrInsertId(db, schema.handoffBrief, eq(schema.handoffBrief.dealId, dealId), {
				dealId,
				packageId,
				status: dealSeed.brief.status,
				promisedDeliverables: dealSeed.brief.promisedDeliverables,
				submittedBy: dealSeed.brief.submitted ? config.salesUserId : null,
				reviewedBy: dealSeed.brief.reviewed ? config.accountManagerUserId : null,
				specialDiscounts: dealSeed.brief.specialDiscounts ?? null,
				deadlinesSummary: dealSeed.brief.deadlinesSummary ?? null,
				constraintsNotes: dealSeed.brief.constraintsNotes ?? null,
				clarificationReason: dealSeed.brief.clarificationReason ?? null,
				rejectionCount: dealSeed.brief.rejectionCount ?? 0,
				submittedAt:
					dealSeed.brief.submittedOffsetDays !== undefined
						? relativeDate(dealSeed.brief.submittedOffsetDays)
						: null,
				reviewedAt:
					dealSeed.brief.reviewedOffsetDays !== undefined
						? relativeDate(dealSeed.brief.reviewedOffsetDays)
						: null
			});
		}
	}

	return { organizationIdByName, dealIdByKey };
}
