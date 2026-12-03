import { build } from 'esbuild';
import path from 'path';

const outfile = path.resolve(process.cwd(), 'api', '_bundle.mjs');

await build({
  entryPoints: [path.resolve(process.cwd(), 'src', 'vercel-entry.ts')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  outfile,
  sourcemap: false,
  logLevel: 'info',
});

console.log('[build-vercel-api] Bundled api/_bundle.mjs successfully.');
