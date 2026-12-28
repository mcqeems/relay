import { and, eq } from 'drizzle-orm';
import type {
	AccountStatus,
	HealthStatus,
	TaskStatus,
	TouchpointChannel,
	TouchpointSentiment
} from '../../../shared/enums.ts';
import * as schema from '../schema.ts';
import { packageSeeds, type BaseSeedContext } from './config.ts';
import type { CrmSeedContext } from './crm.ts';
import {
	findOrInsertId,
	mustGet,
	relativeDate,
	relativeDateString,
	type SeedDb
} from './helpers.ts';

type TaskOverride = {
	position: number;
	status: TaskStatus;
	dueOffsetDays: number;
	completedOffsetDays?: number;
	submittedUrl?: string;
	submittedText?: string;
	activeBlocker?: {
		reason: string;
		openedOffsetDays: number;
	};
};

type ClientAccountSeed = {
	organizationName: string;
	dealKey: string;
	packageName: string;
	status: AccountStatus;
	slaTargetDays: number;
	slaStartedOffsetDays: number;
	slaPausedOffsetDays?: number;
	onboardingCompletedOffsetDays?: number;
	healthStatus: HealthStatus;
	healthReason: string;
	portalToken: string;
	taskOverrides: readonly TaskOverride[];
	touchpoint: {
		channel: TouchpointChannel;
		sentiment: TouchpointSentiment;
		summary: string;
		occurredOffsetDays: number;
	};
	contract: {
		title: string;
		valueIdr: number;
		startOffsetDays: number;
		endOffsetDays: number;
	};
};

const clientAccountSeeds: readonly ClientAccountSeed[] = [
	{
		organizationName: 'PT Nusantara Digital',
		dealKey: 'nusantara',
		packageName: 'Implementasi SaaS B2B',
		status: 'active',
		slaTargetDays: 21,
		slaStartedOffsetDays: -133,
		onboardingCompletedOffsetDays: -121,
		healthStatus: 'green',
		healthReason: 'Aktivitas dan onboarding berjalan normal.',
		portalToken: 'demo-nusantara-portal-2026',
		taskOverrides: [
			{ position: 1, status: 'approved', dueOffsetDays: -131, completedOffsetDays: -131 },
			{
				position: 2,
				status: 'approved',
				dueOffsetDays: -128,
				completedOffsetDays: -129,
				submittedUrl: 'https://docs.nusantaradigital.example.id/api'
			},
			{
				position: 3,
				status: 'approved',
				dueOffsetDays: -126,
				completedOffsetDays: -126,
				submittedText:
					'Daftar 28 pengguna sales dan 4 admin telah disubmit melalui formulir internal.'
			},
			{ position: 4, status: 'approved', dueOffsetDays: -123, completedOffsetDays: -123 },
			{
				position: 5,
				status: 'approved',
				dueOffsetDays: -121,
				completedOffsetDays: -121,
				submittedText: 'Disetujui oleh Budi Santoso.'
			}
		],
		touchpoint: {
			channel: 'meeting',
			sentiment: 'positive',
			summary:
				'Review bulanan berjalan lancar, tim sales klien melaporkan adopsi CRM mencapai 92%.',
			occurredOffsetDays: -3
		},
		contract: {
			title: 'Kontrak Implementasi SaaS CRM Nusantara',
			valueIdr: 240_000_000,
			startOffsetDays: -135,
			endOffsetDays: 45
		}
	},
	{
		organizationName: 'Sinar Medika Group',
		dealKey: 'sinar',
		packageName: 'Retainer Iklan & Sosmed',
		status: 'blocked_by_client',
		slaTargetDays: 14,
		slaStartedOffsetDays: -10,
		slaPausedOffsetDays: -5,
		healthStatus: 'red',
		healthReason:
			'Blocker klien aktif lebih dari 3 hari. Sentimen touchpoint terakhir negatif dalam 30 hari terakhir.',
		portalToken: 'demo-sinar-portal-2026',
		taskOverrides: [
			{ position: 1, status: 'approved', dueOffsetDays: -9, completedOffsetDays: -9 },
			{
				position: 2,
				status: 'pending',
				dueOffsetDays: -5,
				activeBlocker: {
					reason: 'Tugas klien "Kirim tautan Brand Guide & aset visual" melewati tenggat waktu.',
					openedOffsetDays: -5
				}
			},
			{ position: 3, status: 'pending', dueOffsetDays: 2 },
			{ position: 4, status: 'in_progress', dueOffsetDays: 5 },
			{ position: 5, status: 'pending', dueOffsetDays: 8 }
		],
		touchpoint: {
			channel: 'call',
			sentiment: 'negative',
			summary:
				'Klien menyampaikan keberatan karena tim brand internal belum siap menyerahkan aset panduan visual.',
			occurredOffsetDays: -2
		},
		contract: {
			title: 'Kontrak Retainer Digital & Kampanye Klinik',
			valueIdr: 150_000_000,
			startOffsetDays: -12,
			endOffsetDays: 168
		}
	}
];

