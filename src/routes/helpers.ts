import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.ts';

export function sendServerError(res: Response, label: string, err: unknown) {
  console.error(label, err);
  const dbCode =
    (err as { code?: string; cause?: { code?: string } })?.code ??
    (err as { cause?: { code?: string } })?.cause?.code;
  if (dbCode === '23505' || dbCode === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }
  if (
    dbCode === '23503' ||
    dbCode === 'ER_ROW_IS_REFERENCED_2' ||
    dbCode === 'ER_NO_REFERENCED_ROW_2' ||
    dbCode === 'ER_ROW_IS_REFERENCED' ||
    dbCode === 'ER_NO_REFERENCED_ROW'
  ) {
    return res.status(409).json({
      error: 'This record cannot be modified or removed because other records depend on it.',
    });
  }
  if (
    dbCode === '22P02' ||
    dbCode === 'ER_TRUNCATED_WRONG_VALUE' ||
    dbCode === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD' ||
    dbCode === 'ER_BAD_NULL_ERROR'
  ) {
    return res.status(400).json({ error: 'Invalid identifier or input format provided.' });
  }
  if (
    dbCode === 'ECONNREFUSED' ||
    dbCode === 'ENOTFOUND' ||
    dbCode === 'ETIMEDOUT' ||
    dbCode === '28P01' ||
    dbCode === '3D000' ||
    dbCode === 'ER_ACCESS_DENIED_ERROR' ||
    dbCode === 'ER_DBACCESS_DENIED_ERROR' ||
    dbCode === 'ER_BAD_DB_ERROR' ||
    dbCode === 'PROTOCOL_CONNECTION_LOST'
  ) {
    return res.status(503).json({
      error: 'Cloud database is temporarily unavailable. Check DATABASE_URL in environment settings.',
    });
  }
  return res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
}

export function requireRole(req: AuthRequest, res: Response, role: string): boolean {
  if (!req.dbUser || req.dbUser.linkedRole !== role) {
    res.status(403).json({ error: `Forbidden: Requires ${role} portal access.` });
    return false;
  }
  return true;
}

export function parsePositiveInt(raw: unknown): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function toUpperName(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();
}
