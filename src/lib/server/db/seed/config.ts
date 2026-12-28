import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import type { RequirementType, TaskOwnerType, UserRole } from '../../../shared/enums.ts';
import * as schema from '../schema.ts';
import { findOrInsertId, getDemoPasswordHash, mustGet, type SeedDb } from './helpers.ts';

export type SeedTemplateSpec = {
	title: string;
	ownerType: TaskOwnerType;
	requirementType: RequirementType;
	dueOffsetDays: number;
	position: number;
};

export type SeedPackageSpec = {
	name: string;
	description: string;
	defaultSlaDays: number;
	templates: readonly SeedTemplateSpec[];
};

const demoUsers: ReadonlyArray<{ name: string; email: string; role: UserRole }> = [
	{ name: 'Admin RELAY', email: 'admin@relay.local', role: 'admin' },
	{ name: 'Raka Pratama', email: 'sales@relay.local', role: 'sales' },
	{ name: 'Nadia Kusuma', email: 'am@relay.local', role: 'am' }
];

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
] as const;

export const packageSeeds: readonly SeedPackageSpec[] = [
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

export type BaseSeedContext = {
	salesUserId: string;
	accountManagerUserId: string;
	stageIdBySlug: Map<string, number>;
	packageIdByName: Map<string, number>;
};

export async function seedBaseConfig(db: SeedDb): Promise<BaseSeedContext> {
	const userIdByEmail = new Map<string, string>();

	for (const demoUser of demoUsers) {
		const [existingUser] = await db
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.email, demoUser.email))
			.limit(1);

		const userId = existingUser ? existingUser.id : randomUUID();
		if (!existingUser) {
			await db.insert(schema.user).values({
				id: userId,
				name: demoUser.name,
				email: demoUser.email,
				emailVerified: true,
				role: demoUser.role
			});
		}

		const [existingCredential] = await db
			.select({ id: schema.account.id })
			.from(schema.account)
			.where(and(eq(schema.account.userId, userId), eq(schema.account.providerId, 'credential')))
			.limit(1);
		if (!existingCredential) {
			const passwordHash = await getDemoPasswordHash();
			await db.insert(schema.account).values({
				id: randomUUID(),
				accountId: userId,
				providerId: 'credential',
				userId,
				password: passwordHash
			});
		}

		userIdByEmail.set(demoUser.email, userId);
	}

	const stageIdBySlug = new Map<string, number>();
	for (const stage of stageSeeds) {
		const stageId = await findOrInsertId(
			db,
			schema.pipelineStage,
			eq(schema.pipelineStage.slug, stage.slug),
			stage
		);
		stageIdBySlug.set(stage.slug, stageId);
	}

	const packageIdByName = new Map<string, number>();
	for (const servicePackage of packageSeeds) {
		const packageId = await findOrInsertId(
			db,
			schema.servicePackage,
			eq(schema.servicePackage.name, servicePackage.name),
			{
				name: servicePackage.name,
				description: servicePackage.description,
				defaultSlaDays: servicePackage.defaultSlaDays
			}
		);
		packageIdByName.set(servicePackage.name, packageId);

		for (const template of servicePackage.templates) {
			await findOrInsertId(
				db,
				schema.packageTaskTemplate,
				and(
					eq(schema.packageTaskTemplate.packageId, packageId),
					eq(schema.packageTaskTemplate.title, template.title)
				),
				{ packageId, ...template }
			);
		}
	}

	await findOrInsertId(db, schema.slaPolicy, eq(schema.slaPolicy.name, 'Standar RELAY'), {
		name: 'Standar RELAY',
		handoffReviewHours: 24,
		onboardingTargetDays: 14,
		clientDueGraceDays: 0,
		renewalWindowDays: 60,
		inactivityHealthDays: 14,
		isActive: true
	});

	return {
		salesUserId: mustGet(userIdByEmail, 'sales@relay.local', 'user'),
		accountManagerUserId: mustGet(userIdByEmail, 'am@relay.local', 'user'),
		stageIdBySlug,
		packageIdByName
	};
}
