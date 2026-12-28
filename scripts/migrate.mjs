import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is not set');

const pool = mysql.createPool(databaseUrl);

try {
	await migrate(drizzle(pool), {
		migrationsFolder: fileURLToPath(new URL('../drizzle', import.meta.url))
	});
	console.log('Database migrations applied.');
} finally {
	await pool.end();
}
