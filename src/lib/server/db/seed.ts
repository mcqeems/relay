import { randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema.ts';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
	throw new Error('DATABASE_URL is not set');
}

const DAY_MS = 86_400_000;
const DEMO_PASSWORD = 'Password123!';

function relativeDate(daysFromNow: number): Date {
	return new Date(Date.now() + daysFromNow * DAY_MS);
}

function relativeDateString(daysFromNow: number): string {
	return relativeDate(daysFromNow).toISOString().slice(0, 10);
}

const pool = mysql.createPool(databaseUrl);
const db = drizzle(pool, { schema, mode: 'default' });

try {
	// 1. Demo users (better-auth credential accounts).
	const demoUsers: Array<{
		name: string;
		email: string;
		role: schema.UserRole;
	}> = [
		{ name: 'Admin RELAY', email: 'admin@relay.local', role: 'admin' },
		{ name: 'Raka Pratama', email: 'sales@relay.local', role: 'sales' },
		{ name: 'Nadia Kusuma', email: 'am@relay.local', role: 'am' }
	];

	const passwordHash = await hashPassword(DEMO_PASSWORD);
	const userIdByEmail = new Map<string, string>();

	for (const u of demoUsers) {
		const [existingUser] = await db
			.select()
			.from(schema.user)
			.where(eq(schema.user.email, u.email))
			.limit(1);

		let userId: string;
		if (existingUser) {
			userId = existingUser.id;
		} else {
			userId = randomUUID();
			await db.insert(schema.user).values({
				id: userId,
				name: u.name,
				email: u.email,
				emailVerified: true,
				role: u.role
			});
		}

		const [existingAccount] = await db
			.select({ id: schema.account.id })
			.from(schema.account)
			.where(and(eq(schema.account.userId, userId), eq(schema.account.providerId, 'credential')))
			.limit(1);
		if (!existingAccount) {
			await db.insert(schema.account).values({
				id: randomUUID(),
				accountId: userId,
				providerId: 'credential',
				userId,
				password: passwordHash
			});
		}

		userIdByEmail.set(u.email, userId);
	}

	const salesId = userIdByEmail.get('sales@relay.local')!;
	const amId = userIdByEmail.get('am@relay.local')!;

	// 2. Pipeline stages.
	const stageSeeds = [
		{
			name: 'Prospek',
			slug: 'prospek',
			position: 1,
			requiresQuote: false,
			isClosedWon: false,
			isClosedLost: false,
			defaultProbability: 20
		},
		{
			name: 'Negosiasi',
			slug: 'negosiasi',
			position: 2,
			requiresQuote: true,
			isClosedWon: false,
			isClosedLost: false,
			defaultProbability: 60
		},
		{
			name: 'Closed-Won',
			slug: 'closed-won',
			position: 3,
			requiresQuote: false,
			isClosedWon: true,
			isClosedLost: false,
			defaultProbability: 100
		},
		{
			name: 'Closed-Lost',
			slug: 'closed-lost',
			position: 4,
			requiresQuote: false,
			isClosedWon: false,
			isClosedLost: true,
			defaultProbability: 0
		}
	];

	const stageIdBySlug = new Map<string, number>();
	for (const s of stageSeeds) {
		const [existing] = await db
			.select({ id: schema.pipelineStage.id })
			.from(schema.pipelineStage)
			.where(eq(schema.pipelineStage.slug, s.slug))
			.limit(1);
		if (existing) {
			stageIdBySlug.set(s.slug, existing.id);
		} else {
			const [res] = await db.insert(schema.pipelineStage).values(s);
			stageIdBySlug.set(s.slug, Number(res.insertId));
		}
	}

	// 3. Service packages & task templates.
	const packageSeeds: Array<{
		name: string;
		description: string;
		defaultSlaDays: number;
		templates: Array<{
			title: string;
			ownerType: 'internal' | 'client';
			requirementType: 'link' | 'form' | 'approval' | 'none';
			dueOffsetDays: number;
			position: number;
		}>;
	}> = [
		{
			name: 'Retainer Iklan & Sosmed',
			description:
				'Pengelolaan kampanye iklan berbayar, kalender konten, dan laporan performa bulanan.',
			defaultSlaDays: 14,
			templates: [
				{
					title: 'Kickoff internal & audit brief klien',
					ownerType: 'internal',
					requirementType: 'none',
					dueOffsetDays: 1,
					position: 1
				},
				{
					title: 'Kirim tautan Brand Guide & aset visual',
					ownerType: 'client',
					requirementType: 'link',
					dueOffsetDays: 3,
					position: 2
				},
				{
					title: 'Isi formulir akses akun Meta & Google Ads',
					ownerType: 'client',
					requirementType: 'form',
					dueOffsetDays: 4,
					position: 3
				},
				{
					title: 'Siapkan struktur kampanye & kalender konten',
					ownerType: 'internal',
					requirementType: 'none',
					dueOffsetDays: 8,
					position: 4
				},
				{
					title: 'Persetujuan strategi konten bulan pertama',
					ownerType: 'client',
					requirementType: 'approval',
					dueOffsetDays: 11,
					position: 5
				}
			]
		},
		{
			name: 'Implementasi SaaS B2B',
			description:
				'Konfigurasi workspace, migrasi data awal, integrasi akses tim, dan pelatihan operasional.',
			defaultSlaDays: 21,
			templates: [
				{
					title: 'Provisioning environment & konfigurasi dasar',
					ownerType: 'internal',
					requirementType: 'none',
					dueOffsetDays: 2,
					position: 1
				},
				{
					title: 'Kirim tautan dokumentasi API & skema data',
					ownerType: 'client',
					requirementType: 'link',
					dueOffsetDays: 5,
					position: 2
				},
				{
					title: 'Lengkapi formulir daftar pengguna & peran tim',
					ownerType: 'client',
					requirementType: 'form',
					dueOffsetDays: 7,
					position: 3
				},
				{
					title: 'Migrasi data uji coba & UAT internal',
					ownerType: 'internal',
					requirementType: 'none',
					dueOffsetDays: 14,
					position: 4
				},
				{
					title: 'Persetujuan go-live & berita acara UAT',
					ownerType: 'client',
					requirementType: 'approval',
					dueOffsetDays: 19,
					position: 5
				}
			]
		}
	];

	const packageIdByName = new Map<string, number>();
	for (const pkg of packageSeeds) {
		const [existingPkg] = await db
			.select({ id: schema.servicePackage.id })
			.from(schema.servicePackage)
			.where(eq(schema.servicePackage.name, pkg.name))
			.limit(1);
		let packageId: number;
		if (existingPkg) {
			packageId = existingPkg.id;
		} else {
			const [res] = await db.insert(schema.servicePackage).values({
				name: pkg.name,
				description: pkg.description,
				defaultSlaDays: pkg.defaultSlaDays
			});
			packageId = Number(res.insertId);
		}
		packageIdByName.set(pkg.name, packageId);

		for (const tpl of pkg.templates) {
			const [existingTpl] = await db
				.select({ id: schema.packageTaskTemplate.id })
				.from(schema.packageTaskTemplate)
				.where(
					and(
						eq(schema.packageTaskTemplate.packageId, packageId),
						eq(schema.packageTaskTemplate.title, tpl.title)
					)
				)
				.limit(1);
			if (!existingTpl) {
				await db.insert(schema.packageTaskTemplate).values({ packageId, ...tpl });
			}
		}
	}

	const pkgRetainerId = packageIdByName.get('Retainer Iklan & Sosmed')!;
	const pkgSaasId = packageIdByName.get('Implementasi SaaS B2B')!;

	// 4. Active SLA policy.
	const [existingPolicy] = await db
		.select({ id: schema.slaPolicy.id })
		.from(schema.slaPolicy)
		.where(eq(schema.slaPolicy.name, 'Standar RELAY'))
		.limit(1);
	if (!existingPolicy) {
		await db.insert(schema.slaPolicy).values({
			name: 'Standar RELAY',
			handoffReviewHours: 24,
			onboardingTargetDays: 14,
			clientDueGraceDays: 0,
			renewalWindowDays: 60,
			inactivityHealthDays: 14,
			isActive: true
		});
	}

	// 5. Organizations, contacts, and leads.
	const orgSeeds = [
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
				status: 'converted' as const,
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
				status: 'converted' as const,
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
				status: 'converted' as const,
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
				status: 'qualified' as const,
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
				status: 'new' as const,
				notes: 'Prospek baru untuk implementasi CRM nasional.'
			}
		}
	];

	const orgIdByName = new Map<string, number>();
	const contactIdByKey = new Map<string, number>();

	for (const org of orgSeeds) {
		const [existingOrg] = await db
			.select({ id: schema.organization.id })
			.from(schema.organization)
			.where(eq(schema.organization.name, org.name))
			.limit(1);
		let orgId: number;
		if (existingOrg) {
			orgId = existingOrg.id;
		} else {
			const [res] = await db.insert(schema.organization).values({
				name: org.name,
				sector: org.sector,
				website: org.website,
				notes: org.notes
			});
			orgId = Number(res.insertId);
		}
		orgIdByName.set(org.name, orgId);

		for (const c of org.contacts) {
			const [existingContact] = await db
				.select({ id: schema.contact.id })
				.from(schema.contact)
				.where(and(eq(schema.contact.organizationId, orgId), eq(schema.contact.name, c.name)))
				.limit(1);
			let contactId: number;
			if (existingContact) {
				contactId = existingContact.id;
			} else {
				const [res] = await db.insert(schema.contact).values({ organizationId: orgId, ...c });
				contactId = Number(res.insertId);
			}
			contactIdByKey.set(`${org.name}:${c.name}`, contactId);
		}

		const [existingLead] = await db
			.select({ id: schema.lead.id })
			.from(schema.lead)
			.where(
				and(
					eq(schema.lead.companyName, org.name),
					eq(schema.lead.contactName, org.lead.contactName)
				)
			)
			.limit(1);
		if (!existingLead) {
			await db.insert(schema.lead).values({
				organizationId: orgId,
				ownerId: salesId,
				companyName: org.name,
				...org.lead
			});
		}
	}

	async function ensureDeal(input: {
		orgName: string;
		stageSlug: string;
		packageId: number;
		title: string;
		valueIdr: number;
		probability: number;
		expectedCloseDate?: string;
		isLocked?: boolean;
		closedWonAt?: Date;
		createdAt?: Date;
	}): Promise<number> {
		const organizationId = orgIdByName.get(input.orgName)!;
		const [existing] = await db
			.select({ id: schema.deal.id })
			.from(schema.deal)
			.where(
				and(eq(schema.deal.organizationId, organizationId), eq(schema.deal.title, input.title))
			)
			.limit(1);
		if (existing) return existing.id;

		const [res] = await db.insert(schema.deal).values({
			organizationId,
			stageId: stageIdBySlug.get(input.stageSlug)!,
			packageId: input.packageId,
			ownerId: salesId,
			title: input.title,
			valueIdr: input.valueIdr,
			probability: input.probability,
			expectedCloseDate: input.expectedCloseDate ?? null,
			isLocked: input.isLocked ?? false,
			closedWonAt: input.closedWonAt ?? null,
			createdAt: input.createdAt ?? new Date()
		});
		return Number(res.insertId);
	}

	async function ensureQuote(input: {
		dealId: number;
		title: string;
		amountIdr: number;
		termsSummary: string;
		status: 'draft' | 'sent' | 'accepted';
	}): Promise<void> {
		const [existing] = await db
			.select({ id: schema.proposalQuote.id })
			.from(schema.proposalQuote)
			.where(
				and(
					eq(schema.proposalQuote.dealId, input.dealId),
					eq(schema.proposalQuote.title, input.title)
				)
			)
			.limit(1);
		if (!existing) {
			await db.insert(schema.proposalQuote).values(input);
		}
	}

	async function ensureStakeholder(input: {
		dealId: number;
		contactKey: string;
		roleType: 'decision_maker' | 'daily_operator' | 'billing' | 'technical';
		notes?: string;
	}): Promise<void> {
		const contactId = contactIdByKey.get(input.contactKey)!;
		const [existing] = await db
			.select({ id: schema.dealStakeholder.id })
			.from(schema.dealStakeholder)
			.where(
				and(
					eq(schema.dealStakeholder.dealId, input.dealId),
					eq(schema.dealStakeholder.contactId, contactId)
				)
			)
			.limit(1);
		if (!existing) {
			await db.insert(schema.dealStakeholder).values({
				dealId: input.dealId,
				contactId,
				roleType: input.roleType,
				notes: input.notes ?? null
			});
		}
	}

	async function ensureBrief(input: {
		dealId: number;
		packageId: number;
		status: 'draft' | 'submitted' | 'clarification_requested' | 'approved';
		promisedDeliverables: string;
		submittedBy?: string;
		reviewedBy?: string;
		specialDiscounts?: string;
		deadlinesSummary?: string;
		constraintsNotes?: string;
		clarificationReason?: string;
		rejectionCount?: number;
		submittedAt?: Date;
		reviewedAt?: Date;
	}): Promise<void> {
		const [existing] = await db
			.select({ id: schema.handoffBrief.id })
			.from(schema.handoffBrief)
			.where(eq(schema.handoffBrief.dealId, input.dealId))
			.limit(1);
		if (!existing) {
			await db.insert(schema.handoffBrief).values({
				dealId: input.dealId,
				packageId: input.packageId,
				status: input.status,
				promisedDeliverables: input.promisedDeliverables,
				submittedBy: input.submittedBy ?? null,
				reviewedBy: input.reviewedBy ?? null,
				specialDiscounts: input.specialDiscounts ?? null,
				deadlinesSummary: input.deadlinesSummary ?? null,
				constraintsNotes: input.constraintsNotes ?? null,
				clarificationReason: input.clarificationReason ?? null,
				rejectionCount: input.rejectionCount ?? 0,
				submittedAt: input.submittedAt ?? null,
				reviewedAt: input.reviewedAt ?? null
			});
		}
	}

	// 6. Deals across stages.
	await ensureDeal({
		orgName: 'Logistik Cepat ID',
		stageSlug: 'prospek',
		packageId: pkgSaasId,
		title: 'Implementasi Workspace Logistik Nasional',
		valueIdr: 185_000_000,
		probability: 20,
		expectedCloseDate: relativeDateString(30),
		createdAt: relativeDate(-7)
	});

	const karyaNegosiasiId = await ensureDeal({
		orgName: 'Karya Kreatif Studio',
		stageSlug: 'negosiasi',
		packageId: pkgRetainerId,
		title: 'Retainer Kampanye Q3 Karya Kreatif',
		valueIdr: 96_000_000,
		probability: 60,
		expectedCloseDate: relativeDateString(14),
		createdAt: relativeDate(-14)
	});
	await ensureQuote({
		dealId: karyaNegosiasiId,
		title: 'Proposal Retainer 6 Bulan',
		amountIdr: 96_000_000,
		termsSummary: 'Termin bulanan 50% di muka, revisi konten maksimal 2x per batch.',
		status: 'sent'
	});

	await ensureDeal({
		orgName: 'Karya Kreatif Studio',
		stageSlug: 'closed-lost',
		packageId: pkgSaasId,
		title: 'Pilot Dashboard Analytics 2025',
		valueIdr: 65_000_000,
		probability: 0,
		createdAt: relativeDate(-45)
	});

	const draftWonId = await ensureDeal({
		orgName: 'Kopi Kenangan B2B',
		stageSlug: 'closed-won',
		packageId: pkgRetainerId,
		title: 'Ekspansi Iklan B2B Jabodetabek',
		valueIdr: 120_000_000,
		probability: 100,
		isLocked: true,
		closedWonAt: relativeDate(-2),
		createdAt: relativeDate(-18)
	});
	await ensureBrief({
		dealId: draftWonId,
		packageId: pkgRetainerId,
		status: 'draft',
		promisedDeliverables: ''
	});

	const submittedWonId = await ensureDeal({
		orgName: 'Logistik Cepat ID',
		stageSlug: 'closed-won',
		packageId: pkgRetainerId,
		title: 'Audit Funnel & Kampanye Rekrutmen Kurir',
		valueIdr: 75_000_000,
		probability: 100,
		isLocked: true,
		closedWonAt: relativeDate(-3),
		createdAt: relativeDate(-21)
	});
	await ensureStakeholder({
		dealId: submittedWonId,
		contactKey: 'Logistik Cepat ID:Ayu Lestari',
		roleType: 'decision_maker',
		notes: 'Penyetuju anggaran rekrutmen regional.'
	});
	await ensureStakeholder({
		dealId: submittedWonId,
		contactKey: 'Logistik Cepat ID:Fajar Nugroho',
		roleType: 'technical',
		notes: 'PIC pixel tracking dan landing page.'
	});
	await ensureBrief({
		dealId: submittedWonId,
		packageId: pkgRetainerId,
		status: 'submitted',
		promisedDeliverables: 'Audit funnel, 12 materi iklan Meta/Google, dan dashboard mingguan.',
		specialDiscounts: 'Diskon 5% untuk pembayaran semesteran.',
		deadlinesSummary: 'Kickoff H+2, kampanye aktif H+14.',
		constraintsNotes: 'Seluruh copywriting wajib lolos review tim legal.',
		submittedBy: salesId,
		submittedAt: relativeDate(-1)
	});

	const clarificationWonId = await ensureDeal({
		orgName: 'Kopi Kenangan B2B',
		stageSlug: 'closed-won',
		packageId: pkgRetainerId,
		title: 'Peluncuran Paket Corporate Catering',
		valueIdr: 84_000_000,
		probability: 100,
		isLocked: true,
		closedWonAt: relativeDate(-5),
		createdAt: relativeDate(-24)
	});
	await ensureStakeholder({
		dealId: clarificationWonId,
		contactKey: 'Kopi Kenangan B2B:Dimas Wijaya',
		roleType: 'decision_maker'
	});
	await ensureStakeholder({
		dealId: clarificationWonId,
		contactKey: 'Kopi Kenangan B2B:Tari Mahendra',
		roleType: 'daily_operator'
	});
	await ensureBrief({
		dealId: clarificationWonId,
		packageId: pkgRetainerId,
		status: 'clarification_requested',
		promisedDeliverables: '30 konten video pendek, manajemen iklan LinkedIn, dan laporan bulanan.',
		specialDiscounts: 'Gratis 1 sesi fotografi produk.',
		deadlinesSummary: 'Peluncuran kampanye awal bulan depan.',
		constraintsNotes: 'Mengikuti panduan warna resmi B2B.',
		clarificationReason:
			'Mohon pastikan apakah target 30 konten video sudah termasuk biaya talent dan lokasi syuting.',
		rejectionCount: 1,
		submittedBy: salesId,
		reviewedBy: amId,
		submittedAt: relativeDate(-4),
		reviewedAt: relativeDate(-3)
	});

	const nusantaraDealId = await ensureDeal({
		orgName: 'PT Nusantara Digital',
		stageSlug: 'closed-won',
		packageId: pkgSaasId,
		title: 'Implementasi SaaS CRM Nusantara',
		valueIdr: 240_000_000,
		probability: 100,
		isLocked: true,
		closedWonAt: relativeDate(-135),
		createdAt: relativeDate(-160)
	});
	await ensureQuote({
		dealId: nusantaraDealId,
		title: 'Proposal Implementasi & Lisensi 6 Bulan',
		amountIdr: 240_000_000,
		termsSummary: 'Kontrak 6 bulan termasuk migrasi data dan pelatihan 2 sesi.',
		status: 'accepted'
	});
	await ensureStakeholder({
		dealId: nusantaraDealId,
		contactKey: 'PT Nusantara Digital:Budi Santoso',
		roleType: 'decision_maker',
		notes: 'Sponsor eksekutif proyek CRM.'
	});
	await ensureStakeholder({
		dealId: nusantaraDealId,
		contactKey: 'PT Nusantara Digital:Siti Rahma',
		roleType: 'daily_operator',
		notes: 'Admin harian dan PIC onboarding tim.'
	});
	await ensureBrief({
		dealId: nusantaraDealId,
		packageId: pkgSaasId,
		status: 'approved',
		promisedDeliverables: 'Konfigurasi workspace, migrasi 5.000 kontak, UAT, dan 2 sesi training.',
		specialDiscounts: 'Tidak ada diskon khusus.',
		deadlinesSummary: 'Go-live maksimal 21 hari kerja.',
		constraintsNotes: 'Integrasi SSO mengikuti kebijakan IT internal.',
		submittedBy: salesId,
		reviewedBy: amId,
		submittedAt: relativeDate(-134),
		reviewedAt: relativeDate(-133)
	});

	const sinarDealId = await ensureDeal({
		orgName: 'Sinar Medika Group',
		stageSlug: 'closed-won',
		packageId: pkgRetainerId,
		title: 'Retainer Digital & Kampanye Klinik',
		valueIdr: 150_000_000,
		probability: 100,
		isLocked: true,
		closedWonAt: relativeDate(-12),
		createdAt: relativeDate(-30)
	});
	await ensureQuote({
		dealId: sinarDealId,
		title: 'Proposal Retainer Digital 6 Bulan',
		amountIdr: 150_000_000,
		termsSummary: 'Kontrak 6 bulan untuk 4 cabang klinik di Jabodetabek.',
		status: 'accepted'
	});
	await ensureStakeholder({
		dealId: sinarDealId,
		contactKey: 'Sinar Medika Group:dr. Hendra Gunawan',
		roleType: 'decision_maker',
		notes: 'Pengambil keputusan utama kontrak.'
	});
	await ensureStakeholder({
		dealId: sinarDealId,
		contactKey: 'Sinar Medika Group:Larasati Putri',
		roleType: 'daily_operator',
		notes: 'PIC komunikasi dan pengiriman aset brand.'
	});
	await ensureBrief({
		dealId: sinarDealId,
		packageId: pkgRetainerId,
		status: 'approved',
		promisedDeliverables: 'Strategi kampanye 4 cabang klinik, materi iklan, dan laporan mingguan.',
		specialDiscounts: 'Gratis setup landing page cabang utama.',
		deadlinesSummary: 'Target live kampanye dalam 14 hari.',
		constraintsNotes: 'Klaim medis wajib melalui review dokter penanggung jawab.',
		submittedBy: salesId,
		reviewedBy: amId,
		submittedAt: relativeDate(-11),
		reviewedAt: relativeDate(-10)
	});

	// 7. Client accounts with stable demo portal tokens.
	// 7a. PT Nusantara Digital (active, green, contract ends in 45 days -> ready for H-60 renewal).
	const [existingNusantaraAcct] = await db
		.select({ id: schema.clientAccount.id })
		.from(schema.clientAccount)
		.where(eq(schema.clientAccount.dealId, nusantaraDealId))
		.limit(1);
	let nusantaraAccountId: number;
	if (existingNusantaraAcct) {
		nusantaraAccountId = existingNusantaraAcct.id;
	} else {
		const [res] = await db.insert(schema.clientAccount).values({
			organizationId: orgIdByName.get('PT Nusantara Digital')!,
			dealId: nusantaraDealId,
			packageId: pkgSaasId,
			accountManagerId: amId,
			status: 'active',
			slaTargetDays: 21,
			slaStartedAt: relativeDate(-133),
			slaPausedAt: null,
			slaPausedTotalMs: 0,
			onboardingCompletedAt: relativeDate(-121),
			healthStatus: 'green',
			healthReason: 'Aktivitas dan onboarding berjalan normal.',
			portalToken: 'demo-nusantara-portal-2026',
			portalEnabled: true
		});
		nusantaraAccountId = Number(res.insertId);
	}

	const nusantaraTasks = [
		{
			title: 'Provisioning environment & konfigurasi dasar',
			ownerType: 'internal' as const,
			requirementType: 'none' as const,
			dueAt: relativeDate(-131),
			completedAt: relativeDate(-131),
			position: 1
		},
		{
			title: 'Kirim tautan dokumentasi API & skema data',
			ownerType: 'client' as const,
			requirementType: 'link' as const,
			dueAt: relativeDate(-128),
			submittedUrl: 'https://docs.nusantaradigital.example.id/api',
			completedAt: relativeDate(-129),
			position: 2
		},
		{
			title: 'Lengkapi formulir daftar pengguna & peran tim',
			ownerType: 'client' as const,
			requirementType: 'form' as const,
			dueAt: relativeDate(-126),
			submittedText:
				'Daftar 28 pengguna sales dan 4 admin telah disubmit melalui formulir internal.',
			completedAt: relativeDate(-126),
			position: 3
		},
		{
			title: 'Migrasi data uji coba & UAT internal',
			ownerType: 'internal' as const,
			requirementType: 'none' as const,
			dueAt: relativeDate(-123),
			completedAt: relativeDate(-123),
			position: 4
		},
		{
			title: 'Persetujuan go-live & berita acara UAT',
			ownerType: 'client' as const,
			requirementType: 'approval' as const,
			dueAt: relativeDate(-121),
			submittedText: 'Disetujui oleh Budi Santoso.',
			completedAt: relativeDate(-121),
			position: 5
		}
	];

	for (const task of nusantaraTasks) {
		const [existingTask] = await db
			.select({ id: schema.onboardingTask.id })
			.from(schema.onboardingTask)
			.where(
				and(
					eq(schema.onboardingTask.accountId, nusantaraAccountId),
					eq(schema.onboardingTask.title, task.title)
				)
			)
			.limit(1);
		if (!existingTask) {
			await db.insert(schema.onboardingTask).values({
				accountId: nusantaraAccountId,
				status: 'approved',
				...task
			});
		}
	}

	const nusantaraTpSummary =
		'Review bulanan berjalan lancar, tim sales klien melaporkan adopsi CRM mencapai 92%.';
	const [existingNusantaraTp] = await db
		.select({ id: schema.touchpointLog.id })
		.from(schema.touchpointLog)
		.where(
			and(
				eq(schema.touchpointLog.accountId, nusantaraAccountId),
				eq(schema.touchpointLog.summary, nusantaraTpSummary)
			)
		)
		.limit(1);
	if (!existingNusantaraTp) {
		await db.insert(schema.touchpointLog).values({
			accountId: nusantaraAccountId,
			authorId: amId,
			channel: 'meeting',
			sentiment: 'positive',
			summary: nusantaraTpSummary,
			occurredAt: relativeDate(-3)
		});
	}

	const nusantaraContractTitle = 'Kontrak Implementasi SaaS CRM Nusantara';
	const [existingNusantaraContract] = await db
		.select({ id: schema.contract.id })
		.from(schema.contract)
		.where(
			and(
				eq(schema.contract.accountId, nusantaraAccountId),
				eq(schema.contract.title, nusantaraContractTitle)
			)
		)
		.limit(1);
	if (!existingNusantaraContract) {
		await db.insert(schema.contract).values({
			accountId: nusantaraAccountId,
			title: nusantaraContractTitle,
			valueIdr: 240_000_000,
			startDate: relativeDateString(-135),
			endDate: relativeDateString(45),
			status: 'active'
		});
	}

	// 7b. Sinar Medika Group (blocked_by_client, overdue Brand Guide task, active blocker, negative touchpoint).
	const [existingSinarAcct] = await db
		.select({ id: schema.clientAccount.id })
		.from(schema.clientAccount)
		.where(eq(schema.clientAccount.dealId, sinarDealId))
		.limit(1);
	let sinarAccountId: number;
	if (existingSinarAcct) {
		sinarAccountId = existingSinarAcct.id;
	} else {
		const [res] = await db.insert(schema.clientAccount).values({
			organizationId: orgIdByName.get('Sinar Medika Group')!,
			dealId: sinarDealId,
			packageId: pkgRetainerId,
			accountManagerId: amId,
			status: 'blocked_by_client',
			slaTargetDays: 14,
			slaStartedAt: relativeDate(-10),
			slaPausedAt: relativeDate(-5),
			slaPausedTotalMs: 0,
			onboardingCompletedAt: null,
			healthStatus: 'red',
			healthReason:
				'Blocker klien aktif lebih dari 3 hari. Sentimen touchpoint terakhir negatif dalam 30 hari terakhir.',
			portalToken: 'demo-sinar-portal-2026',
			portalEnabled: true
		});
		sinarAccountId = Number(res.insertId);
	}

	const sinarTasks = [
		{
			title: 'Kickoff internal & audit brief klien',
			ownerType: 'internal' as const,
			requirementType: 'none' as const,
			status: 'approved' as const,
			dueAt: relativeDate(-9),
			completedAt: relativeDate(-9),
			position: 1
		},
		{
			title: 'Kirim tautan Brand Guide & aset visual',
			ownerType: 'client' as const,
			requirementType: 'link' as const,
			status: 'pending' as const,
			dueAt: relativeDate(-5),
			completedAt: null,
			position: 2
		},
		{
			title: 'Isi formulir akses akun Meta & Google Ads',
			ownerType: 'client' as const,
			requirementType: 'form' as const,
			status: 'pending' as const,
			dueAt: relativeDate(2),
			completedAt: null,
			position: 3
		},
		{
			title: 'Siapkan struktur kampanye & kalender konten',
			ownerType: 'internal' as const,
			requirementType: 'none' as const,
			status: 'in_progress' as const,
			dueAt: relativeDate(5),
			completedAt: null,
			position: 4
		},
		{
			title: 'Persetujuan strategi konten bulan pertama',
			ownerType: 'client' as const,
			requirementType: 'approval' as const,
			status: 'pending' as const,
			dueAt: relativeDate(8),
			completedAt: null,
			position: 5
		}
	];

	let brandGuideTaskId: number | null = null;
	for (const task of sinarTasks) {
		const [existingTask] = await db
			.select({ id: schema.onboardingTask.id })
			.from(schema.onboardingTask)
			.where(
				and(
					eq(schema.onboardingTask.accountId, sinarAccountId),
					eq(schema.onboardingTask.title, task.title)
				)
			)
			.limit(1);
		let taskId: number;
		if (existingTask) {
			taskId = existingTask.id;
		} else {
			const [res] = await db.insert(schema.onboardingTask).values({
				accountId: sinarAccountId,
				...task
			});
			taskId = Number(res.insertId);
		}
		if (task.title === 'Kirim tautan Brand Guide & aset visual') {
			brandGuideTaskId = taskId;
		}
	}

	if (brandGuideTaskId !== null) {
		const [existingBlocker] = await db
			.select({ id: schema.accountBlocker.id })
			.from(schema.accountBlocker)
			.where(
				and(
					eq(schema.accountBlocker.accountId, sinarAccountId),
					eq(schema.accountBlocker.taskId, brandGuideTaskId),
					eq(schema.accountBlocker.isActive, true)
				)
			)
			.limit(1);
		if (!existingBlocker) {
			await db.insert(schema.accountBlocker).values({
				accountId: sinarAccountId,
				taskId: brandGuideTaskId,
				reason: 'Tugas klien "Kirim tautan Brand Guide & aset visual" melewati tenggat waktu.',
				isActive: true,
				openedAt: relativeDate(-5)
			});
		}
	}

	const sinarTpSummary =
		'Klien menyampaikan keberatan karena tim brand internal belum siap menyerahkan aset panduan visual.';
	const [existingSinarTp] = await db
		.select({ id: schema.touchpointLog.id })
		.from(schema.touchpointLog)
		.where(
			and(
				eq(schema.touchpointLog.accountId, sinarAccountId),
				eq(schema.touchpointLog.summary, sinarTpSummary)
			)
		)
		.limit(1);
	if (!existingSinarTp) {
		await db.insert(schema.touchpointLog).values({
			accountId: sinarAccountId,
			authorId: amId,
			channel: 'call',
			sentiment: 'negative',
			summary: sinarTpSummary,
			occurredAt: relativeDate(-2)
		});
	}

	const sinarContractTitle = 'Kontrak Retainer Digital & Kampanye Klinik';
	const [existingSinarContract] = await db
		.select({ id: schema.contract.id })
		.from(schema.contract)
		.where(
			and(
				eq(schema.contract.accountId, sinarAccountId),
				eq(schema.contract.title, sinarContractTitle)
			)
		)
		.limit(1);
	if (!existingSinarContract) {
		await db.insert(schema.contract).values({
			accountId: sinarAccountId,
			title: sinarContractTitle,
			valueIdr: 150_000_000,
			startDate: relativeDateString(-12),
			endDate: relativeDateString(168),
			status: 'active'
		});
	}

	console.log('Seed RELAY selesai.');
	console.log('Akun demo: admin@relay.local | sales@relay.local | am@relay.local (Password123!)');
	console.log('Token portal demo: demo-nusantara-portal-2026 | demo-sinar-portal-2026');
} finally {
	await pool.end();
}
