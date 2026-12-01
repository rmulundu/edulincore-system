import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express from 'express';
import { pool, withDbRetry } from './db/index.ts';
import { ensureSeeded } from './db/seed.ts';
import { adminRouter } from './routes/adminRoutes.ts';
import { authRouter } from './routes/authRoutes.ts';
import { debsRouter } from './routes/debsRoutes.ts';
import { districtAdminRouter } from './routes/districtAdminRoutes.ts';
import { headteacherRouter } from './routes/headteacherRoutes.ts';
import { itRouter } from './routes/itRoutes.ts';
import { parentRouter } from './routes/parentRoutes.ts';
import { peoRouter } from './routes/peoRoutes.ts';
import { publicRouter } from './routes/publicRoutes.ts';
import { studentRouter } from './routes/studentRoutes.ts';
import { teacherRouter } from './routes/teacherRoutes.ts';

dotenv.config();

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'edulincore' });
  });

  app.get('/api/health/db', async (_req, res) => {
    try {
      await ensureSeeded();
      const result = await withDbRetry(() =>
        pool.query(
          "SELECT COUNT(*)::int AS table_count FROM information_schema.tables WHERE table_schema = 'public'"
        )
      );
      const tableCount = Number(result.rows?.[0]?.table_count ?? 0);
      res.json({
        status: 'ok',
        service: 'edulincore',
        database: 'connected',
        tableCount,
      });
    } catch (err) {
      console.error('Database health check failed:', err);
      res.status(503).json({
        status: 'error',
        service: 'edulincore',
        database: 'disconnected',
        error: 'Cloud database is not configured or unreachable.',
      });
    }
  });

  app.get('/edulincore-deploy-bundle.zip', (_req, res) => {
    const zipPath = path.resolve(process.cwd(), 'downloads', 'edulincore-deploy-bundle.zip');
    if (!fs.existsSync(zipPath)) {
      return res.status(404).json({ error: 'Deployment bundle not generated yet.' });
    }
    return res.download(zipPath, 'edulincore-deploy-bundle.zip');
  });

  app.use('/api/public', publicRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/district-admin', districtAdminRouter);
  app.use('/api/peo', peoRouter);
  app.use('/api/debs', debsRouter);
  app.use('/api/headteacher', headteacherRouter);
  app.use('/api/it', itRouter);
  app.use('/api/teacher', teacherRouter);
  app.use('/api/student', studentRouter);
  app.use('/api/parent', parentRouter);

  return app;
}
