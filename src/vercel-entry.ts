import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp } from './app.ts';

const app = createApiApp();

function normalizeVercelRequestUrl(req: IncomingMessage): void {
  const rawUrl = req.url || '/';
  const qIndex = rawUrl.indexOf('?');
  if (qIndex === -1) return;

  const pathname = rawUrl.slice(0, qIndex);
  const queryString = rawUrl.slice(qIndex + 1);
  const params = new URLSearchParams(queryString);
  const rewrittenPath = params.get('__vercel_path');

  if (!rewrittenPath) return;

  params.delete('__vercel_path');
  const remainingQuery = params.toString();

  const targetPath =
    pathname === '/api' || pathname === '/api/' || pathname === '/api/index' || pathname === '/api/index.js'
      ? `/api/${rewrittenPath.replace(/^\/+/, '')}`
      : pathname;

  req.url = remainingQuery ? `${targetPath}?${remainingQuery}` : targetPath;
}

export default function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };

    if (res.writableEnded) {
      finish();
      return;
    }

    res.once('finish', finish);
    res.once('close', finish);

    try {
      normalizeVercelRequestUrl(req);
      app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
    } catch (err) {
      console.error('Unhandled API handler error:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error:
              'An unexpected server error occurred. Verify DATABASE_URL / MYSQL_URL environment variables.',
          })
        );
      } else if (!res.writableEnded) {
        res.end();
      }
      finish();
    }
  });
}
