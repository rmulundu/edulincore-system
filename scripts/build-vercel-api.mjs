import { build } from 'esbuild';
import path from 'path';

const outfile = path.resolve(process.cwd(), 'api', '_bundle.cjs');

await build({
  entryPoints: [path.resolve(process.cwd(), 'src', 'vercel-entry.ts')],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  packages: 'external',
  outfile,
  sourcemap: false,
  logLevel: 'info',
});

console.log('[build-vercel-api] Bundled api/_bundle.cjs successfully.');
