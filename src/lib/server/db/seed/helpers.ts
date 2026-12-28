import { hashPassword } from 'better-auth/crypto';
import type { SQL } from 'drizzle-orm';
import type { MySql2Database } from 'drizzle-orm/mysql2';
import type { MySqlColumn, MySqlTable } from 'drizzle-orm/mysql-core';
import type * as schema from '../schema.ts';

export type SeedDb = MySql2Database<typeof schema>;

export const DEMO_PASSWORD = 'Password123!';
const DAY_MS = 86_400_000;

let cachedPasswordHash: string | null = null;

export async function getDemoPasswordHash(): Promise<string> {
	if (!cachedPasswordHash) {
		cachedPasswordHash = await hashPassword(DEMO_PASSWORD);
	}
	return cachedPasswordHash;
}

export function relativeDate(daysFromNow: number): Date {
	return new Date(Date.now() + daysFromNow * DAY_MS);
}

export function relativeDateString(daysFromNow: number): string {
	return relativeDate(daysFromNow).toISOString().slice(0, 10);
}

export function mustGet<Key, Value>(map: Map<Key, Value>, key: Key, label: string): Value {
	const value = map.get(key);
	if (value === undefined) {
		throw new Error(`Missing seeded ${label}: ${String(key)}`);
	}
	return value;
}

export async function findOrInsertId<Table extends MySqlTable & { id: MySqlColumn }>(
	db: SeedDb,
	table: Table,
	where: SQL | undefined,
	values: Table['$inferInsert']
): Promise<number> {
	const [existing] = await db.select({ id: table.id }).from(table).where(where).limit(1);
	if (existing) return Number(existing.id);

	const [insertResult] = await db.insert(table).values(values);
	return Number(insertResult.insertId);
}