export async function seedClientAccounts(
	db: SeedDb,
	config: BaseSeedContext,
	crm: CrmSeedContext
): Promise<void> {
	const packageTemplatesByName = new Map(
		packageSeeds.map((servicePackage) => [servicePackage.name, servicePackage.templates])
	);

	for (const accountSeed of clientAccountSeeds) {
		const organizationId = mustGet(
			crm.organizationIdByName,
			accountSeed.organizationName,
			'organization'
		);
		const dealId = mustGet(crm.dealIdByKey, accountSeed.dealKey, 'deal');
		const packageId = mustGet(config.packageIdByName, accountSeed.packageName, 'package');
		const templates = mustGet(packageTemplatesByName, accountSeed.packageName, 'package templates');
		const templateByPosition = new Map(templates.map((template) => [template.position, template]));

		const accountId = await findOrInsertId(
			db,
			schema.clientAccount,
			eq(schema.clientAccount.dealId, dealId),
			{
				organizationId,
				dealId,
				packageId,
				accountManagerId: config.accountManagerUserId,
				status: accountSeed.status,
				slaTargetDays: accountSeed.slaTargetDays,
				slaStartedAt: relativeDate(accountSeed.slaStartedOffsetDays),
				slaPausedAt:
					accountSeed.slaPausedOffsetDays !== undefined
						? relativeDate(accountSeed.slaPausedOffsetDays)
						: null,
				slaPausedTotalMs: 0,
				onboardingCompletedAt:
					accountSeed.onboardingCompletedOffsetDays !== undefined
						? relativeDate(accountSeed.onboardingCompletedOffsetDays)
						: null,
				healthStatus: accountSeed.healthStatus,
				healthReason: accountSeed.healthReason,
				portalToken: accountSeed.portalToken,
				portalEnabled: true
			}
		);

		for (const override of accountSeed.taskOverrides) {
			const template = mustGet(templateByPosition, override.position, 'task template position');
			const taskId = await findOrInsertId(
				db,
				schema.onboardingTask,
				and(
					eq(schema.onboardingTask.accountId, accountId),
					eq(schema.onboardingTask.title, template.title)
				),
				{
					accountId,
					title: template.title,
					ownerType: template.ownerType,
					requirementType: template.requirementType,
					status: override.status,
					dueAt: relativeDate(override.dueOffsetDays),
					submittedUrl: override.submittedUrl ?? null,
					submittedText: override.submittedText ?? null,
					completedAt:
						override.completedOffsetDays !== undefined
							? relativeDate(override.completedOffsetDays)
							: null,
					position: template.position
				}
			);

			if (override.activeBlocker) {
				await findOrInsertId(
					db,
					schema.accountBlocker,
					and(
						eq(schema.accountBlocker.accountId, accountId),
						eq(schema.accountBlocker.taskId, taskId),
						eq(schema.accountBlocker.isActive, true)
					),
					{
						accountId,
						taskId,
						reason: override.activeBlocker.reason,
						isActive: true,
						openedAt: relativeDate(override.activeBlocker.openedOffsetDays)
					}
				);
			}
		}

		await findOrInsertId(
			db,
			schema.touchpointLog,
			and(
				eq(schema.touchpointLog.accountId, accountId),
				eq(schema.touchpointLog.summary, accountSeed.touchpoint.summary)
			),
			{
				accountId,
				authorId: config.accountManagerUserId,
				channel: accountSeed.touchpoint.channel,
				sentiment: accountSeed.touchpoint.sentiment,
				summary: accountSeed.touchpoint.summary,
				occurredAt: relativeDate(accountSeed.touchpoint.occurredOffsetDays)
			}
		);

		await findOrInsertId(
			db,
			schema.contract,
			and(
				eq(schema.contract.accountId, accountId),
				eq(schema.contract.title, accountSeed.contract.title)
			),
			{
				accountId,
				title: accountSeed.contract.title,
				valueIdr: accountSeed.contract.valueIdr,
				startDate: relativeDateString(accountSeed.contract.startOffsetDays),
				endDate: relativeDateString(accountSeed.contract.endOffsetDays),
				status: 'active'
			}
		);
	}
}
