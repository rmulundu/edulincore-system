import dotenv from 'dotenv';
import { ensureSeeded } from '../src/db/seed.ts';

dotenv.config();

async function main() {
  await ensureSeeded();
  console.log('[seed-db] Database schema and initial rows are ready.');
  process.exit(0);
}

main().catch((err) => {
  console.error('[seed-db] Failed to seed database:', err);
  process.exit(1);
});
