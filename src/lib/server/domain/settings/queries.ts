import { asc, count, desc } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { user as userTable } from '#lib/server/db/auth.schema.ts';
import {
	clientAccount,
	deal,
	handoffBrief,
	packageTaskTemplate,
	pipelineStage,
	servicePackage,
	slaPolicy
} from '#lib/server/db/schema.ts';

function toCountMap(rows: Array<{ key: number | null; total: number }>): Map<number, number> {
	const map = new Map<number, number>();
	for (const row of rows) {
		if (row.key !== null) {
			map.set(row.key, Number(row.total));
		}
	}
	return map;
}

export async function loadSettingsData() {
	const [
		stages,
		stageDealCounts,
		packages,
		templates,
		packageDealCounts,
		packageAccountCounts,
		packageBriefCounts,
		activePolicies,
		users
	] = await Promise.all([
		db.select().from(pipelineStage).orderBy(asc(pipelineStage.position), asc(pipelineStage.id)),
		db
			.select({ key: deal.stageId, total: count(deal.id) })
			.from(deal)
			.groupBy(deal.stageId),
		db.select().from(servicePackage).orderBy(asc(servicePackage.id)),
		db
			.select()
			.from(packageTaskTemplate)
			.orderBy(asc(packageTaskTemplate.position), asc(packageTaskTemplate.id)),
		db
			.select({ key: deal.packageId, total: count(deal.id) })
			.from(deal)
			.groupBy(deal.packageId),
		db
			.select({ key: clientAccount.packageId, total: count(clientAccount.id) })
			.from(clientAccount)
			.groupBy(clientAccount.packageId),
		db
			.select({ key: handoffBrief.packageId, total: count(handoffBrief.id) })
			.from(handoffBrief)
			.groupBy(handoffBrief.packageId),
		db
			.select()
			.from(slaPolicy)
			.orderBy(desc(slaPolicy.isActive), desc(slaPolicy.updatedAt), desc(slaPolicy.id))
			.limit(1),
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

	const stageDealCountById = toCountMap(stageDealCounts);
	const packageDealCountById = toCountMap(packageDealCounts);
	const packageAccountCountById = toCountMap(packageAccountCounts);
	const packageBriefCountById = toCountMap(packageBriefCounts);
	const templatesByPackageId = Map.groupBy(templates, (template) => template.packageId);

	const activePolicy = activePolicies[0] ?? null;

	return {
		stages: stages.map((stage) => ({
			id: stage.id,
			name: stage.name,
			slug: stage.slug,
			position: stage.position,
			requiresQuote: stage.requiresQuote,
			isClosedWon: stage.isClosedWon,
			isClosedLost: stage.isClosedLost,
			defaultProbability: stage.defaultProbability,
			dealCount: stageDealCountById.get(stage.id) ?? 0
		})),
		packages: packages.map((servicePkg) => ({
			id: servicePkg.id,
			name: servicePkg.name,
			description: servicePkg.description ?? '',
			defaultSlaDays: servicePkg.defaultSlaDays,
			dealCount: packageDealCountById.get(servicePkg.id) ?? 0,
			accountCount: packageAccountCountById.get(servicePkg.id) ?? 0,
			briefCount: packageBriefCountById.get(servicePkg.id) ?? 0,
			templates: (templatesByPackageId.get(servicePkg.id) ?? []).map((template) => ({
				id: template.id,
				packageId: template.packageId,
				title: template.title,
				ownerType: template.ownerType,
				requirementType: template.requirementType,
				dueOffsetDays: template.dueOffsetDays,
				position: template.position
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
		users: users.map((member) => ({
			id: member.id,
			name: member.name,
			email: member.email,
			role: member.role,
			image: member.image ?? null,
			createdAt: member.createdAt.toISOString()
		}))
	};
}
