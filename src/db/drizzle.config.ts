import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';
import {
  isMysqlDialect,
  resolveUnpooledDatabaseUrl,
} from './dialect.ts';

dotenv.config();

const mysqlMode = isMysqlDialect();
const databaseUrl = resolveUnpooledDatabaseUrl();
const sqlHost =
  process.env.SQL_HOST?.trim() ||
  (mysqlMode ? process.env.MYSQL_HOST?.trim() : process.env.PGHOST?.trim());
const sqlPort = Number(
  process.env.SQL_PORT?.trim() ||
    (mysqlMode ? process.env.MYSQL_PORT?.trim() : process.env.PGPORT?.trim()) ||
    (mysqlMode ? 3306 : 5432)
);
const sqlDbName =
  process.env.SQL_DB_NAME?.trim() ||
  (mysqlMode ? process.env.MYSQL_DATABASE?.trim() : process.env.PGDATABASE?.trim());
const user =
  process.env.SQL_ADMIN_USER?.trim() ||
  process.env.SQL_USER?.trim() ||
  (mysqlMode ? process.env.MYSQL_USER?.trim() : process.env.PGUSER?.trim());
const password =
  process.env.SQL_ADMIN_PASSWORD?.trim() ||
  process.env.SQL_PASSWORD?.trim() ||
  (mysqlMode ? process.env.MYSQL_PASSWORD?.trim() : process.env.PGPASSWORD?.trim());

if (!databaseUrl) {
  if (!sqlHost) {
    throw new Error(
      'DATABASE_URL, MYSQL_URL, POSTGRES_URL, MYSQL_HOST, or SQL_HOST must be set in environment variables.'
    );
  }
  if (!sqlDbName) {
    throw new Error('DATABASE_URL, MYSQL_DATABASE, or SQL_DB_NAME must be set in environment variables.');
  }
  if (!user) {
    throw new Error('DATABASE_URL, MYSQL_USER, or SQL_ADMIN_USER must be set in environment variables.');
  }
  if (!password) {
    throw new Error('DATABASE_URL, MYSQL_PASSWORD, or SQL_ADMIN_PASSWORD must be set in environment variables.');
  }
}

export default defineConfig({
  schema: mysqlMode ? './src/db/schema.mysql.ts' : './src/db/schema.pg.ts',
  out: './drizzle',
  dialect: mysqlMode ? 'mysql' : 'postgresql',
  ...(mysqlMode ? {} : { schemaFilter: ['public'] }),
  dbCredentials: databaseUrl
    ? { url: mysqlMode ? databaseUrl.replace(/^mysql2:\/\//i, 'mysql://') : databaseUrl }
    : {
        host: sqlHost!,
        port: sqlPort,
        user: user!,
        password: password!,
        database: sqlDbName!,
        ...(mysqlMode ? {} : { ssl: false }),
      },
  verbose: true,
});
