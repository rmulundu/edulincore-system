import bcrypt from 'bcryptjs';
import { and, count, eq } from 'drizzle-orm';
import { db, withDbRetry } from './index.ts';
import {
  admins,
  classNames,
  debsFollowups,
  debsOfficers,
  districtAdmins,
  gradeLevels,
  headteachers,
  marks,
  parents,
  parentStudents,
  peoDirectives,
  peoOfficers,
  pricingPlans,
  schoolIt,
  schoolPayments,
  schoolPaymentSubmissions,
  schools,
  studentEnrollments,
  students,
  subjects,
  teacherAssignments,
  teachers,
} from './schema.ts';
import {
  extractSchoolNumericCode,
  formatGeneratedStudentId,
} from '../services/schoolManagementService.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = withDbRetry(() => runSeed()).catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function seedDebsAndDistrictDepth(): Promise<void> {
  // Remove legacy 'All Districts' account if it exists from an earlier seed
  await db.delete(debsOfficers).where(eq(debsOfficers.email, 'debs.all@edulincore.com'));

  const staffPassHash = await bcrypt.hash('123456', 10);

  await db
    .insert(debsOfficers)
    .values([
      {
        fullName: 'KALUBA Mwape',
        email: 'debs@mansa.edu.zm',
        phoneNumber: '0977800800',
        district: 'Mansa',
        province: 'Luapula',
        officeTitle: 'District Education Board Secretary (DEBS)',
        passwordHash: staffPassHash,
        requiresReset: 0,
        isActive: 1,
      },
    ])
    .onConflictDoNothing();

  // Add 2025 Term 3 comparison baseline for Mansa Secondary School if none exist for 2025
  const [mansaSec] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'Mansa Secondary School'))
    .limit(1);

  if (mansaSec) {
    const existing2025 = await db
      .select({ value: count() })
      .from(studentEnrollments)
      .where(and(eq(studentEnrollments.schoolId, mansaSec.id), eq(studentEnrollments.academicYear, '2025')));

    if (Number(existing2025[0]?.value ?? 0) === 0) {
      const mansaStudents = await db
        .select()
        .from(students)
        .where(eq(students.schoolId, mansaSec.id));
      const mansaSubjects = await db
        .select()
        .from(subjects)
        .where(eq(subjects.schoolId, mansaSec.id));
      const mansaTeachers = await db
        .select()
        .from(teachers)
        .where(eq(teachers.schoolId, mansaSec.id));

      if (mansaStudents.length > 0 && mansaSubjects.length > 0) {
        const enr2025 = await db
          .insert(studentEnrollments)
          .values(
            mansaStudents.map((s) => ({
              studentId: s.id,
              schoolId: mansaSec.id,
              academicYear: '2025',
              gradeLevel: 'Form 2',
              className: 'A',
              promotionStatus: 'Promoted',
              verificationStatus: 'Verified',
            }))
          )
          .returning();

        const tId = mansaTeachers[0]?.id ?? null;
        const histMarks: Array<typeof marks.$inferInsert> = [];
        enr2025.forEach((enr, sIdx) => {
          mansaSubjects.forEach((sub, subIdx) => {
            const base = Math.max(32, Math.min(89, 54 + ((sIdx * 9 + subIdx * 7) % 34) - 6));
            const isAbs = sIdx === 4 && subIdx === 2;
            for (const [aType, offset] of [
              ['Test 1', -4],
              ['Test 2', -1],
              ['End of Term Test', 0],
            ] as const) {
              histMarks.push({
                schoolId: mansaSec.id,
                enrollmentId: enr.id,
                studentId: enr.studentId,
                studentIdNumber: mansaStudents[sIdx].studentIdNumber,
                teacherId: tId,
                subjectId: sub.id,
                className: 'A',
                academicYear: '2025',
                term: 'Term 3',
                assessmentType: aType,
                score: isAbs ? 0 : Math.max(15, Math.min(98, base + offset)),
                absent: isAbs ? 1 : 0,
                enteredBy: tId,
              });
            }
          });
        });
        if (histMarks.length > 0) {
          await db.insert(marks).values(histMarks);
        }
      }
    }
  }

  // Ensure a 2nd Mansa Secondary Campus exists for meaningful DEBS cross-school grade/subject comparisons
  const [existingMatanda] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'Matanda Secondary School'))
    .limit(1);

  if (!existingMatanda) {
    const [secPlan] = await db
      .select()
      .from(pricingPlans)
      .where(eq(pricingPlans.planCode, 'SEC-TERM'))
      .limit(1);

    const [matanda] = await db
      .insert(schools)
      .values({
        pricingPlanId: secPlan?.id ?? null,
        schoolName: 'Matanda Secondary School',
        schoolCode: 'MAT-004',
        schoolLevel: 'secondary',
        district: 'Mansa',
        province: 'Luapula',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
      })
      .returning();

    await db.insert(headteachers).values({
      schoolId: matanda.id,
      fullName: 'BWALYA Patrick',
      email: 'head.matanda@mansa.edu.zm',
      phoneNumber: '0977100400',
      gender: 'Male',
      passwordHash: staffPassHash,
      requiresReset: 0,
      mustChangePassword: 0,
    });

    await db.insert(schoolIt).values({
      schoolId: matanda.id,
      fullName: 'MWILA Dorcas',
      email: 'it.matanda@mansa.edu.zm',
      phoneNumber: '0977200400',
      gender: 'Female',
      passwordHash: staffPassHash,
      forcePasswordChange: 0,
      requiresReset: 0,
    });

    const [matTeacher] = await db
      .insert(teachers)
      .values({
        schoolId: matanda.id,
        fullName: 'LUBINDA Cephas',
        email: 'teacher.matanda@mansa.edu.zm',
        phoneNumber: '0977300400',
        gender: 'Male',
        level: 'secondary',
        passwordHash: staffPassHash,
      })
      .returning();

    await db.insert(gradeLevels).values([
      { schoolId: matanda.id, gradeName: 'Form 1' },
      { schoolId: matanda.id, gradeName: 'Form 2' },
      { schoolId: matanda.id, gradeName: 'Form 3' },
    ]);
    await db.insert(classNames).values([
      { schoolId: matanda.id, className: 'A' },
      { schoolId: matanda.id, className: 'B' },
    ]);

    const matSubjects = await db
      .insert(subjects)
      .values([
        { schoolId: matanda.id, subjectName: 'Mathematics', shortName: 'MATH' },
        { schoolId: matanda.id, subjectName: 'English Language', shortName: 'ENG' },
        { schoolId: matanda.id, subjectName: 'Agricultural Science', shortName: 'AGRI' },
        { schoolId: matanda.id, subjectName: 'Computer Studies', shortName: 'COMP' },
        { schoolId: matanda.id, subjectName: 'Biology', shortName: 'BIO' },
      ])
      .returning();

    await db.insert(teacherAssignments).values(
      matSubjects.map((sub) => ({
        schoolId: matanda.id,
        teacherId: matTeacher.id,
        subjectId: sub.id,
        gradeLevel: 'Form 3',
        className: 'A',
      }))
    );

    const matStudents = await db
      .insert(students)
      .values([
        { schoolId: matanda.id, studentIdNumber: '2640001', fullName: 'MULENGA Joyce', gender: 'Female', dob: '2009-03-11', status: 'active' },
        { schoolId: matanda.id, studentIdNumber: '2640002', fullName: 'NKONDE Peter', gender: 'Male', dob: '2009-07-19', status: 'active' },
        { schoolId: matanda.id, studentIdNumber: '2640003', fullName: 'KANGWA Esther', gender: 'Female', dob: '2009-01-25', status: 'active' },
        { schoolId: matanda.id, studentIdNumber: '2640004', fullName: 'BANDA Joseph', gender: 'Male', dob: '2009-05-04', status: 'active' },
        { schoolId: matanda.id, studentIdNumber: '2640005', fullName: 'CHIPILI Alice', gender: 'Female', dob: '2009-10-12', status: 'active' },
      ])
      .returning();

    const matEnr = await db
      .insert(studentEnrollments)
      .values(
        matStudents.map((s) => ({
          studentId: s.id,
          schoolId: matanda.id,
          academicYear: '2026',
          gradeLevel: 'Form 3',
          className: 'A',
          promotionStatus: 'Pending',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    // Note: Mathematics intentionally low & End of Term missing on Computer Studies to give realistic DEBS insights
    const matMatrix = [
      [34, 62, 74, 68, 56], // Joyce
      [29, 55, 69, 0, 48],  // Peter (0 = absent COMP)
      [41, 71, 78, 72, 64], // Esther
      [26, 48, 63, 0, 38],  // Joseph (0 = absent COMP)
      [37, 66, 70, 61, 52], // Alice
    ];
    const matMarks: Array<typeof marks.$inferInsert> = [];
    matEnr.forEach((enr, sIdx) => {
      matSubjects.forEach((sub, subIdx) => {
        const val = matMatrix[sIdx][subIdx];
        const isAbs = val === 0;
        // Record Test 1 & End of Term Test (except Computer Studies missing End of Term)
        matMarks.push({
          schoolId: matanda.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: matStudents[sIdx].studentIdNumber,
          teacherId: matTeacher.id,
          subjectId: sub.id,
          className: 'A',
          academicYear: '2026',
          term: 'Term 1',
          assessmentType: 'Test 1',
          score: isAbs ? 0 : Math.max(12, val - 2),
          absent: isAbs ? 1 : 0,
          enteredBy: matTeacher.id,
        });
        if (sub.shortName !== 'COMP') {
          matMarks.push({
            schoolId: matanda.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: matStudents[sIdx].studentIdNumber,
            teacherId: matTeacher.id,
            subjectId: sub.id,
            className: 'A',
            academicYear: '2026',
            term: 'Term 1',
            assessmentType: 'End of Term Test',
            score: isAbs ? 0 : val,
            absent: isAbs ? 1 : 0,
            enteredBy: matTeacher.id,
          });
        }
      });
    });
    await db.insert(marks).values(matMarks);

    const [mansaDebs] = await db
      .select({ id: debsOfficers.id })
      .from(debsOfficers)
      .where(eq(debsOfficers.district, 'Mansa'))
      .limit(1);

    if (mansaDebs) {
      await db.insert(debsFollowups).values({
        debsOfficerId: mansaDebs.id,
        schoolId: matanda.id,
        district: 'Mansa',
        academicYear: '2026',
        term: 'Term 1',
        category: 'poor_subject_performance',
        subjectOrGrade: 'Mathematics (Form 3)',
        priority: 'critical',
        status: 'open',
        notes: 'Form 3 Mathematics pass rate fell below 40% in Term 1. Submit departmental remedial action plan.',
      });
    }
  }

  await seedPeoAndMultiTermDepth();
  await seedClientDemoSandbox();
}

async function ensureMultiTermMarksForSchool(schoolId: number, teacherOffset = 0): Promise<void> {
  const [schoolStus, schoolSubs, schoolTeachers, enr2025, enr2026] = await Promise.all([
    db.select().from(students).where(eq(students.schoolId, schoolId)),
    db.select().from(subjects).where(eq(subjects.schoolId, schoolId)),
    db.select().from(teachers).where(eq(teachers.schoolId, schoolId)),
    db
      .select()
      .from(studentEnrollments)
      .where(and(eq(studentEnrollments.schoolId, schoolId), eq(studentEnrollments.academicYear, '2025'))),
    db
      .select()
      .from(studentEnrollments)
      .where(and(eq(studentEnrollments.schoolId, schoolId), eq(studentEnrollments.academicYear, '2026'))),
  ]);

  if (schoolStus.length === 0 || schoolSubs.length === 0) return;
  const studentMap = new Map(schoolStus.map((s) => [s.id, s]));
  const fallbackTeacherId = schoolTeachers[teacherOffset]?.id ?? schoolTeachers[0]?.id ?? null;

  const extraTerms: Array<{
    year: string;
    term: string;
    enrs: typeof enr2025;
    delta: number;
  }> = [
    { year: '2025', term: 'Term 1', enrs: enr2025, delta: -6 },
    { year: '2025', term: 'Term 2', enrs: enr2025, delta: -3 },
    { year: '2026', term: 'Term 2', enrs: enr2026, delta: 4 },
  ];

  for (const cfg of extraTerms) {
    if (cfg.enrs.length === 0) continue;
    const [{ value: existingCnt }] = await db
      .select({ value: count() })
      .from(marks)
      .where(
        and(
          eq(marks.schoolId, schoolId),
          eq(marks.academicYear, cfg.year),
          eq(marks.term, cfg.term)
        )
      );
    if (Number(existingCnt) > 0) continue;

    const rows: Array<typeof marks.$inferInsert> = [];
    cfg.enrs.forEach((enr, sIdx) => {
      const stu = studentMap.get(enr.studentId);
      if (!stu) return;
      const isGirl = stu.gender.toLowerCase().startsWith('f');
      schoolSubs.forEach((sub, subIdx) => {
        const genderBias = isGirl ? 3 : -1;
        const base = Math.max(
          28,
          Math.min(94, 56 + ((sIdx * 11 + subIdx * 7) % 30) + cfg.delta + genderBias)
        );
        const isAbs = sIdx === cfg.enrs.length - 1 && subIdx === 1 && cfg.term === 'Term 1';
        for (const [aType, offset] of [
          ['Test 1', -3],
          ['Test 2', 1],
          ['End of Term Test', 0],
        ] as const) {
          rows.push({
            schoolId,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: stu.studentIdNumber,
            teacherId: fallbackTeacherId,
            subjectId: sub.id,
            className: enr.className,
            academicYear: cfg.year,
            term: cfg.term,
            assessmentType: aType,
            score: isAbs ? 0 : Math.max(14, Math.min(99, base + offset)),
            absent: isAbs ? 1 : 0,
            enteredBy: fallbackTeacherId,
          });
        }
      });
    });

    if (rows.length > 0) {
      await db.insert(marks).values(rows).onConflictDoNothing();
    }
  }
}

async function seedPeoAndMultiTermDepth(): Promise<void> {
  const staffPassHash = await bcrypt.hash('123456', 10);
  const demoPassHash = await bcrypt.hash('demo123', 10);

  // Live + Demo PEO accounts
  await db
    .insert(peoOfficers)
    .values([
      {
        fullName: 'MUMBA Musonda',
        email: 'peo@luapula.edu.zm',
        phoneNumber: '0977900900',
        province: 'Luapula',
        officeTitle: 'Provincial Education Officer (PEO)',
        passwordHash: staffPassHash,
        requiresReset: 0,
        isActive: 1,
        isDemo: 0,
      },
      {
        fullName: 'KASONGO Mutale (Demo PEO)',
        email: 'demo.peo@edulincore.com',
        phoneNumber: '0970000050',
        province: 'Demo Province',
        officeTitle: 'Provincial Education Officer (Demo)',
        passwordHash: demoPassHash,
        requiresReset: 0,
        isActive: 1,
        isDemo: 1,
      },
    ])
    .onConflictDoNothing();

  // Second live district in Luapula (Samfya) for provincial district-to-district comparison
  await db
    .insert(debsOfficers)
    .values({
      fullName: 'CHILUFYA Francis',
      email: 'debs@samfya.edu.zm',
      phoneNumber: '0977800810',
      district: 'Samfya',
      province: 'Luapula',
      officeTitle: 'District Education Board Secretary (DEBS)',
      passwordHash: staffPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 0,
    })
    .onConflictDoNothing();

  // Seed District System Administrators (District Technical & Administrative Operations)
  await db
    .insert(districtAdmins)
    .values([
      {
        fullName: 'PHIRI Emmanuel',
        email: 'districtadmin@mansa.edu.zm',
        phoneNumber: '0977850850',
        district: 'Mansa',
        province: 'Luapula',
        officeTitle: 'District System Administrator',
        passwordHash: staffPassHash,
        requiresReset: 0,
        isActive: 1,
        isDemo: 0,
      },
      {
        fullName: 'KABWE Esther',
        email: 'districtadmin@samfya.edu.zm',
        phoneNumber: '0977850860',
        district: 'Samfya',
        province: 'Luapula',
        officeTitle: 'District System Administrator',
        passwordHash: staffPassHash,
        requiresReset: 0,
        isActive: 1,
        isDemo: 0,
      },
      {
        fullName: 'TEMBO Mwila (Demo District Admin)',
        email: 'demo.districtadmin@edulincore.com',
        phoneNumber: '0970000040',
        district: 'Demo District',
        province: 'Demo Province',
        officeTitle: 'District System Administrator (Demo)',
        passwordHash: demoPassHash,
        requiresReset: 0,
        isActive: 1,
        isDemo: 1,
      },
    ])
    .onConflictDoNothing();

  const [existingSamfya] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'Samfya Day Secondary School'))
    .limit(1);

  if (!existingSamfya) {
    const [secPlan] = await db
      .select()
      .from(pricingPlans)
      .where(eq(pricingPlans.planCode, 'SEC-TERM'))
      .limit(1);

    const [samfya] = await db
      .insert(schools)
      .values({
        pricingPlanId: secPlan?.id ?? null,
        schoolName: 'Samfya Day Secondary School',
        schoolCode: 'SAM-005',
        schoolLevel: 'secondary',
        district: 'Samfya',
        province: 'Luapula',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
      })
      .returning();

    await db.insert(headteachers).values({
      schoolId: samfya.id,
      fullName: 'MWANSA Josephine',
      email: 'head.samfya@luapula.edu.zm',
      phoneNumber: '0977100500',
      gender: 'Female',
      passwordHash: staffPassHash,
    });

    await db.insert(schoolIt).values({
      schoolId: samfya.id,
      fullName: 'KASUBA Lawrence',
      email: 'it.samfya@luapula.edu.zm',
      phoneNumber: '0977200500',
      gender: 'Male',
      roleType: 'primary',
      passwordHash: staffPassHash,
    });

    const [samTeacher] = await db
      .insert(teachers)
      .values({
        schoolId: samfya.id,
        fullName: 'CHISHIMBA Martin',
        email: 'teacher.samfya@luapula.edu.zm',
        phoneNumber: '0977300500',
        gender: 'Male',
        level: 'secondary',
        passwordHash: staffPassHash,
      })
      .returning();

    await db.insert(gradeLevels).values([
      { schoolId: samfya.id, gradeName: 'Form 2' },
      { schoolId: samfya.id, gradeName: 'Form 3' },
    ]);
    await db.insert(classNames).values([{ schoolId: samfya.id, className: 'A' }]);

    const samSubjects = await db
      .insert(subjects)
      .values([
        { schoolId: samfya.id, subjectName: 'Mathematics', shortName: 'MATH' },
        { schoolId: samfya.id, subjectName: 'English Language', shortName: 'ENG' },
        { schoolId: samfya.id, subjectName: 'Biology', shortName: 'BIO' },
        { schoolId: samfya.id, subjectName: 'Civic Education', shortName: 'CIV' },
      ])
      .returning();

    await db.insert(teacherAssignments).values(
      samSubjects.map((sub) => ({
        schoolId: samfya.id,
        teacherId: samTeacher.id,
        subjectId: sub.id,
        gradeLevel: 'Form 3',
        className: 'A',
      }))
    );

    const samStudents = await db
      .insert(students)
      .values([
        { schoolId: samfya.id, studentIdNumber: '2650001', fullName: 'MPUNDU Chileshe', gender: 'Female', dob: '2009-02-10', status: 'active' },
        { schoolId: samfya.id, studentIdNumber: '2650002', fullName: 'CHAMA Derrick', gender: 'Male', dob: '2009-04-18', status: 'active' },
        { schoolId: samfya.id, studentIdNumber: '2650003', fullName: 'MWEWA Sylvia', gender: 'Female', dob: '2009-08-27', status: 'active' },
        { schoolId: samfya.id, studentIdNumber: '2650004', fullName: 'KATONGO Elias', gender: 'Male', dob: '2009-11-05', status: 'active' },
      ])
      .returning();

    const enr2026 = await db
      .insert(studentEnrollments)
      .values(
        samStudents.map((s) => ({
          studentId: s.id,
          schoolId: samfya.id,
          academicYear: '2026',
          gradeLevel: 'Form 3',
          className: 'A',
          promotionStatus: 'Pending',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const enr2025 = await db
      .insert(studentEnrollments)
      .values(
        samStudents.map((s) => ({
          studentId: s.id,
          schoolId: samfya.id,
          academicYear: '2025',
          gradeLevel: 'Form 2',
          className: 'A',
          promotionStatus: 'Promoted',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const samMarks: Array<typeof marks.$inferInsert> = [];
    const scores2026 = [
      [58, 70, 66, 74],
      [44, 52, 48, 56],
      [62, 74, 71, 79],
      [35, 48, 41, 52],
    ];
    enr2026.forEach((enr, sIdx) => {
      samSubjects.forEach((sub, subIdx) => {
        const val = scores2026[sIdx][subIdx];
        for (const [term, tDelta] of [
          ['Term 1', 0],
          ['Term 2', 4],
        ] as const) {
          for (const [aType, aOff] of [
            ['Test 1', -2],
            ['Test 2', 1],
            ['End of Term Test', 0],
          ] as const) {
            samMarks.push({
              schoolId: samfya.id,
              enrollmentId: enr.id,
              studentId: enr.studentId,
              studentIdNumber: samStudents[sIdx].studentIdNumber,
              teacherId: samTeacher.id,
              subjectId: sub.id,
              className: 'A',
              academicYear: '2026',
              term,
              assessmentType: aType,
              score: Math.max(15, Math.min(98, val + tDelta + aOff)),
              absent: 0,
              enteredBy: samTeacher.id,
            });
          }
        }
      });
    });

    enr2025.forEach((enr, sIdx) => {
      samSubjects.forEach((sub, subIdx) => {
        const val = Math.max(25, scores2026[sIdx][subIdx] - 7);
        for (const [term, tDelta] of [
          ['Term 1', -3],
          ['Term 2', 0],
          ['Term 3', 3],
        ] as const) {
          for (const [aType, aOff] of [
            ['Test 1', -2],
            ['End of Term Test', 0],
          ] as const) {
            samMarks.push({
              schoolId: samfya.id,
              enrollmentId: enr.id,
              studentId: enr.studentId,
              studentIdNumber: samStudents[sIdx].studentIdNumber,
              teacherId: samTeacher.id,
              subjectId: sub.id,
              className: 'A',
              academicYear: '2025',
              term,
              assessmentType: aType,
              score: Math.max(15, Math.min(96, val + tDelta + aOff)),
              absent: 0,
              enteredBy: samTeacher.id,
            });
          }
        }
      });
    });
    if (samMarks.length > 0) {
      await db.insert(marks).values(samMarks);
    }
  }

  // Enrich Mansa Secondary with multi-term 2025 & 2026 Term 2 marks
  const [mansaSec] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'Mansa Secondary School'))
    .limit(1);
  if (mansaSec) {
    await ensureMultiTermMarksForSchool(mansaSec.id);
  }

  // Seed initial Luapula PEO directive if none exist
  const [luapulaPeo] = await db
    .select()
    .from(peoOfficers)
    .where(eq(peoOfficers.email, 'peo@luapula.edu.zm'))
    .limit(1);
  if (luapulaPeo) {
    const [{ value: dirCount }] = await db
      .select({ value: count() })
      .from(peoDirectives)
      .where(eq(peoDirectives.province, 'Luapula'));
    if (Number(dirCount) === 0) {
      await db.insert(peoDirectives).values([
        {
          peoOfficerId: luapulaPeo.id,
          province: 'Luapula',
          targetDistrict: 'Mansa',
          academicYear: '2026',
          term: 'Term 1',
          category: 'subject_remediation',
          title: 'Provincial STEM & Mathematics Remedial Standard',
          priority: 'critical',
          status: 'issued',
          directiveText:
            'District DEBS office to audit Form 3 Mathematics pass rates across Mansa schools and institute weekly remedial clinics where pass rates trail 55%.',
          dueDate: '2026-05-15',
        },
        {
          peoOfficerId: luapulaPeo.id,
          province: 'Luapula',
          targetDistrict: 'Samfya',
          academicYear: '2026',
          term: 'Term 1',
          category: 'assessment_compliance',
          title: 'Full Assessment Cycle Submission Audit',
          priority: 'high',
          status: 'acknowledged',
          directiveText:
            'Verify Test 1, Test 2, and End of Term Test entries are 100% consolidated before provincial grade-book closure.',
          responseText: 'DEBS Samfya reviewing subject teacher compliance across rural campuses.',
          dueDate: '2026-05-20',
        },
      ]);
    }
  }
}

async function seedClientDemoSandbox(): Promise<void> {
  const demoPassHash = await bcrypt.hash('demo123', 10);

  // 1. Dedicated Demo District DEBS Account
  await db
    .insert(debsOfficers)
    .values({
      fullName: 'CHISHIMBA Evelyn (Demo DEBS)',
      email: 'demo.debs@edulincore.com',
      phoneNumber: '0970000100',
      district: 'Demo District',
      province: 'Demo Province',
      officeTitle: 'District Education Board Secretary (Demo)',
      passwordHash: demoPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 1,
    })
    .onConflictDoNothing();

  const [demoDebs] = await db
    .select({ id: debsOfficers.id })
    .from(debsOfficers)
    .where(eq(debsOfficers.email, 'demo.debs@edulincore.com'))
    .limit(1);

  const [combPlan] = await db
    .select()
    .from(pricingPlans)
    .where(eq(pricingPlans.planCode, 'COMB-ANNUAL'))
    .limit(1);
  const [priPlan] = await db
    .select()
    .from(pricingPlans)
    .where(eq(pricingPlans.planCode, 'PRI-TERM'))
    .limit(1);

  // 2. Primary Client Showcase School (Combined Secondary + Primary)
  const [existingDemoComb] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'EduLinCore Demo Combined School'))
    .limit(1);

  if (!existingDemoComb) {
    const [demoSchool] = await db
      .insert(schools)
      .values({
        pricingPlanId: combPlan?.id ?? null,
        schoolName: 'EduLinCore Demo Combined School',
        schoolCode: 'DEMO-SCH-01',
        schoolLevel: 'combined',
        district: 'Demo District',
        province: 'Demo Province',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
        isDemo: 1,
      })
      .returning();

    await db.insert(headteachers).values({
      schoolId: demoSchool.id,
      fullName: 'MWANSA Rodgers (Demo Head)',
      email: 'demo.head@edulincore.com',
      phoneNumber: '0970000201',
      gender: 'Male',
      passwordHash: demoPassHash,
      requiresReset: 0,
      mustChangePassword: 0,
    });

    await db.insert(schoolIt).values([
      {
        schoolId: demoSchool.id,
        fullName: 'CHANDA Naomi (Demo IT)',
        email: 'demo.it@edulincore.com',
        phoneNumber: '0970000202',
        gender: 'Female',
        roleType: 'primary',
        isActive: 1,
        passwordHash: demoPassHash,
        forcePasswordChange: 0,
        requiresReset: 0,
      },
      {
        schoolId: demoSchool.id,
        fullName: 'KUNDA Patrick (Demo Asst. IT)',
        email: 'demo.assistant@edulincore.com',
        phoneNumber: '0970000203',
        gender: 'Male',
        roleType: 'assistant',
        isActive: 1,
        passwordHash: demoPassHash,
        forcePasswordChange: 0,
        requiresReset: 0,
      },
    ]);

    const demoTeachers = await db
      .insert(teachers)
      .values([
        {
          schoolId: demoSchool.id,
          fullName: 'MULENGA Joseph (Demo Teacher)',
          email: 'demo.teacher@edulincore.com',
          phoneNumber: '0970000204',
          gender: 'Male',
          level: 'secondary',
          passwordHash: demoPassHash,
        },
        {
          schoolId: demoSchool.id,
          fullName: 'BANDA Martha (Demo Primary)',
          email: 'demo.teacher.primary@edulincore.com',
          phoneNumber: '0970000205',
          gender: 'Female',
          level: 'primary',
          passwordHash: demoPassHash,
        },
      ])
      .returning();

    await db.insert(gradeLevels).values([
      { schoolId: demoSchool.id, gradeName: 'Grade 7' },
      { schoolId: demoSchool.id, gradeName: 'Form 1' },
      { schoolId: demoSchool.id, gradeName: 'Form 2' },
      { schoolId: demoSchool.id, gradeName: 'Form 3' },
    ]);
    await db.insert(classNames).values([
      { schoolId: demoSchool.id, className: 'A' },
      { schoolId: demoSchool.id, className: 'B' },
    ]);

    const demoSubs = await db
      .insert(subjects)
      .values([
        { schoolId: demoSchool.id, subjectName: 'Mathematics', shortName: 'MATH' },
        { schoolId: demoSchool.id, subjectName: 'English Language', shortName: 'ENG' },
        { schoolId: demoSchool.id, subjectName: 'Biology', shortName: 'BIO' },
        { schoolId: demoSchool.id, subjectName: 'Chemistry', shortName: 'CHEM' },
        { schoolId: demoSchool.id, subjectName: 'Physics', shortName: 'PHY' },
        { schoolId: demoSchool.id, subjectName: 'Civic Education', shortName: 'CIV' },
        { schoolId: demoSchool.id, subjectName: 'Integrated Science', shortName: 'SCI' },
      ])
      .returning();

    const secSubList = demoSubs.slice(0, 6);
    const priSubList = [demoSubs[0], demoSubs[1], demoSubs[6]];

    await db.insert(teacherAssignments).values([
      ...secSubList.map((sub) => ({
        schoolId: demoSchool.id,
        teacherId: demoTeachers[0].id,
        subjectId: sub.id,
        gradeLevel: 'Form 3',
        className: 'A',
      })),
      ...priSubList.map((sub) => ({
        schoolId: demoSchool.id,
        teacherId: demoTeachers[1].id,
        subjectId: sub.id,
        gradeLevel: 'Grade 7',
        className: 'A',
      })),
    ]);

    const demoSecStudents = await db
      .insert(students)
      .values([
        { schoolId: demoSchool.id, studentIdNumber: '2610001', fullName: 'MWANZA Faith', gender: 'Female', dob: '2009-02-14', status: 'active' },
        { schoolId: demoSchool.id, studentIdNumber: '2610002', fullName: 'BANDA Kelvin', gender: 'Male', dob: '2009-06-21', status: 'active' },
        { schoolId: demoSchool.id, studentIdNumber: '2610003', fullName: 'PHIRI Esther', gender: 'Female', dob: '2009-09-03', status: 'active' },
        { schoolId: demoSchool.id, studentIdNumber: '2610004', fullName: 'LUNGU Brian', gender: 'Male', dob: '2009-04-18', status: 'active' },
        { schoolId: demoSchool.id, studentIdNumber: '2610005', fullName: 'CHANDA Grace', gender: 'Female', dob: '2009-11-27', status: 'active' },
        { schoolId: demoSchool.id, studentIdNumber: '2610006', fullName: 'TEMBO David', gender: 'Male', dob: '2009-01-12', status: 'active' },
      ])
      .returning();

    const demoPriStudents = await db
      .insert(students)
      .values([
        { schoolId: demoSchool.id, studentIdNumber: '2610007', fullName: 'MUMBA Ruth', gender: 'Female', dob: '2014-05-09', status: 'active' },
        { schoolId: demoSchool.id, studentIdNumber: '2610008', fullName: 'SIKAZWE John', gender: 'Male', dob: '2014-08-17', status: 'active' },
      ])
      .returning();

    const [demoParent] = await db
      .insert(parents)
      .values({
        schoolId: demoSchool.id,
        fullName: 'MWANZA Clara (Demo Parent)',
        email: 'demo.parent@edulincore.com',
        phoneNumber: '0970000206',
        relationship: 'Mother',
        passwordHash: demoPassHash,
      })
      .returning();

    if (demoParent && demoSecStudents[0]) {
      await db.insert(parentStudents).values({
        schoolId: demoSchool.id,
        parentId: demoParent.id,
        studentId: demoSecStudents[0].id,
      });
    }

    const enrSec2026 = await db
      .insert(studentEnrollments)
      .values(
        demoSecStudents.map((s) => ({
          studentId: s.id,
          schoolId: demoSchool.id,
          academicYear: '2026',
          gradeLevel: 'Form 3',
          className: 'A',
          promotionStatus: 'Pending',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const enrSec2025 = await db
      .insert(studentEnrollments)
      .values(
        demoSecStudents.map((s) => ({
          studentId: s.id,
          schoolId: demoSchool.id,
          academicYear: '2025',
          gradeLevel: 'Form 2',
          className: 'A',
          promotionStatus: 'Promoted',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const enrPri2026 = await db
      .insert(studentEnrollments)
      .values(
        demoPriStudents.map((s) => ({
          studentId: s.id,
          schoolId: demoSchool.id,
          academicYear: '2026',
          gradeLevel: 'Grade 7',
          className: 'A',
          promotionStatus: 'Pending',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const demoMatrix = [
      [84, 79, 88, 76, 81, 86], // Faith
      [73, 68, 75, 65, 71, 74], // Kelvin
      [91, 87, 92, 83, 89, 90], // Esther
      [48, 53, 45, 42, 0, 56],  // Brian (absent Physics)
      [67, 72, 70, 62, 66, 71], // Grace
      [55, 60, 58, 51, 54, 62], // David
    ];

    const demoMarkRows: Array<typeof marks.$inferInsert> = [];
    enrSec2026.forEach((enr, sIdx) => {
      secSubList.forEach((sub, subIdx) => {
        const base = demoMatrix[sIdx][subIdx];
        const isAbs = base === 0;
        demoMarkRows.push({
          schoolId: demoSchool.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: demoSecStudents[sIdx].studentIdNumber,
          teacherId: demoTeachers[0].id,
          subjectId: sub.id,
          className: 'A',
          academicYear: '2026',
          term: 'Term 1',
          assessmentType: 'Test 1',
          score: isAbs ? 0 : Math.max(15, base - 3),
          absent: isAbs ? 1 : 0,
          enteredBy: demoTeachers[0].id,
        });
        // Leave last 2 students pending on Test 2 so demo teachers see both Pending & Saved workflows
        if (sIdx < 4) {
          demoMarkRows.push({
            schoolId: demoSchool.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: demoSecStudents[sIdx].studentIdNumber,
            teacherId: demoTeachers[0].id,
            subjectId: sub.id,
            className: 'A',
            academicYear: '2026',
            term: 'Term 1',
            assessmentType: 'Test 2',
            score: isAbs ? 0 : Math.min(99, base + 2),
            absent: isAbs ? 1 : 0,
            enteredBy: demoTeachers[0].id,
          });
        }
        demoMarkRows.push({
          schoolId: demoSchool.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: demoSecStudents[sIdx].studentIdNumber,
          teacherId: demoTeachers[0].id,
          subjectId: sub.id,
          className: 'A',
          academicYear: '2026',
          term: 'Term 1',
          assessmentType: 'End of Term Test',
          score: isAbs ? 0 : base,
          absent: isAbs ? 1 : 0,
          enteredBy: demoTeachers[0].id,
        });
      });
    });

    enrSec2025.forEach((enr, sIdx) => {
      secSubList.forEach((sub, subIdx) => {
        const base = Math.max(30, demoMatrix[sIdx][subIdx] - 5);
        const isAbs = demoMatrix[sIdx][subIdx] === 0;
        demoMarkRows.push({
          schoolId: demoSchool.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: demoSecStudents[sIdx].studentIdNumber,
          teacherId: demoTeachers[0].id,
          subjectId: sub.id,
          className: 'A',
          academicYear: '2025',
          term: 'Term 3',
          assessmentType: 'End of Term Test',
          score: isAbs ? 0 : base,
          absent: isAbs ? 1 : 0,
          enteredBy: demoTeachers[0].id,
        });
      });
    });

    enrPri2026.forEach((enr, sIdx) => {
      priSubList.forEach((sub, subIdx) => {
        const score = 72 + sIdx * 6 + subIdx * 4;
        demoMarkRows.push(
          {
            schoolId: demoSchool.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: demoPriStudents[sIdx].studentIdNumber,
            teacherId: demoTeachers[1].id,
            subjectId: sub.id,
            className: 'A',
            academicYear: '2026',
            term: 'Term 1',
            assessmentType: 'Test 1',
            score: Math.min(96, score - 2),
            absent: 0,
            enteredBy: demoTeachers[1].id,
          },
          {
            schoolId: demoSchool.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: demoPriStudents[sIdx].studentIdNumber,
            teacherId: demoTeachers[1].id,
            subjectId: sub.id,
            className: 'A',
            academicYear: '2026',
            term: 'Term 1',
            assessmentType: 'End of Term Test',
            score: Math.min(98, score),
            absent: 0,
            enteredBy: demoTeachers[1].id,
          }
        );
      });
    });

    await db.insert(marks).values(demoMarkRows);
  }

  // 3. Second Demo School in Demo District (for rich DEBS school-to-school comparisons)
  const [existingDemoPri] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'EduLinCore Demo Primary School'))
    .limit(1);

  if (!existingDemoPri) {
    const [priDemoSchool] = await db
      .insert(schools)
      .values({
        pricingPlanId: priPlan?.id ?? null,
        schoolName: 'EduLinCore Demo Primary School',
        schoolCode: 'DEMO-PRI-02',
        schoolLevel: 'primary',
        district: 'Demo District',
        province: 'Demo Province',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
        isDemo: 1,
      })
      .returning();

    await db.insert(headteachers).values({
      schoolId: priDemoSchool.id,
      fullName: 'SIMWINGA Esther (Demo Primary Head)',
      email: 'demo.head.primary@edulincore.com',
      phoneNumber: '0970000301',
      gender: 'Female',
      passwordHash: demoPassHash,
      requiresReset: 0,
      mustChangePassword: 0,
    });

    await db.insert(schoolIt).values({
      schoolId: priDemoSchool.id,
      fullName: 'ZULU Aaron (Demo Senior School IT)',
      email: 'demo.it.primary@edulincore.com',
      phoneNumber: '0970000302',
      gender: 'Male',
      roleType: 'primary',
      isActive: 1,
      passwordHash: demoPassHash,
      forcePasswordChange: 0,
      requiresReset: 0,
    });

    const [priTeacher] = await db
      .insert(teachers)
      .values({
        schoolId: priDemoSchool.id,
        fullName: 'MBEWE Joyce (Demo Primary Teacher)',
        email: 'demo.teacher.pri2@edulincore.com',
        phoneNumber: '0970000303',
        gender: 'Female',
        level: 'primary',
        passwordHash: demoPassHash,
      })
      .returning();

    await db.insert(gradeLevels).values([
      { schoolId: priDemoSchool.id, gradeName: 'Grade 6' },
      { schoolId: priDemoSchool.id, gradeName: 'Grade 7' },
    ]);
    await db.insert(classNames).values([{ schoolId: priDemoSchool.id, className: 'A' }]);

    const priSubs = await db
      .insert(subjects)
      .values([
        { schoolId: priDemoSchool.id, subjectName: 'Mathematics', shortName: 'MATH' },
        { schoolId: priDemoSchool.id, subjectName: 'English', shortName: 'ENG' },
        { schoolId: priDemoSchool.id, subjectName: 'Integrated Science', shortName: 'SCI' },
      ])
      .returning();

    await db.insert(teacherAssignments).values(
      priSubs.map((sub) => ({
        schoolId: priDemoSchool.id,
        teacherId: priTeacher.id,
        subjectId: sub.id,
        gradeLevel: 'Grade 7',
        className: 'A',
      }))
    );

    const priStus = await db
      .insert(students)
      .values([
        { schoolId: priDemoSchool.id, studentIdNumber: '2620001', fullName: 'NKONDE Charity', gender: 'Female', dob: '2014-03-11', status: 'active' },
        { schoolId: priDemoSchool.id, studentIdNumber: '2620002', fullName: 'KANGWA Moses', gender: 'Male', dob: '2014-07-04', status: 'active' },
        { schoolId: priDemoSchool.id, studentIdNumber: '2620003', fullName: 'KALUBA Brenda', gender: 'Female', dob: '2014-09-19', status: 'active' },
        { schoolId: priDemoSchool.id, studentIdNumber: '2620004', fullName: 'CHIPILI Martin', gender: 'Male', dob: '2014-01-25', status: 'active' },
      ])
      .returning();

    const priEnrs = await db
      .insert(studentEnrollments)
      .values(
        priStus.map((s) => ({
          studentId: s.id,
          schoolId: priDemoSchool.id,
          academicYear: '2026',
          gradeLevel: 'Grade 7',
          className: 'A',
          promotionStatus: 'Pending',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const priScores = [
      [38, 64, 59],
      [32, 52, 0],
      [44, 71, 68],
      [29, 49, 44],
    ];
    const priMarks: Array<typeof marks.$inferInsert> = [];
    priEnrs.forEach((enr, sIdx) => {
      priSubs.forEach((sub, subIdx) => {
        const val = priScores[sIdx][subIdx];
        const isAbs = val === 0;
        priMarks.push({
          schoolId: priDemoSchool.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: priStus[sIdx].studentIdNumber,
          teacherId: priTeacher.id,
          subjectId: sub.id,
          className: 'A',
          academicYear: '2026',
          term: 'Term 1',
          assessmentType: 'End of Term Test',
          score: val,
          absent: isAbs ? 1 : 0,
          enteredBy: priTeacher.id,
        });
      });
    });
    await db.insert(marks).values(priMarks);

    if (demoDebs) {
      await db.insert(debsFollowups).values({
        debsOfficerId: demoDebs.id,
        schoolId: priDemoSchool.id,
        district: 'Demo District',
        academicYear: '2026',
        term: 'Term 1',
        category: 'poor_subject_performance',
        subjectOrGrade: 'Mathematics (Grade 7)',
        priority: 'high',
        status: 'open',
        notes: 'Demo sample alert: Grade 7 Mathematics pass rate requires remedial review.',
      });
    }
  }

  // 4. Multi-term depth for EduLinCore Demo Combined School
  const [demoComb] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'EduLinCore Demo Combined School'))
    .limit(1);
  if (demoComb) {
    await ensureMultiTermMarksForSchool(demoComb.id);
  }

  // 5. Second Demo District (Northern Demo District) in Demo Province so Demo PEO compares districts
  await db
    .insert(debsOfficers)
    .values({
      fullName: 'MWAPE Kelvin (Demo North DEBS)',
      email: 'demo.debs.north@edulincore.com',
      phoneNumber: '0970000105',
      district: 'Northern Demo District',
      province: 'Demo Province',
      officeTitle: 'District Education Board Secretary (Demo)',
      passwordHash: demoPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 1,
    })
    .onConflictDoNothing();

  const [existingDemoNorth] = await db
    .select()
    .from(schools)
    .where(eq(schools.schoolName, 'EduLinCore Demo Rural Secondary'))
    .limit(1);

  if (!existingDemoNorth) {
    const [northSchool] = await db
      .insert(schools)
      .values({
        pricingPlanId: combPlan?.id ?? null,
        schoolName: 'EduLinCore Demo Rural Secondary',
        schoolCode: 'DEMO-RUR-03',
        schoolLevel: 'secondary',
        district: 'Northern Demo District',
        province: 'Demo Province',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
        isDemo: 1,
      })
      .returning();

    await db.insert(headteachers).values({
      schoolId: northSchool.id,
      fullName: 'LUNGU Grace (Demo Rural Head)',
      email: 'demo.head.rural@edulincore.com',
      phoneNumber: '0970000401',
      gender: 'Female',
      passwordHash: demoPassHash,
    });

    await db.insert(schoolIt).values({
      schoolId: northSchool.id,
      fullName: 'PHIRI Isaac (Demo Rural Senior IT)',
      email: 'demo.it.rural@edulincore.com',
      phoneNumber: '0970000402',
      gender: 'Male',
      roleType: 'primary',
      passwordHash: demoPassHash,
    });

    const [northTeacher] = await db
      .insert(teachers)
      .values({
        schoolId: northSchool.id,
        fullName: 'KABWE Martha (Demo Rural Teacher)',
        email: 'demo.teacher.rural@edulincore.com',
        phoneNumber: '0970000403',
        gender: 'Female',
        level: 'secondary',
        passwordHash: demoPassHash,
      })
      .returning();

    await db.insert(gradeLevels).values([
      { schoolId: northSchool.id, gradeName: 'Form 2' },
      { schoolId: northSchool.id, gradeName: 'Form 3' },
    ]);
    await db.insert(classNames).values([{ schoolId: northSchool.id, className: 'A' }]);

    const northSubs = await db
      .insert(subjects)
      .values([
        { schoolId: northSchool.id, subjectName: 'Mathematics', shortName: 'MATH' },
        { schoolId: northSchool.id, subjectName: 'English Language', shortName: 'ENG' },
        { schoolId: northSchool.id, subjectName: 'Biology', shortName: 'BIO' },
        { schoolId: northSchool.id, subjectName: 'Physics', shortName: 'PHY' },
      ])
      .returning();

    await db.insert(teacherAssignments).values(
      northSubs.map((sub) => ({
        schoolId: northSchool.id,
        teacherId: northTeacher.id,
        subjectId: sub.id,
        gradeLevel: 'Form 3',
        className: 'A',
      }))
    );

    const northStus = await db
      .insert(students)
      .values([
        { schoolId: northSchool.id, studentIdNumber: '2630001', fullName: 'MULENGA Ruth', gender: 'Female', dob: '2009-01-19', status: 'active' },
        { schoolId: northSchool.id, studentIdNumber: '2630002', fullName: 'BWALYA Samson', gender: 'Male', dob: '2009-05-12', status: 'active' },
        { schoolId: northSchool.id, studentIdNumber: '2630003', fullName: 'CHANDA Lydia', gender: 'Female', dob: '2009-07-08', status: 'active' },
        { schoolId: northSchool.id, studentIdNumber: '2630004', fullName: 'MWILA Patrick', gender: 'Male', dob: '2009-10-22', status: 'active' },
      ])
      .returning();

    const enr2026 = await db
      .insert(studentEnrollments)
      .values(
        northStus.map((s) => ({
          studentId: s.id,
          schoolId: northSchool.id,
          academicYear: '2026',
          gradeLevel: 'Form 3',
          className: 'A',
          promotionStatus: 'Pending',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const enr2025 = await db
      .insert(studentEnrollments)
      .values(
        northStus.map((s) => ({
          studentId: s.id,
          schoolId: northSchool.id,
          academicYear: '2025',
          gradeLevel: 'Form 2',
          className: 'A',
          promotionStatus: 'Promoted',
          verificationStatus: 'Verified',
        }))
      )
      .returning();

    const baseMatrix = [
      [51, 65, 62, 54],
      [42, 55, 50, 0],
      [58, 72, 68, 61],
      [38, 49, 44, 36],
    ];
    const northMarks: Array<typeof marks.$inferInsert> = [];
    enr2026.forEach((enr, sIdx) => {
      northSubs.forEach((sub, subIdx) => {
        const val = baseMatrix[sIdx][subIdx];
        const isAbs = val === 0;
        for (const [term, delta] of [
          ['Term 1', 0],
          ['Term 2', 3],
        ] as const) {
          for (const [aType, aOff] of [
            ['Test 1', -2],
            ['End of Term Test', 0],
          ] as const) {
            northMarks.push({
              schoolId: northSchool.id,
              enrollmentId: enr.id,
              studentId: enr.studentId,
              studentIdNumber: northStus[sIdx].studentIdNumber,
              teacherId: northTeacher.id,
              subjectId: sub.id,
              className: 'A',
              academicYear: '2026',
              term,
              assessmentType: aType,
              score: isAbs ? 0 : Math.max(15, Math.min(98, val + delta + aOff)),
              absent: isAbs ? 1 : 0,
              enteredBy: northTeacher.id,
            });
          }
        }
      });
    });

    enr2025.forEach((enr, sIdx) => {
      northSubs.forEach((sub, subIdx) => {
        const val = baseMatrix[sIdx][subIdx];
        const isAbs = val === 0;
        for (const [term, delta] of [
          ['Term 1', -5],
          ['Term 2', -3],
          ['Term 3', -1],
        ] as const) {
          northMarks.push({
            schoolId: northSchool.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: northStus[sIdx].studentIdNumber,
            teacherId: northTeacher.id,
            subjectId: sub.id,
            className: 'A',
            academicYear: '2025',
            term,
            assessmentType: 'End of Term Test',
            score: isAbs ? 0 : Math.max(15, Math.min(96, val + delta)),
            absent: isAbs ? 1 : 0,
            enteredBy: northTeacher.id,
          });
        }
      });
    });

    if (northMarks.length > 0) {
      await db.insert(marks).values(northMarks);
    }
  }

  // Seed Demo PEO Directives
  const [demoPeo] = await db
    .select()
    .from(peoOfficers)
    .where(eq(peoOfficers.email, 'demo.peo@edulincore.com'))
    .limit(1);
  if (demoPeo) {
    const [{ value: demoDirCount }] = await db
      .select({ value: count() })
      .from(peoDirectives)
      .where(eq(peoDirectives.province, 'Demo Province'));
    if (Number(demoDirCount) === 0) {
      await db.insert(peoDirectives).values([
        {
          peoOfficerId: demoPeo.id,
          province: 'Demo Province',
          targetDistrict: 'Northern Demo District',
          academicYear: '2026',
          term: 'Term 1',
          category: 'gender_equity',
          title: 'Provincial Boys STEM Attendance & Physics Remediation',
          priority: 'high',
          status: 'issued',
          directiveText:
            'Northern Demo District DEBS to monitor male learner Physics attendance and institute peer mentoring for borderline Form 3 candidates.',
          dueDate: '2026-05-30',
        },
        {
          peoOfficerId: demoPeo.id,
          province: 'Demo Province',
          targetDistrict: 'Demo District',
          academicYear: '2026',
          term: 'Term 1',
          category: 'subject_remediation',
          title: 'Primary Mathematics Numeracy Intervention',
          priority: 'critical',
          status: 'acknowledged',
          directiveText:
            'Demo District DEBS to enforce weekly numeracy diagnostic checks for Grade 7 learners at EduLinCore Demo Primary School.',
          responseText: 'District Education Standards Officer assigned to verify weekly remediation logs.',
          dueDate: '2026-05-18',
        },
      ]);
    }
  }

  // Upgrade any legacy hyphenated student IDs (e.g. MSS-2026-001) to YY<schoolCode><serial> (e.g. 2650093)
  const allSchoolsForIdSync = await db.select().from(schools);
  const schoolCodeMap = new Map(
    allSchoolsForIdSync.map((s) => [s.id, extractSchoolNumericCode(s.schoolCode, s.id)])
  );
  const allStudentsForIdSync = await db.select().from(students);
  const usedIdsBySchool = new Map<number, Set<string>>();
  for (const stu of allStudentsForIdSync) {
    const set = usedIdsBySchool.get(stu.schoolId) ?? new Set<string>();
    set.add(stu.studentIdNumber.trim().toUpperCase());
    usedIdsBySchool.set(stu.schoolId, set);
  }
  for (const stu of allStudentsForIdSync) {
    const legacyMatch = stu.studentIdNumber.trim().match(/^[A-Z]+-(\d{4})-(\d+)$/i);
    if (!legacyMatch) continue;
    const yr = legacyMatch[1];
    let serial = parseInt(legacyMatch[2], 10);
    const schoolNumCode = schoolCodeMap.get(stu.schoolId) ?? String(stu.schoolId);
    const usedSet = usedIdsBySchool.get(stu.schoolId) ?? new Set<string>();
    let candidate = formatGeneratedStudentId(yr, schoolNumCode, serial);
    while (usedSet.has(candidate)) {
      serial++;
      candidate = formatGeneratedStudentId(yr, schoolNumCode, serial);
    }
    usedSet.add(candidate);
    usedIdsBySchool.set(stu.schoolId, usedSet);
    await db.update(students).set({ studentIdNumber: candidate }).where(eq(students.id, stu.id));
    await db.update(marks).set({ studentIdNumber: candidate }).where(eq(marks.studentId, stu.id));
  }
}

async function runSeed(): Promise<void> {
  const existingPlans = await db.select({ value: count() }).from(pricingPlans);
  const existingSchools = await db.select({ value: count() }).from(schools);
  const existingAdmins = await db.select({ value: count() }).from(admins);

  if (
    Number(existingPlans[0]?.value ?? 0) > 0 &&
    Number(existingSchools[0]?.value ?? 0) > 0 &&
    Number(existingAdmins[0]?.value ?? 0) > 0
  ) {
    await seedDebsAndDistrictDepth();
    return;
  }

  const adminPassHash = await bcrypt.hash('admin123', 10);
  const staffPassHash = await bcrypt.hash('123456', 10);

  if (Number(existingAdmins[0]?.value ?? 0) === 0) {
    await db
      .insert(admins)
      .values({
        fullName: 'Mulundu Minarm',
        email: 'admin@edulincore.com',
        phoneNumber: '0977323918',
        passwordHash: adminPassHash,
        roleLabel: 'Super Administrator',
        requiresReset: 0,
      })
      .onConflictDoNothing();
  }

  let planSecondaryId = 1;
  let planPrimaryId = 2;

  if (Number(existingPlans[0]?.value ?? 0) === 0) {
    const insertedPlans = await db
      .insert(pricingPlans)
      .values([
        {
          planName: 'Primary School Termly',
          planCode: 'PRI-TERM',
          price: 450,
          billingPeriod: 'term',
          extraMonths: 0,
          description: 'Full primary school marks, report cards, and class analytics.',
          isActive: 1,
          sortOrder: 1,
        },
        {
          planName: 'Secondary School Termly',
          planCode: 'SEC-TERM',
          price: 850,
          billingPeriod: 'term',
          extraMonths: 0,
          description: 'Complete secondary grading, Best-6 aggregate, score sheets & analytics.',
          isActive: 1,
          sortOrder: 2,
        },
        {
          planName: 'Combined Institution Annual',
          planCode: 'COMB-ANNUAL',
          price: 2800,
          billingPeriod: 'annual',
          extraMonths: 1,
          description: 'Unified primary + secondary campus license with priority support.',
          isActive: 1,
          sortOrder: 3,
        },
      ])
      .returning();

    planPrimaryId = insertedPlans[0]?.id ?? 1;
    planSecondaryId = insertedPlans[1]?.id ?? 2;
  } else {
    const allPlans = await db.select().from(pricingPlans);
    planPrimaryId = allPlans[0]?.id ?? 1;
    planSecondaryId = allPlans[1]?.id ?? allPlans[0]?.id ?? 1;
  }

  if (Number(existingSchools[0]?.value ?? 0) > 0) {
    await seedDebsAndDistrictDepth();
    return;
  }

  const insertedSchools = await db
    .insert(schools)
    .values([
      {
        pricingPlanId: planSecondaryId,
        schoolName: 'Mansa Secondary School',
        schoolCode: 'MSS-001',
        schoolLevel: 'secondary',
        district: 'Mansa',
        province: 'Luapula',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
      },
      {
        pricingPlanId: planPrimaryId,
        schoolName: 'Mansa Basic School',
        schoolCode: 'MBS-002',
        schoolLevel: 'primary',
        district: 'Mansa',
        province: 'Luapula',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
      },
      {
        pricingPlanId: planSecondaryId,
        schoolName: 'Batoka Day Secondary School',
        schoolCode: 'BDS-003',
        schoolLevel: 'secondary',
        district: 'Choma',
        province: 'Southern',
        classNamingSystem: 'Alphabetical',
        classNamingType: 'Letters',
        gradeSetupDone: 1,
        isDeleted: 0,
        isSuspended: 0,
      },
    ])
    .returning();

  const secSchool = insertedSchools[0];
  const priSchool = insertedSchools[1];

  // Seed staff for Mansa Secondary School
  await db.insert(headteachers).values([
    {
      schoolId: secSchool.id,
      fullName: 'MWANSA Bwalya',
      email: 'head@mansa.edu.zm',
      phoneNumber: '0977100100',
      gender: 'Male',
      passwordHash: staffPassHash,
      requiresReset: 0,
      mustChangePassword: 0,
    },
    {
      schoolId: priSchool.id,
      fullName: 'CHILUFYA Martha',
      email: 'head.primary@mansa.edu.zm',
      phoneNumber: '0977100101',
      gender: 'Female',
      passwordHash: staffPassHash,
      requiresReset: 0,
      mustChangePassword: 0,
    },
  ]);

  await db.insert(schoolIt).values([
    {
      schoolId: secSchool.id,
      fullName: 'MULENGA Chanda',
      email: 'it@mansa.edu.zm',
      phoneNumber: '0977200200',
      gender: 'Male',
      passwordHash: staffPassHash,
      forcePasswordChange: 0,
      requiresReset: 0,
    },
    {
      schoolId: priSchool.id,
      fullName: 'BANDA Sylvia',
      email: 'it.primary@mansa.edu.zm',
      phoneNumber: '0977200201',
      gender: 'Female',
      passwordHash: staffPassHash,
      forcePasswordChange: 0,
      requiresReset: 0,
    },
  ]);

  const secTeachers = await db
    .insert(teachers)
    .values([
      {
        schoolId: secSchool.id,
        fullName: 'MUTALE Kelvin',
        email: 'teacher@mansa.edu.zm',
        phoneNumber: '0977300300',
        gender: 'Male',
        level: 'secondary',
        passwordHash: staffPassHash,
      },
      {
        schoolId: secSchool.id,
        fullName: 'PHIRI Grace',
        email: 'phiri@mansa.edu.zm',
        phoneNumber: '0977400400',
        gender: 'Female',
        level: 'secondary',
        passwordHash: staffPassHash,
      },
      {
        schoolId: priSchool.id,
        fullName: 'TEMBO Moses',
        email: 'teacher.primary@mansa.edu.zm',
        phoneNumber: '0977500500',
        gender: 'Male',
        level: 'primary',
        passwordHash: staffPassHash,
      },
    ])
    .returning();

  // Grade Levels & Classes
  await db.insert(gradeLevels).values([
    { schoolId: secSchool.id, gradeName: 'Form 1' },
    { schoolId: secSchool.id, gradeName: 'Form 2' },
    { schoolId: secSchool.id, gradeName: 'Form 3' },
    { schoolId: secSchool.id, gradeName: 'Form 4' },
    { schoolId: secSchool.id, gradeName: 'Form 5' },
    { schoolId: priSchool.id, gradeName: 'Grade 5' },
    { schoolId: priSchool.id, gradeName: 'Grade 6' },
    { schoolId: priSchool.id, gradeName: 'Grade 7' },
  ]);

  await db.insert(classNames).values([
    { schoolId: secSchool.id, className: 'A' },
    { schoolId: secSchool.id, className: 'B' },
    { schoolId: secSchool.id, className: 'C' },
    { schoolId: priSchool.id, className: 'A' },
    { schoolId: priSchool.id, className: 'B' },
  ]);

  // Subjects
  const secSubjects = await db
    .insert(subjects)
    .values([
      { schoolId: secSchool.id, subjectName: 'Mathematics', shortName: 'MATH' },
      { schoolId: secSchool.id, subjectName: 'English Language', shortName: 'ENG' },
      { schoolId: secSchool.id, subjectName: 'Biology', shortName: 'BIO' },
      { schoolId: secSchool.id, subjectName: 'Chemistry', shortName: 'CHEM' },
      { schoolId: secSchool.id, subjectName: 'Physics', shortName: 'PHY' },
      { schoolId: secSchool.id, subjectName: 'Civic Education', shortName: 'CIV' },
      { schoolId: secSchool.id, subjectName: 'Geography', shortName: 'GEO' },
    ])
    .returning();

  const priSubjects = await db
    .insert(subjects)
    .values([
      { schoolId: priSchool.id, subjectName: 'Mathematics', shortName: 'MATH' },
      { schoolId: priSchool.id, subjectName: 'English', shortName: 'ENG' },
      { schoolId: priSchool.id, subjectName: 'Integrated Science', shortName: 'SCI' },
      { schoolId: priSchool.id, subjectName: 'Social Studies', shortName: 'SST' },
    ])
    .returning();

  // Teacher Assignments for Mansa Secondary Form 3 A
  await db.insert(teacherAssignments).values([
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[0].id,
      subjectId: secSubjects[0].id,
      gradeLevel: 'Form 3',
      className: 'A',
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[0].id,
      subjectId: secSubjects[4].id,
      gradeLevel: 'Form 3',
      className: 'A',
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[1].id,
      gradeLevel: 'Form 3',
      className: 'A',
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[2].id,
      gradeLevel: 'Form 3',
      className: 'A',
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[3].id,
      gradeLevel: 'Form 3',
      className: 'A',
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[0].id,
      subjectId: secSubjects[5].id,
      gradeLevel: 'Form 3',
      className: 'A',
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[6].id,
      gradeLevel: 'Form 3',
      className: 'A',
    },
    {
      schoolId: priSchool.id,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[0].id,
      gradeLevel: 'Grade 7',
      className: 'A',
    },
    {
      schoolId: priSchool.id,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[1].id,
      gradeLevel: 'Grade 7',
      className: 'A',
    },
  ]);

  // Seed Students & Enrollments
  const secStudentSeed = [
    { idNum: '2610001', name: 'CHANDA Natasha', gender: 'Female', dob: '2009-04-14' },
    { idNum: '2610002', name: 'KABWE Emmanuel', gender: 'Male', dob: '2009-08-22' },
    { idNum: '2610003', name: 'MUSONDA Gift', gender: 'Male', dob: '2009-02-03' },
    { idNum: '2610004', name: 'ZULU Thandiwe', gender: 'Female', dob: '2009-11-19' },
    { idNum: '2610005', name: 'SIKAZWE Brian', gender: 'Male', dob: '2009-06-30' },
    { idNum: '2610006', name: 'LUNGU Beatrice', gender: 'Female', dob: '2009-09-08' },
  ];

  const insertedSecStudents = await db
    .insert(students)
    .values(
      secStudentSeed.map((s) => ({
        schoolId: secSchool.id,
        studentIdNumber: s.idNum,
        fullName: s.name,
        gender: s.gender,
        dob: s.dob,
        status: 'active',
      }))
    )
    .returning();

  const insertedSecEnrollments = await db
    .insert(studentEnrollments)
    .values(
      insertedSecStudents.map((s) => ({
        studentId: s.id,
        schoolId: secSchool.id,
        academicYear: '2026',
        gradeLevel: 'Form 3',
        className: 'A',
        promotionStatus: 'Pending',
        verificationStatus: 'Verified',
      }))
    )
    .returning();

  // Sample Marks for Mansa Secondary Form 3 A (Term 1, 2026)
  const scoreMatrix: number[][] = [
    [82, 78, 86, 74, 79, 88, 76], // Natasha
    [71, 68, 75, 64, 70, 72, 66], // Emmanuel
    [58, 62, 54, 49, 52, 65, 59], // Gift
    [88, 84, 91, 80, 85, 89, 83], // Thandiwe
    [43, 47, 38, 41, 0, 52, 46],  // Brian (0 = absent in Physics)
    [66, 73, 69, 61, 64, 74, 70], // Beatrice
  ];

  const markRows: Array<typeof marks.$inferInsert> = [];
  insertedSecEnrollments.forEach((enr, sIdx) => {
    secSubjects.forEach((sub, subIdx) => {
      const base = scoreMatrix[sIdx][subIdx];
      const teacherId = subIdx === 0 || subIdx === 4 || subIdx === 5 ? secTeachers[0].id : secTeachers[1].id;
      const isAbsent = base === 0;
      const t1 = isAbsent ? 0 : Math.min(100, Math.max(10, base - 3));
      const t2 = isAbsent ? 0 : Math.min(100, Math.max(10, base + 2));
      const eot = isAbsent ? 0 : base;

      for (const [aType, val] of [
        ['Test 1', t1],
        ['Test 2', t2],
        ['End of Term Test', eot],
      ] as const) {
        markRows.push({
          schoolId: secSchool.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: insertedSecStudents[sIdx].studentIdNumber,
          teacherId,
          subjectId: sub.id,
          className: 'A',
          academicYear: '2026',
          term: 'Term 1',
          assessmentType: aType,
          score: val,
          absent: isAbsent ? 1 : 0,
          enteredBy: teacherId,
        });
      }
    });
  });

  await db.insert(marks).values(markRows);

  // Sample Primary Students
  const priStudents = await db
    .insert(students)
    .values([
      {
        schoolId: priSchool.id,
        studentIdNumber: '2620001',
        fullName: 'KASONGO Mercy',
        gender: 'Female',
        dob: '2014-05-12',
        status: 'active',
      },
      {
        schoolId: priSchool.id,
        studentIdNumber: '2620002',
        fullName: 'MUMBA Isaac',
        gender: 'Male',
        dob: '2014-03-21',
        status: 'active',
      },
    ])
    .returning();

  const priEnrollments = await db
    .insert(studentEnrollments)
    .values(
      priStudents.map((s) => ({
        studentId: s.id,
        schoolId: priSchool.id,
        academicYear: '2026',
        gradeLevel: 'Grade 7',
        className: 'A',
        promotionStatus: 'Pending',
        verificationStatus: 'Verified',
      }))
    )
    .returning();

  await db.insert(marks).values([
    {
      schoolId: priSchool.id,
      enrollmentId: priEnrollments[0].id,
      studentId: priStudents[0].id,
      studentIdNumber: priStudents[0].studentIdNumber,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[0].id,
      className: 'A',
      academicYear: '2026',
      term: 'Term 1',
      assessmentType: 'Test 1',
      score: 84,
      absent: 0,
      enteredBy: secTeachers[2].id,
    },
    {
      schoolId: priSchool.id,
      enrollmentId: priEnrollments[1].id,
      studentId: priStudents[1].id,
      studentIdNumber: priStudents[1].studentIdNumber,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[0].id,
      className: 'A',
      academicYear: '2026',
      term: 'Term 1',
      assessmentType: 'Test 1',
      score: 72,
      absent: 0,
      enteredBy: secTeachers[2].id,
    },
  ]);

  // Seed Payments & Submissions
  const insertedPayments = await db
    .insert(schoolPayments)
    .values([
      {
        schoolId: secSchool.id,
        pricingPlanId: planSecondaryId,
        billingPeriod: 'Term 1 2026',
        academicYear: '2026',
        termName: 'Term 1',
        amountDue: 850,
        amountPaid: 500,
        paymentStatus: 'partial',
        paymentDate: '2026-02-10',
        paymentMethod: 'Mobile Money (MTN)',
        paymentReference: 'MM-994821',
        notes: 'Initial deposit for Term 1 license',
      },
      {
        schoolId: priSchool.id,
        pricingPlanId: planPrimaryId,
        billingPeriod: 'Term 1 2026',
        academicYear: '2026',
        termName: 'Term 1',
        amountDue: 450,
        amountPaid: 450,
        paymentStatus: 'paid',
        paymentDate: '2026-01-25',
        paymentMethod: 'Bank Transfer',
        paymentReference: 'ZAN-2026-114',
        notes: 'Paid in full',
      },
    ])
    .returning();

  await db.insert(schoolPaymentSubmissions).values({
    schoolId: secSchool.id,
    schoolPaymentId: insertedPayments[0]?.id ?? null,
    amount: 350,
    transactionReference: 'AIRTEL-7748291',
    paymentMessage: 'Balance settlement for Term 1 2026.',
    paymentDate: '2026-03-02',
    submittedBy: 1,
    submittedRole: 'headteacher',
    verificationStatus: 'pending',
  });

  // Seed Sample Parent linked to students
  const [sampleParent] = await db
    .insert(parents)
    .values({
      schoolId: secSchool.id,
      fullName: 'CHANDA Grace',
      email: 'parent@mansa.edu.zm',
      phoneNumber: '0977700700',
      relationship: 'Mother',
      passwordHash: staffPassHash,
    })
    .returning();

  if (sampleParent && insertedSecStudents.length > 0) {
    await db.insert(parentStudents).values([
      {
        schoolId: secSchool.id,
        parentId: sampleParent.id,
        studentId: insertedSecStudents[0].id,
      },
    ]);
  }

  await seedDebsAndDistrictDepth();
}
