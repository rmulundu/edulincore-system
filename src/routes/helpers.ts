import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.ts';

export function sendServerError(res: Response, label: string, err: unknown) {
  console.error(label, err);
  const pgCode =
    (err as { code?: string; cause?: { code?: string } })?.code ??
    (err as { cause?: { code?: string } })?.cause?.code;
  if (pgCode === '23505') {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }
  if (pgCode === '23503') {
    return res.status(409).json({
      error: 'This record cannot be modified or removed because other records depend on it.',
    });
  }
  if (pgCode === '22P02') {
    return res.status(400).json({ error: 'Invalid identifier or input format provided.' });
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
