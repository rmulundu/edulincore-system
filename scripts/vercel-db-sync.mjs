import { execFileSync } from 'child_process';
import dotenv from 'dotenv';

dotenv.config();

const rawDialect = (process.env.DB_DIALECT || process.env.SQL_DIALECT || '').trim().toLowerCase();
const rawUrl =
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  process.env.POSTGRES_URL_NON_POOLING?.trim() ||
  process.env.MYSQL_URL?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  process.env.POSTGRES_URL?.trim() ||
  process.env.NEON_DATABASE_URL?.trim() ||
  '';

const hasSqlConfig = Boolean(
  rawUrl ||
    process.env.SQL_HOST?.trim() ||
    process.env.MYSQL_HOST?.trim() ||
    process.env.PGHOST?.trim()
);

if (!hasSqlConfig) {
  console.log(
    '[vercel-db-sync] Skipping schema push (no DATABASE_URL / MYSQL_URL / POSTGRES_URL configured yet).'
  );
  process.exit(0);
}

const isMysql =
  rawDialect === 'mysql' ||
  rawDialect === 'mysql2' ||
  rawDialect === 'mariadb' ||
  /^mysql2?:\/\//i.test(rawUrl) ||
  Boolean(process.env.MYSQL_URL?.trim() || process.env.MYSQL_HOST?.trim());

const npxBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';

console.log(
  `[vercel-db-sync] Cloud ${isMysql ? 'MySQL' : 'PostgreSQL'} detected. Pushing Drizzle schema...`
);
execFileSync(
  npxBin,
  ['drizzle-kit', 'push', '--config=src/db/drizzle.config.ts', '--force'],
  { stdio: 'inherit' }
);
console.log(`[vercel-db-sync] Cloud ${isMysql ? 'MySQL' : 'PostgreSQL'} schema is up to date.`);

try {
  console.log('[vercel-db-sync] Seeding initial EduLinCore records if empty...');
  execFileSync(npxBin, ['tsx', 'scripts/seed-db.ts'], { stdio: 'inherit' });
} catch (err) {
  console.warn(
    '[vercel-db-sync] Build-time seed skipped (will seed automatically on first live API request):',
    err instanceof Error ? err.message : err
  );
}
