import { createRequire } from 'module';

const require = createRequire(import.meta.url);
let cachedHandler = null;

export default async function vercelHandler(req, res) {
  try {
    if (!cachedHandler) {
      const mod = require('./_bundle.cjs');
      cachedHandler = mod && typeof mod === 'object' && 'default' in mod ? mod.default : mod;
    }
    return await cachedHandler(req, res);
  } catch (err) {
    cachedHandler = null;
    console.error('Vercel API invocation error:', err);
    const rawMsg = err instanceof Error ? err.message : String(err ?? 'Unknown error');
    const safeMsg = rawMsg.replace(/(postgres(?:ql)?|mysql2?):\/\/[^@\s]+@/gi, '$1://***:***@');
    const code = err && typeof err === 'object' && 'code' in err ? String(err.code || '') : '';
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error:
            'API invocation failed. Check DATABASE_URL / MYSQL_URL / POSTGRES_URL in Vercel Environment Variables.',
          code: code || undefined,
          details: safeMsg,
        })
      );
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}
