import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	clientAccount,
	contract,
	deal,
	dealStakeholder,
	organization,
	pipelineStage
} from '#lib/server/db/schema.ts';

export type DbExecutor = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

export async function findFirstOpenStage(
	executor: DbExecutor,
	options?: { preferNoQuoteRequired?: boolean }
) {
	const orderColumns = options?.preferNoQuoteRequired
		? [asc(pipelineStage.requiresQuote), asc(pipelineStage.position), asc(pipelineStage.id)]
		: [asc(pipelineStage.position), asc(pipelineStage.id)];

	const [openStage] = await executor
		.select()
		.from(pipelineStage)
		.where(and(eq(pipelineStage.isClosedWon, false), eq(pipelineStage.isClosedLost, false)))
		.orderBy(...orderColumns)
		.limit(1);

	return openStage ?? null;
}

export async function insertExpansionDeal(
	executor: DbExecutor,
	{
		accountId,
		ownerId,
		title,
		valueIdr
	}: {
		accountId: number;
		ownerId: string | null;
		title?: string;
		valueIdr?: number;
	}
): Promise<{ dealId: number }> {
	const [accountRow] = await executor
		.select()
		.from(clientAccount)
		.where(eq(clientAccount.id, accountId))
		.limit(1);
	if (!accountRow) {
		throw new Error('Akun klien tidak ditemukan.');
	}

	const [[sourceDeal], [organizationRow], [latestContract], openStage] = await Promise.all([
		executor.select().from(deal).where(eq(deal.id, accountRow.dealId)).limit(1),
		executor
			.select({ name: organization.name })
			.from(organization)
			.where(eq(organization.id, accountRow.organizationId))
			.limit(1),
		executor
			.select({ valueIdr: contract.valueIdr })
			.from(contract)
			.where(eq(contract.accountId, accountRow.id))
			.orderBy(desc(contract.endDate), desc(contract.id))
			.limit(1),
		findFirstOpenStage(executor, { preferNoQuoteRequired: true })
	]);

	if (!openStage) {
		throw new Error('Stage pipeline terbuka belum dikonfigurasi.');
	}

	const resolvedTitle = (
		title?.trim() ||
		`Perpanjangan / Ekspansi - ${organizationRow?.name ?? sourceDeal?.title ?? `Akun #${accountRow.id}`}`
	).slice(0, 200);
	const resolvedValue = valueIdr ?? latestContract?.valueIdr ?? sourceDeal?.valueIdr ?? 0;
	const resolvedOwner = ownerId ?? sourceDeal?.ownerId ?? accountRow.accountManagerId ?? null;

	const [dealResult] = await executor.insert(deal).values({
		organizationId: accountRow.organizationId,
		stageId: openStage.id,
		packageId: accountRow.packageId,
		ownerId: resolvedOwner,
		sourceDealId: accountRow.dealId,
		sourceAccountId: accountRow.id,
		title: resolvedTitle,
		valueIdr: resolvedValue,
		probability: openStage.defaultProbability,
		isLocked: false,
		isExpansion: true
	});
	const newDealId = Number(dealResult.insertId);

	const stakeholders = await executor
		.select({
			contactId: dealStakeholder.contactId,
			roleType: dealStakeholder.roleType,
			notes: dealStakeholder.notes
		})
		.from(dealStakeholder)
		.where(eq(dealStakeholder.dealId, accountRow.dealId));

	if (stakeholders.length > 0) {
		await executor.insert(dealStakeholder).values(
			stakeholders.map((stakeholder) => ({
				dealId: newDealId,
				contactId: stakeholder.contactId,
				roleType: stakeholder.roleType,
				notes: stakeholder.notes
			}))
		);
	}

	return { dealId: newDealId };
}

export async function createExpansionDeal(input: {
	accountId: number;
	ownerId: string | null;
	title?: string;
	valueIdr?: number;
}): Promise<{ dealId: number }> {
	return insertExpansionDeal(db, input);
}
