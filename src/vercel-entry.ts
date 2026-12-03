import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp } from './app.ts';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch (err) {
    console.error('Unhandled API handler error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error: 'An unexpected server error occurred. Verify Neon database environment variables.',
        })
      );
    }
  }
}
