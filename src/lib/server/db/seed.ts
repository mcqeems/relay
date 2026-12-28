import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from './schema.ts';
import { seedClientAccounts } from './seed/accounts.ts';
import { seedBaseConfig } from './seed/config.ts';
import { seedCrmData } from './seed/crm.ts';
import { DEMO_PASSWORD } from './seed/helpers.ts';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
	throw new Error('DATABASE_URL is not set');
}

const pool = mysql.createPool(databaseUrl);
const db = drizzle(pool, { schema, mode: 'default' });

try {
	const baseConfig = await seedBaseConfig(db);
	const crmContext = await seedCrmData(db, baseConfig);
	await seedClientAccounts(db, baseConfig, crmContext);

	console.log('Seed RELAY selesai.');
	console.log(
		`Akun demo: admin@relay.local | sales@relay.local | am@relay.local (${DEMO_PASSWORD})`
	);
	console.log('Token portal demo: demo-nusantara-portal-2026 | demo-sinar-portal-2026');
} finally {
	await pool.end();
}
