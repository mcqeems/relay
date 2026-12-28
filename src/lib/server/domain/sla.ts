import { randomBytes } from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';
import { slaPolicy } from '#lib/server/db/schema.ts';
import { computeEffectiveSlaMs } from './metrics.ts';

export { computeEffectiveSlaMs };

export interface ActiveSlaPolicy {
	handoffReviewHours: number;
	onboardingTargetDays: number;
	clientDueGraceDays: number;
	renewalWindowDays: number;
	inactivityHealthDays: number;
}

export const DEFAULT_SLA_POLICY: ActiveSlaPolicy = {
	handoffReviewHours: 24,
	onboardingTargetDays: 14,
	clientDueGraceDays: 0,
	renewalWindowDays: 60,
	inactivityHealthDays: 14
};

export async function getActiveSlaPolicy(): Promise<ActiveSlaPolicy> {
	const [row] = await db
		.select({
			handoffReviewHours: slaPolicy.handoffReviewHours,
			onboardingTargetDays: slaPolicy.onboardingTargetDays,
			clientDueGraceDays: slaPolicy.clientDueGraceDays,
			renewalWindowDays: slaPolicy.renewalWindowDays,
			inactivityHealthDays: slaPolicy.inactivityHealthDays
		})
		.from(slaPolicy)
		.where(eq(slaPolicy.isActive, true))
		.orderBy(desc(slaPolicy.updatedAt), desc(slaPolicy.id))
		.limit(1);

	return row ?? { ...DEFAULT_SLA_POLICY };
}

export function generatePortalToken(): string {
	return randomBytes(24).toString('base64url');
}
