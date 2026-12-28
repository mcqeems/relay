import { asc } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import {
	clientAccount,
	contract,
	deal,
	handoffBrief,
	pipelineStage
} from '#lib/server/db/schema.ts';
import { calculateExecutiveKpis, type ExecutiveKpis } from './metrics.ts';

export { calculateExecutiveKpis };
export type { ExecutiveKpis };

export interface ExecutiveSnapshot {
	stages: Array<typeof pipelineStage.$inferSelect>;
	deals: Array<typeof deal.$inferSelect>;
	briefs: Array<typeof handoffBrief.$inferSelect>;
	accounts: Array<typeof clientAccount.$inferSelect>;
	contracts: Array<typeof contract.$inferSelect>;
}

export async function loadExecutiveSnapshot(): Promise<ExecutiveSnapshot> {
	const [stages, deals, briefs, accounts, contracts] = await Promise.all([
		db.select().from(pipelineStage).orderBy(asc(pipelineStage.position), asc(pipelineStage.id)),
		db.select().from(deal),
		db.select().from(handoffBrief),
		db.select().from(clientAccount),
		db.select().from(contract)
	]);

	return { stages, deals, briefs, accounts, contracts };
}

export async function computeExecutiveKpis(
	now = new Date(),
	snapshot?: ExecutiveSnapshot
): Promise<ExecutiveKpis> {
	const data = snapshot ?? (await loadExecutiveSnapshot());
	return calculateExecutiveKpis(data, now);
}
