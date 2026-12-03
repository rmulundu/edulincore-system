import { and, asc, eq, sql } from 'drizzle-orm';
import { Router } from 'express';
import { insertIgnore, insertReturning } from '../db/compat.ts';
import { db } from '../db/index.ts';
import { demoVersionRequests, pricingPlans, schools, zambiaDistricts } from '../db/schema.ts';
import { ensureSeeded } from '../db/seed.ts';
import { AuthRequest, requireAuth } from '../middleware/auth.ts';
import {
  ZAMBIA_PROVINCES_AND_DISTRICTS,
  ZAMBIA_PROVINCE_NAMES,
} from '../lib/zambiaCurriculum.ts';
import { sendServerError } from './helpers.ts';

export const publicRouter = Router();

async function buildLocationsPayload() {
  await ensureSeeded();
  const rows = await db
    .select()
    .from(zambiaDistricts)
    .orderBy(asc(zambiaDistricts.province), asc(zambiaDistricts.districtName));

  const map: Record<string, Set<string>> = {};
  for (const p of ZAMBIA_PROVINCE_NAMES) {
    map[p] = new Set<string>();
  }
  for (const seedGroup of ZAMBIA_PROVINCES_AND_DISTRICTS) {
    for (const d of seedGroup.districts) {
      map[seedGroup.province].add(d);
    }
  }
  for (const row of rows) {
    const p = row.province.trim();
    const d = row.districtName.trim();
    if (!p || !d) continue;
    if (!map[p]) map[p] = new Set<string>();
    map[p].add(d);
  }

  const provinces = [
    ...ZAMBIA_PROVINCE_NAMES,
    ...Object.keys(map)
      .filter((p) => !ZAMBIA_PROVINCE_NAMES.includes(p))
      .sort((a, b) => a.localeCompare(b)),
  ];

  const districtsByProvince: Record<string, string[]> = {};
  for (const p of provinces) {
    districtsByProvince[p] = Array.from(map[p] || []).sort((a, b) => a.localeCompare(b));
  }

  return { provinces, districtsByProvince };
}

publicRouter.get('/locations', async (_req, res) => {
  try {
    const payload = await buildLocationsPayload();
    res.json(payload);
  } catch (err) {
    sendServerError(res, 'Locations directory fetch failed:', err);
  }
});

publicRouter.post('/locations/districts', requireAuth, async (req: AuthRequest, res) => {
  try {
    const role = req.dbUser?.linkedRole;
    if (!role || !['admin', 'district_admin', 'peo', 'debs', 'headteacher', 'school_it'].includes(role)) {
      return res.status(403).json({ error: 'Only authorized administrators can add districts.' });
    }

    const rawProvince = String(req.body?.province ?? '').trim();
    const rawDistrict = String(req.body?.districtName ?? req.body?.district ?? '').trim();

    const matchedProvince = ZAMBIA_PROVINCE_NAMES.find(
      (p) => p.toLowerCase() === rawProvince.toLowerCase()
    );
    const province = matchedProvince || rawProvince;

    if (!province || province.length < 3 || province.length > 60) {
      return res.status(400).json({ error: 'Please select a valid Zambian province.' });
    }
    if (!rawDistrict || rawDistrict.length < 2 || rawDistrict.length > 80) {
      return res.status(400).json({ error: 'District name must be between 2 and 80 characters.' });
    }
    if (!/^[a-zA-Z0-9\s'-]+$/.test(rawDistrict)) {
      return res.status(400).json({
        error: 'District name contains invalid characters. Use letters, spaces, hyphens, or apostrophes.',
      });
    }

    await ensureSeeded();

    // Check if already exists case-insensitively
    const [existing] = await db
      .select()
      .from(zambiaDistricts)
      .where(
        and(
          sql`LOWER(${zambiaDistricts.province}) = LOWER(${province})`,
          sql`LOWER(${zambiaDistricts.districtName}) = LOWER(${rawDistrict})`
        )
      )
      .limit(1);

    if (!existing) {
      await insertIgnore(db, zambiaDistricts, {
        province,
        districtName: rawDistrict,
        isCustom: 1,
      });
    }

    const payload = await buildLocationsPayload();
    return res.status(existing ? 200 : 201).json({
      success: true,
      province,
      districtName: existing ? existing.districtName : rawDistrict,
      alreadyExisted: Boolean(existing),
      ...payload,
    });
  } catch (err) {
    sendServerError(res, 'Add district failed:', err);
  }
});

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

    const [created] = await insertReturning(db, demoVersionRequests, {
      requesterName,
      organizationName,
      organizationType: cleanType,
      district,
      email,
      phoneNumber,
      demoRoleUsed,
      message,
      status: 'new',
    });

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
