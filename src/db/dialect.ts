export type SqlDialect = 'postgresql' | 'mysql';

export function resolveDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL?.trim() ||
    process.env.MYSQL_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.NEON_DATABASE_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    undefined
  );
}

export function resolveUnpooledDatabaseUrl(): string | undefined {
  return (
    process.env.DATABASE_URL_UNPOOLED?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    process.env.MYSQL_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_URL?.trim() ||
    process.env.NEON_DATABASE_URL?.trim() ||
    undefined
  );
}

export function getSqlDialect(): SqlDialect {
  const explicit = (process.env.DB_DIALECT || process.env.SQL_DIALECT || '').trim().toLowerCase();
  if (explicit === 'mysql' || explicit === 'mariadb') {
    return 'mysql';
  }
  if (explicit === 'postgres' || explicit === 'postgresql' || explicit === 'pg') {
    return 'postgresql';
  }

  const url = (resolveDatabaseUrl() || '').toLowerCase();
  if (url.startsWith('mysql://') || url.startsWith('mysql2://')) {
    return 'mysql';
  }
  if (
    url.startsWith('postgres://') ||
    url.startsWith('postgresql://')
  ) {
    return 'postgresql';
  }

  if (process.env.MYSQL_HOST?.trim() && !process.env.PGHOST?.trim()) {
    return 'mysql';
  }

  return 'postgresql';
}

export function isMysqlDialect(): boolean {
  return getSqlDialect() === 'mysql';
}
