import { and, asc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/index.ts';
import { demoVersionRequests, pricingPlans, schools } from '../db/schema.ts';
import { ensureSeeded } from '../db/seed.ts';
import { sendServerError } from './helpers.ts';

export const publicRouter = Router();

publicRouter.get('/landing', async (_req, res) => {
  try {
    await ensureSeeded();
    const [partnerSchools, demoSchools, plans] = await Promise.all([
      db
        .select({
          id: schools.id,
          schoolName: schools.schoolName,
          schoolCode: schools.schoolCode,
          schoolLevel: schools.schoolLevel,
          district: schools.district,
          province: schools.province,
          isSuspended: schools.isSuspended,
        })
        .from(schools)
        .where(and(eq(schools.isDeleted, 0), eq(schools.isDemo, 0)))
        .orderBy(asc(schools.schoolName)),
      db
        .select({
          id: schools.id,
          schoolName: schools.schoolName,
          schoolCode: schools.schoolCode,
          schoolLevel: schools.schoolLevel,
          district: schools.district,
          province: schools.province,
          isSuspended: schools.isSuspended,
        })
        .from(schools)
        .where(and(eq(schools.isDeleted, 0), eq(schools.isDemo, 1)))
        .orderBy(asc(schools.schoolName)),
      db
        .select()
        .from(pricingPlans)
        .where(eq(pricingPlans.isActive, 1))
        .orderBy(asc(pricingPlans.sortOrder)),
    ]);

    res.json({
      partnerSchools,
      demoSchools,
      pricingPlans: plans,
      adminContact: {
        name: 'Super Admin',
        email: 'admin@edulincore.com',
        supportEmail: 'support@edulincore.com',
        phoneNumber: '+260 977 323 918',
      },
    });
  } catch (err) {
    sendServerError(res, 'Public landing fetch failed:', err);
  }
});

publicRouter.post('/demo-version-request', async (req, res) => {
  try {
    await ensureSeeded();
    const requesterName = String(req.body?.requesterName ?? '').trim();
    const organizationName = String(req.body?.organizationName ?? '').trim();
    const organizationType = String(req.body?.organizationType ?? 'school_secondary').trim();
    const district = String(req.body?.district ?? '').trim() || null;
    const email = String(req.body?.email ?? '').trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? '').trim();
    const demoRoleUsed = String(req.body?.demoRoleUsed ?? '').trim() || null;
    const message = String(req.body?.message ?? '').trim() || null;

    if (!requesterName || !organizationName || !phoneNumber) {
      return res.status(400).json({
        error: 'Your name, school or office name, and phone number are required.',
      });
    }

    const allowedTypes = new Set([
      'school_primary',
      'school_secondary',
      'school_combined',
      'debs_district',
      'district_admin_office',
      'peo_province',
    ]);
    const cleanType = allowedTypes.has(organizationType) ? organizationType : 'school_secondary';

    const [created] = await db
      .insert(demoVersionRequests)
      .values({
        requesterName,
        organizationName,
        organizationType: cleanType,
        district,
        email,
        phoneNumber,
        demoRoleUsed,
        message,
        status: 'new',
      })
      .returning();

    res.status(201).json({
      success: true,
      request: created,
      message:
        'Your request for the full version has been sent to the Super Admin. You can also reach us directly on +260 977 323 918 or admin@edulincore.com.',
    });
  } catch (err) {
    sendServerError(res, 'Demo version request submission failed:', err);
  }
});
