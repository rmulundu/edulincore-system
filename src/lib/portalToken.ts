import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { db, withDbRetry } from '../db/index.ts';
import { users } from '../db/schema.ts';

export const SYSTEM_SESSION_KEY_UID = '__system_session_key__';
const TOKEN_PREFIX = 'edl1.';
const DEFAULT_TTL_SECONDS = 12 * 60 * 60;

export interface PortalTokenPayload {
  uid: string;
  role: string;
  schoolId: number | null;
  entityId: number;
  email: string;
  displayName: string | null;
  iat: number;
  exp: number;
}

let cachedSigningKey: Buffer | null = null;
let keyInitPromise: Promise<Buffer> | null = null;

async function getSigningKey(): Promise<Buffer> {
  if (cachedSigningKey) return cachedSigningKey;

  const envSecret = process.env.SESSION_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    cachedSigningKey = crypto.createHash('sha256').update(envSecret).digest();
    return cachedSigningKey;
  }

  if (!keyInitPromise) {
    keyInitPromise = (async () => {
      try {
        return await withDbRetry(async () => {
          const [existing] = await db
            .select({ displayName: users.displayName })
            .from(users)
            .where(eq(users.uid, SYSTEM_SESSION_KEY_UID))
            .limit(1);

          if (existing?.displayName && /^[a-f0-9]{64}$/i.test(existing.displayName)) {
            const buf = Buffer.from(existing.displayName, 'hex');
            cachedSigningKey = buf;
            return buf;
          }

          const generatedHex = crypto.randomBytes(32).toString('hex');
          await db
            .insert(users)
            .values({
              uid: SYSTEM_SESSION_KEY_UID,
              email: 'system-key@edulincore.internal',
              displayName: generatedHex,
            })
            .onConflictDoNothing();

          const [confirmed] = await db
            .select({ displayName: users.displayName })
            .from(users)
            .where(eq(users.uid, SYSTEM_SESSION_KEY_UID))
            .limit(1);

          const finalHex =
            confirmed?.displayName && /^[a-f0-9]{64}$/i.test(confirmed.displayName)
              ? confirmed.displayName
              : generatedHex;

          const buf = Buffer.from(finalHex, 'hex');
          cachedSigningKey = buf;
          return buf;
        });
      } catch {
        const fallback = crypto.randomBytes(32);
        cachedSigningKey = fallback;
        return fallback;
      } finally {
        keyInitPromise = null;
      }
    })();
  }

  return keyInitPromise;
}

export function isPortalToken(token: string): boolean {
  return token.startsWith(TOKEN_PREFIX);
}

export async function signPortalToken(input: {
  uid: string;
  role: string;
  schoolId: number | null;
  entityId: number;
  email: string;
  displayName?: string | null;
}): Promise<string> {
  if (!input.uid || input.uid === SYSTEM_SESSION_KEY_UID) {
    throw new Error('Invalid user identifier for token issuance.');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: PortalTokenPayload = {
    uid: input.uid,
    role: input.role,
    schoolId: input.schoolId,
    entityId: input.entityId,
    email: input.email,
    displayName: input.displayName ?? null,
    iat: nowSec,
    exp: nowSec + DEFAULT_TTL_SECONDS,
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signingKey = await getSigningKey();
  const signature = crypto
    .createHmac('sha256', signingKey)
    .update(encodedPayload)
    .digest('base64url');

  return `${TOKEN_PREFIX}${encodedPayload}.${signature}`;
}

export async function verifyPortalToken(token: string): Promise<PortalTokenPayload> {
  if (!token.startsWith(TOKEN_PREFIX)) {
    throw new Error('Invalid portal token prefix.');
  }

  const body = token.slice(TOKEN_PREFIX.length);
  const dotIdx = body.indexOf('.');
  if (dotIdx <= 0 || dotIdx === body.length - 1) {
    throw new Error('Malformed portal token.');
  }

  const encodedPayload = body.slice(0, dotIdx);
  const providedSig = body.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) {
    throw new Error('Malformed portal token segments.');
  }

  const signingKey = await getSigningKey();
  const expectedSig = crypto
    .createHmac('sha256', signingKey)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new Error('Invalid portal token signature.');
  }

  const decoded = JSON.parse(
    Buffer.from(encodedPayload, 'base64url').toString('utf8')
  ) as PortalTokenPayload;

  if (
    !decoded ||
    typeof decoded.uid !== 'string' ||
    !decoded.uid ||
    decoded.uid === SYSTEM_SESSION_KEY_UID ||
    typeof decoded.role !== 'string' ||
    typeof decoded.entityId !== 'number' ||
    typeof decoded.exp !== 'number'
  ) {
    throw new Error('Invalid portal token payload.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (decoded.exp <= nowSec) {
    throw new Error('Portal session token expired.');
  }

  return decoded;
}
