import { execFileSync } from 'child_process';
import dotenv from 'dotenv';

dotenv.config();

const hasCloudPostgres = Boolean(
  process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.NEON_DATABASE_URL?.trim() ||
    process.env.SQL_HOST?.trim()
);

if (!hasCloudPostgres) {
  console.log(
    '[vercel-db-sync] Skipping schema push (no DATABASE_URL / POSTGRES_URL configured yet).'
  );
  process.exit(0);
}

console.log('[vercel-db-sync] Cloud PostgreSQL detected. Pushing Drizzle schema...');
execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['drizzle-kit', 'push', '--config=src/db/drizzle.config.ts', '--force'],
  { stdio: 'inherit' }
);
console.log('[vercel-db-sync] Cloud PostgreSQL schema is up to date.');
