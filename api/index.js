let cachedHandlerPromise = null;

export default async function vercelHandler(req, res) {
  try {
    if (!cachedHandlerPromise) {
      cachedHandlerPromise = import('./_bundle.mjs').then((mod) => mod.default);
    }
    const handler = await cachedHandlerPromise;
    return await handler(req, res);
  } catch (err) {
    cachedHandlerPromise = null;
    console.error('Vercel API invocation error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          error:
            'API invocation failed. Check DATABASE_URL / MYSQL_URL / POSTGRES_URL in Vercel Environment Variables.',
        })
      );
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}
