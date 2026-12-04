import { drizzle as drizzleMysql } from 'drizzle-orm/mysql2';
import { drizzle as drizzlePg, NodePgDatabase } from 'drizzle-orm/node-postgres';
import mysql from 'mysql2/promise';
import { Pool } from 'pg';
import { getSqlDialect, isMysqlDialect, resolveDatabaseUrl } from './dialect.ts';
import * as mysqlSchema from './schema.mysql.ts';
import * as pgSchema from './schema.pg.ts';

export { getSqlDialect, isMysqlDialect } from './dialect.ts';
export const DB_DIALECT = getSqlDialect();

declare global {
  var _postgresPool: Pool | undefined;
  var _mysqlPool: mysql.Pool | undefined;
}

const isServerless = Boolean(process.env.VERCEL);

function createPgPool(): Pool {
  if (!global._postgresPool) {
    const connectionString = resolveDatabaseUrl();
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
            host: process.env.SQL_HOST || process.env.PGHOST,
            port:
              process.env.SQL_PORT || process.env.PGPORT
                ? Number(process.env.SQL_PORT || process.env.PGPORT)
                : undefined,
            user: process.env.SQL_USER || process.env.PGUSER,
            password: process.env.SQL_PASSWORD || process.env.PGPASSWORD,
            database: process.env.SQL_DB_NAME || process.env.PGDATABASE,
            ssl:
              process.env.SQL_SSL === 'true' || process.env.PGSSLMODE === 'require'
                ? { rejectUnauthorized: false }
                : undefined,
          }),
      max: Number(process.env.SQL_POOL_MAX || (isServerless ? 5 : 10)),
      idleTimeoutMillis: isServerless ? 5000 : 10000,
      connectionTimeoutMillis: 15000,
      allowExitOnIdle: true,
      keepAlive: true,
    });

    global._postgresPool.on('error', (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      if (
        lower.includes('connection terminated unexpectedly') ||
        lower.includes('econnreset') ||
        lower.includes('terminating connection') ||
        lower.includes('connection closed')
      ) {
        return;
      }
      console.warn('Idle PostgreSQL pool client recycled:', msg);
    });
  }
  return global._postgresPool;
}

function createMysqlPool(): mysql.Pool {
  if (!global._mysqlPool) {
    const rawUrl = resolveDatabaseUrl();
    const connectionString = rawUrl ? rawUrl.replace(/^mysql2:\/\//i, 'mysql://') : undefined;
    const useSsl =
      process.env.SQL_SSL === 'true' ||
      process.env.MYSQL_SSL === 'true' ||
      (Boolean(connectionString) &&
        process.env.SQL_SSL !== 'false' &&
        process.env.MYSQL_SSL !== 'false' &&
        !connectionString!.includes('localhost') &&
        !connectionString!.includes('127.0.0.1'));

    const poolLimit = Number(process.env.SQL_POOL_MAX || (isServerless ? 5 : 10));

    global._mysqlPool = mysql.createPool(
      connectionString
        ? {
            uri: connectionString,
            connectionLimit: poolLimit,
            waitForConnections: true,
            enableKeepAlive: true,
            keepAliveInitialDelay: 10000,
            connectTimeout: 15000,
            ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
          }
        : {
            host: process.env.SQL_HOST || process.env.MYSQL_HOST || '127.0.0.1',
            port: Number(process.env.SQL_PORT || process.env.MYSQL_PORT || 3306),
            user: process.env.SQL_USER || process.env.MYSQL_USER,
            password: process.env.SQL_PASSWORD || process.env.MYSQL_PASSWORD,
            database: process.env.SQL_DB_NAME || process.env.MYSQL_DATABASE,
            connectionLimit: poolLimit,
            waitForConnections: true,
            enableKeepAlive: true,
            keepAliveInitialDelay: 10000,
            connectTimeout: 15000,
            ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
          }
    );

    (
      global._mysqlPool as unknown as {
        on?: (event: string, listener: (err: unknown) => void) => void;
      }
    ).on?.('error', (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('Idle MySQL pool client recycled:', msg);
    });
  }
  return global._mysqlPool;
}

export const pgPool: Pool | null = isMysqlDialect() ? null : createPgPool();
export const mysqlPool: mysql.Pool | null = isMysqlDialect() ? createMysqlPool() : null;
export const pool = (pgPool ?? mysqlPool)!;

export const db = (
  isMysqlDialect()
    ? drizzleMysql(mysqlPool!, { schema: mysqlSchema, mode: 'default' })
    : drizzlePg(pgPool!, { schema: pgSchema })
) as unknown as NodePgDatabase<typeof pgSchema>;

export async function executeRawSql(
  sqlText: string
): Promise<{ rows: Record<string, unknown>[] }> {
  if (isMysqlDialect()) {
    const [rows] = await mysqlPool!.query(sqlText);
    return {
      rows: Array.isArray(rows) ? (rows as Record<string, unknown>[]) : [],
    };
  }
  const result = await pgPool!.query(sqlText);
  return {
    rows: (result.rows as Record<string, unknown>[]) || [],
  };
}

const NON_RETRYABLE_DB_CODES = new Set([
  // PostgreSQL
  '28P01', // invalid_password
  '28000', // invalid_authorization_specification
  '42P01', // undefined_table
  '42703', // undefined_column
  '42601', // syntax_error
  '42501', // insufficient_privilege
  // MySQL
  'ER_ACCESS_DENIED_ERROR',
  'ER_DBACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
  'ER_BAD_FIELD_ERROR',
  'ER_PARSE_ERROR',
]);

const RETRYABLE_DB_CODES = new Set([
  // PostgreSQL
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
  // MySQL
  'ER_LOCK_DEADLOCK',
  'ER_LOCK_WAIT_TIMEOUT',
  'ER_CON_COUNT_ERROR',
  'PROTOCOL_CONNECTION_LOST',
  'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR',
  'ECONNRESET',
  'ETIMEDOUT',
]);

function isRetryableDbError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = String((err as { code?: unknown }).code || '');
  if (NON_RETRYABLE_DB_CODES.has(code)) return false;
  if (RETRYABLE_DB_CODES.has(code)) return true;
  const msg = String((err as { message?: unknown }).message || '').toLowerCase();
  return (
    msg.includes('deadlock') ||
    msg.includes('lock wait timeout') ||
    msg.includes('connection terminated') ||
    msg.includes('connection closed') ||
    msg.includes('connection lost') ||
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
