import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const connectionString =
      process.env.DATABASE_URL?.trim() ||
      process.env.POSTGRES_URL?.trim() ||
      process.env.NEON_DATABASE_URL?.trim();
    const useSsl =
      process.env.SQL_SSL === 'true' ||
      (Boolean(connectionString) &&
        process.env.SQL_SSL !== 'false' &&
        !connectionString!.includes('localhost') &&
        !connectionString!.includes('127.0.0.1'));

    global._postgresPool = new Pool({
      ...(connectionString
        ? {
            connectionString,
            ssl: useSsl ? { rejectUnauthorized: false } : false,
          }
        : {
            host: process.env.SQL_HOST,
            port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : undefined,
            user: process.env.SQL_USER,
            password: process.env.SQL_PASSWORD,
            database: process.env.SQL_DB_NAME,
            ssl: process.env.SQL_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
          }),
      max: Number(process.env.SQL_POOL_MAX || (process.env.VERCEL ? 3 : 10)),
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 25000,
      allowExitOnIdle: true,
      keepAlive: true,
      statement_timeout: 25000,
      lock_timeout: 10000,
    });

    global._postgresPool.on('error', (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      // Idle Cloud SQL / Auth Proxy sockets can close during scale-to-zero; pg-pool evicts them automatically.
      if (
        lower.includes('connection terminated unexpectedly') ||
        lower.includes('econnreset') ||
        lower.includes('terminating connection') ||
        lower.includes('connection closed')
      ) {
        return;
      }
      console.warn('Idle SQL pool client recycled:', msg);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();

export const db = drizzle(pool, { schema });

const NON_RETRYABLE_PG_CODES = new Set([
  '28P01', // invalid_password
  '28000', // invalid_authorization_specification
  '42P01', // undefined_table
  '42703', // undefined_column
  '42601', // syntax_error
  '42501', // insufficient_privilege
]);

const RETRYABLE_PG_CODES = new Set([
  '40001', // serialization_failure
  '40P01', // deadlock_detected
  '57P01', // admin_shutdown
  '57P02', // crash_shutdown
  '57P03', // cannot_connect_now
  '53300', // too_many_connections
  '53400', // configuration_limit_exceeded
  '08000', // connection_exception
  '08001', // sqlclient_unable_to_establish_sqlconnection
  '08003', // connection_does_not_exist
  '08006', // connection_failure
]);

function isRetryableDbError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code || '');
  if (NON_RETRYABLE_PG_CODES.has(code)) return false;
  if (RETRYABLE_PG_CODES.has(code)) return true;
  const msg = String((err as { message?: unknown }).message || '').toLowerCase();
  return (
    msg.includes('deadlock') ||
    msg.includes('connection terminated') ||
    msg.includes('connection closed') ||
    msg.includes('timeout exceeded') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('socket hang up')
  );
}

export async function withDbRetry<T>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt >= maxAttempts || !isRetryableDbError(err)) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 150);
      await new Promise((resolve) => setTimeout(resolve, attempt * 500 + jitter));
    }
  }
  throw lastError;
}
