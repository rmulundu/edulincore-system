import bcrypt from 'bcryptjs';
import { and, desc, eq, sql } from 'drizzle-orm';
import { ciLike, insertReturning } from '../db/compat.ts';
import { db } from '../db/index.ts';
import {
  classCurriculumConfigs,
  classNames,
  gradeLevels,
  marks,
  schoolIt,
  schools,
  studentEnrollments,
  students,
  users,
} from '../db/schema.ts';

export class ServiceValidationError extends Error {
  status: number;
  rowErrors?: Array<{ rowNumber: number; message: string }>;

  constructor(
    message: string,
    status = 400,
    rowErrors?: Array<{ rowNumber: number; message: string }>
  ) {
    super(message);
    this.status = status;
    this.rowErrors = rowErrors;
  }
}

export function extractSchoolNumericCode(
  schoolCode: string | null | undefined,
  fallbackId: number
): string {
  const digits = (schoolCode || '').replace(/\D+/g, '');
  if (digits) {
    const parsed = parseInt(digits, 10);
    if (!Number.isNaN(parsed) && parsed > 0) return String(parsed);
  }
  return String(Math.max(1, fallbackId));
}

export function formatGeneratedStudentId(
  academicYear: string,
  schoolNumericCode: string,
  serialNumber: number
): string {
  const yearDigits = academicYear.trim().slice(-2).padStart(2, '0');
  return `${yearDigits}${schoolNumericCode}${String(serialNumber).padStart(4, '0')}`;
}

function getStartingSerialForSchoolYear(
  existingStudentIds: string[],
  yearDigits: string,
  schoolNumericCode: string,
  totalExistingCount: number
): number {
  const prefix = `${yearDigits}${schoolNumericCode}`;
  let maxMatchedSerial = 0;
  for (const id of existingStudentIds) {
    const trimmed = id.trim();
    if (trimmed.startsWith(prefix)) {
      const suffix = trimmed.slice(prefix.length);
      if (/^\d+$/.test(suffix)) {
        const val = parseInt(suffix, 10);
        if (val > maxMatchedSerial) maxMatchedSerial = val;
      }
    }
  }
  return Math.max(maxMatchedSerial, totalExistingCount);
}

export async function ensureSchoolStudentsHaveSystemIds(schoolId: number): Promise<number> {
  const missingStudents = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.schoolId, schoolId), sql`TRIM(COALESCE(${students.studentIdNumber}, '')) = ''`));

  if (missingStudents.length === 0) return 0;

  const [[school], allSchoolStudents, enrollments] = await Promise.all([
    db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
    db
      .select({ id: students.id, studentIdNumber: students.studentIdNumber })
      .from(students)
      .where(eq(students.schoolId, schoolId)),
    db
      .select({ studentId: studentEnrollments.studentId, academicYear: studentEnrollments.academicYear })
      .from(studentEnrollments)
      .where(eq(studentEnrollments.schoolId, schoolId))
      .orderBy(desc(studentEnrollments.id)),
  ]);

  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, schoolId);
  const usedIds = new Set(
    allSchoolStudents.map((s) => (s.studentIdNumber || '').trim().toUpperCase()).filter(Boolean)
  );
  const existingIdsList = Array.from(usedIds);
  const latestYearByStudent = new Map<number, string>();
  for (const enr of enrollments) {
    if (!latestYearByStudent.has(enr.studentId) && enr.academicYear) {
      latestYearByStudent.set(enr.studentId, enr.academicYear);
    }
  }

  const defaultYear = String(new Date().getFullYear());
  const seqByYear = new Map<string, number>();

  await db.transaction(async (tx) => {
    for (const ms of missingStudents) {
      const yr = latestYearByStudent.get(ms.id) || defaultYear;
      const yearDigits = yr.trim().slice(-2).padStart(2, '0');
      let seqCounter =
        seqByYear.get(yearDigits) ??
        getStartingSerialForSchoolYear(
          existingIdsList,
          yearDigits,
          schoolNumericCode,
          allSchoolStudents.length
        );
      let candidate = '';
      do {
        seqCounter++;
        candidate = formatGeneratedStudentId(yr, schoolNumericCode, seqCounter);
      } while (usedIds.has(candidate));
      seqByYear.set(yearDigits, seqCounter);
      usedIds.add(candidate);

      await tx
        .update(students)
        .set({ studentIdNumber: candidate })
        .where(and(eq(students.id, ms.id), eq(students.schoolId, schoolId)));
      await tx
        .update(marks)
        .set({ studentIdNumber: candidate })
        .where(and(eq(marks.studentId, ms.id), eq(marks.schoolId, schoolId)));
    }
  });

  return missingStudents.length;
}

export async function previewNextStudentSystemIdForSchool(
  schoolId: number,
  academicYear?: string
): Promise<string> {
  const yearStr = /^\d{4}$/.test((academicYear || '').trim())
    ? (academicYear || '').trim()
    : String(new Date().getFullYear());
  const yearDigits = yearStr.slice(-2).padStart(2, '0');

  const [[school], existingSchoolStudents] = await Promise.all([
    db.select({ schoolCode: schools.schoolCode }).from(schools).where(eq(schools.id, schoolId)).limit(1),
    db
      .select({ studentIdNumber: students.studentIdNumber })
      .from(students)
      .where(eq(students.schoolId, schoolId)),
  ]);

  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, schoolId);
  const existingSet = new Set(
    existingSchoolStudents.map((s) => (s.studentIdNumber || '').trim().toUpperCase()).filter(Boolean)
  );
  let seqNum = getStartingSerialForSchoolYear(
    Array.from(existingSet),
    yearDigits,
    schoolNumericCode,
    existingSchoolStudents.length
  );
  let candidate = '';
  do {
    seqNum++;
    candidate = formatGeneratedStudentId(yearStr, schoolNumericCode, seqNum);
  } while (existingSet.has(candidate));
  return candidate;
}

export async function enrollSingleStudentForSchool(input: {
  schoolId: number;
  fullName: string;
  gender: string;
  dob?: string | null;
  gradeLevel: string;
  className: string;
  academicYear: string;
}) {
  const fullName = input.fullName.trim().replace(/\s+/g, ' ').toUpperCase();
  const rawGender = input.gender.trim().toLowerCase();
  const gender =
    rawGender === 'male' || rawGender === 'm'
      ? 'Male'
      : rawGender === 'female' || rawGender === 'f'
        ? 'Female'
        : '';
  const dob = input.dob ? input.dob.trim() : null;
  const gradeLevel = input.gradeLevel.trim();
  const className = input.className.trim();
  const academicYear = input.academicYear.trim();

  if (!fullName || !gender || !gradeLevel || !className || !academicYear) {
    throw new ServiceValidationError(
      'Full name, gender (Male/Female), grade level, class stream, and academic year are required.'
    );
  }
  if (!/^\d{4}$/.test(academicYear) || Number(academicYear) < 2015 || Number(academicYear) > 2040) {
    throw new ServiceValidationError('Academic Year must be a valid 4-digit year.');
  }
  if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    throw new ServiceValidationError('Date of Birth must follow YYYY-MM-DD format.');
  }

  const [[school], [classCurriculum], existingSchoolStudents] = await Promise.all([
    db.select().from(schools).where(eq(schools.id, input.schoolId)).limit(1),
    db
      .select()
      .from(classCurriculumConfigs)
      .where(
        and(
          eq(classCurriculumConfigs.schoolId, input.schoolId),
          sql`LOWER(${classCurriculumConfigs.gradeLevel}) = LOWER(${gradeLevel})`,
          sql`LOWER(${classCurriculumConfigs.className}) = LOWER(${className})`
        )
      )
      .limit(1),
    db
      .select({ studentIdNumber: students.studentIdNumber })
      .from(students)
      .where(eq(students.schoolId, input.schoolId)),
  ]);
  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, input.schoolId);
  const yearDigits = academicYear.slice(-2).padStart(2, '0');
  const existingSet = new Set(
    existingSchoolStudents.map((s) => (s.studentIdNumber || '').trim().toUpperCase()).filter(Boolean)
  );
  let seqNum = getStartingSerialForSchoolYear(
    Array.from(existingSet),
    yearDigits,
    schoolNumericCode,
    existingSchoolStudents.length
  );
  let studentIdNumber = '';
  let collision = true;
  while (collision) {
    seqNum++;
    studentIdNumber = formatGeneratedStudentId(academicYear, schoolNumericCode, seqNum);
    if (existingSet.has(studentIdNumber)) continue;
    const [dup] = await db
      .select({ id: students.id })
      .from(students)
      .where(and(eq(students.schoolId, input.schoolId), ciLike(students.studentIdNumber, studentIdNumber)))
      .limit(1);
    collision = Boolean(dup);
  }

  return db.transaction(async (tx) => {
    const [newStudent] = await insertReturning(tx, students, {
      schoolId: input.schoolId,
      studentIdNumber,
      fullName,
      gender,
      dob,
      status: 'active',
    });

    const [newEnrollment] = await insertReturning(tx, studentEnrollments, {
      studentId: newStudent.id,
      schoolId: input.schoolId,
      academicYear,
      gradeLevel,
      className,
      curriculumType: classCurriculum?.curriculumType || null,
      cbcPathway: classCurriculum?.cbcPathway || null,
      promotionStatus: 'Pending',
      verificationStatus: 'Verified',
    });

    return { student: newStudent, enrollment: newEnrollment };
  });
}

export async function importStudentsFromRowsForSchool(
  schoolId: number,
  rawRows: Array<Record<string, unknown>>
) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    throw new ServiceValidationError(
      'Import rejected: The uploaded file contains no student records.'
    );
  }
  if (rawRows.length > 500) {
    throw new ServiceValidationError('Import rejected: Maximum 500 students per upload batch.');
  }

  const [
    [school],
    configuredGrades,
    configuredClasses,
    classCurricula,
    existingStudents,
    existingEnrollments,
  ] = await Promise.all([
    db.select().from(schools).where(eq(schools.id, schoolId)).limit(1),
    db.select().from(gradeLevels).where(eq(gradeLevels.schoolId, schoolId)),
    db.select().from(classNames).where(eq(classNames.schoolId, schoolId)),
    db.select().from(classCurriculumConfigs).where(eq(classCurriculumConfigs.schoolId, schoolId)),
    db
      .select({
        id: students.id,
        fullName: students.fullName,
        studentIdNumber: students.studentIdNumber,
      })
      .from(students)
      .where(eq(students.schoolId, schoolId)),
    db
      .select({
        studentId: studentEnrollments.studentId,
        academicYear: studentEnrollments.academicYear,
        gradeLevel: studentEnrollments.gradeLevel,
        className: studentEnrollments.className,
      })
      .from(studentEnrollments)
      .where(eq(studentEnrollments.schoolId, schoolId)),
  ]);

  const curriculumMap = new Map(
    classCurricula.map((c) => [
      `${c.gradeLevel.trim().toLowerCase()}|${c.className.trim().toLowerCase()}`,
      c,
    ])
  );

  const gradeByLower = new Map(
    configuredGrades.map((g) => [g.gradeName.trim().toLowerCase(), g.gradeName])
  );
  const classByLower = new Map(
    configuredClasses.map((c) => [c.className.trim().toLowerCase(), c.className])
  );
  const existingIdSet = new Set(
    existingStudents.map((s) => s.studentIdNumber.trim().toUpperCase()).filter(Boolean)
  );
  const studentNameMap = new Map(
    existingStudents.map((s) => [s.id, s.fullName.trim().toUpperCase()])
  );
  const existingEnrollmentSet = new Set(
    existingEnrollments.map(
      (e) =>
        `${studentNameMap.get(e.studentId) ?? ''}|${e.academicYear}|${e.gradeLevel.toLowerCase()}|${e.className.toLowerCase()}`
    )
  );

  const rowErrors: Array<{ rowNumber: number; message: string }> = [];
  const seenIdsInBatch = new Set<string>();
  const seenRosterKeysInBatch = new Set<string>();

  interface ValidatedImportRow {
    fullName: string;
    gender: 'Male' | 'Female';
    gradeLevel: string;
    className: string;
    academicYear: string;
    dob: string | null;
    studentIdNumber: string;
  }

  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, schoolId);
  const existingIdsList = existingStudents.map((s) => s.studentIdNumber);
  const seqByYear = new Map<string, number>();
  const validated: ValidatedImportRow[] = [];

  rawRows.forEach((raw, idx) => {
    const rowNumber = Number(raw?.rowNumber ?? idx + 2);
    const fullName = String(raw?.fullName ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
    const rawGender = String(raw?.gender ?? '').trim().toLowerCase();
    const rawGrade = String(raw?.gradeLevel ?? '').trim();
    const rawClass = String(raw?.className ?? '').trim();
    const academicYear = String(raw?.academicYear ?? '').trim();
    const dob = String(raw?.dob ?? '').trim() || null;

    if (!fullName) {
      rowErrors.push({ rowNumber, message: 'Full Name is blank or missing.' });
      return;
    }

    let gender: 'Male' | 'Female' | null = null;
    if (rawGender === 'male' || rawGender === 'm') gender = 'Male';
    else if (rawGender === 'female' || rawGender === 'f') gender = 'Female';
    if (!gender) {
      rowErrors.push({
        rowNumber,
        message: `Invalid gender "${raw?.gender ?? ''}". Use Male or Female.`,
      });
      return;
    }

    const canonicalGrade = gradeByLower.get(rawGrade.toLowerCase());
    if (!canonicalGrade) {
      rowErrors.push({
        rowNumber,
        message: `Grade Level "${rawGrade || '(blank)'}" does not match configured school grades.`,
      });
      return;
    }

    const canonicalClass = classByLower.get(rawClass.toLowerCase());
    if (!canonicalClass) {
      rowErrors.push({
        rowNumber,
        message: `Class "${rawClass || '(blank)'}" does not match configured school classes.`,
      });
      return;
    }

    if (!/^\d{4}$/.test(academicYear) || Number(academicYear) < 2015 || Number(academicYear) > 2040) {
      rowErrors.push({
        rowNumber,
        message: `Academic Year "${academicYear || '(blank)'}" must be a valid 4-digit year.`,
      });
      return;
    }

    if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      rowErrors.push({
        rowNumber,
        message: `Date of Birth "${dob}" must follow YYYY-MM-DD format (or leave blank).`,
      });
      return;
    }

    const yearDigits = academicYear.slice(-2).padStart(2, '0');
    let seqCounter =
      seqByYear.get(yearDigits) ??
      getStartingSerialForSchoolYear(
        existingIdsList,
        yearDigits,
        schoolNumericCode,
        existingStudents.length
      );
    let finalId = '';
    do {
      seqCounter++;
      finalId = formatGeneratedStudentId(academicYear, schoolNumericCode, seqCounter);
    } while (existingIdSet.has(finalId) || seenIdsInBatch.has(finalId));
    seqByYear.set(yearDigits, seqCounter);

    const rosterKey = `${fullName}|${academicYear}|${canonicalGrade.toLowerCase()}|${canonicalClass.toLowerCase()}`;
    if (existingEnrollmentSet.has(rosterKey) || seenRosterKeysInBatch.has(rosterKey)) {
      rowErrors.push({
        rowNumber,
        message: `${fullName} is already enrolled in ${canonicalGrade} ${canonicalClass} (${academicYear}) or listed twice.`,
      });
      return;
    }

    seenIdsInBatch.add(finalId);
    seenRosterKeysInBatch.add(rosterKey);
    validated.push({
      fullName,
      gender,
      gradeLevel: canonicalGrade,
      className: canonicalClass,
      academicYear,
      dob,
      studentIdNumber: finalId,
    });
  });

  if (rowErrors.length > 0) {
    throw new ServiceValidationError(
      `Import rejected: ${rowErrors.length} validation ${rowErrors.length === 1 ? 'issue' : 'issues'} found. Please fix your Excel sheet and upload again.`,
      400,
      rowErrors.slice(0, 25)
    );
  }

  return db.transaction(async (tx) => {
    const results: Array<{
      id: number;
      studentIdNumber: string;
      fullName: string;
      gradeLevel: string;
      className: string;
      academicYear: string;
    }> = [];
    for (const item of validated) {
      const [newStu] = await insertReturning(tx, students, {
        schoolId,
        studentIdNumber: item.studentIdNumber,
        fullName: item.fullName,
        gender: item.gender,
        dob: item.dob,
        status: 'active',
      });

      const classCurr = curriculumMap.get(
        `${item.gradeLevel.trim().toLowerCase()}|${item.className.trim().toLowerCase()}`
      );
      await tx.insert(studentEnrollments).values({
        studentId: newStu.id,
        schoolId,
        academicYear: item.academicYear,
        gradeLevel: item.gradeLevel,
        className: item.className,
        curriculumType: classCurr?.curriculumType || null,
        cbcPathway: classCurr?.cbcPathway || null,
        promotionStatus: 'Pending',
        verificationStatus: 'Verified',
      });

      results.push({
        ...newStu,
        gradeLevel: item.gradeLevel,
        className: item.className,
        academicYear: item.academicYear,
      });
    }
    return results;
  });
}

export async function createSchoolItAccount(input: {
  schoolId: number;
  fullName: string;
  phoneNumber: string;
  email?: string | null;
  gender?: string;
  roleType: 'primary' | 'assistant';
  password?: string;
}) {
  const fullName = input.fullName.trim().replace(/\s+/g, ' ').toUpperCase();
  const phoneNumber = input.phoneNumber.trim();
  const email = input.email ? input.email.trim() : null;
  const gender = (input.gender || 'Male').trim() || 'Male';
  const roleType = input.roleType === 'assistant' ? 'assistant' : 'primary';
  const rawPassword = (input.password || '').trim();

  if (!fullName || !phoneNumber) {
    throw new ServiceValidationError('Full name and phone number are required.');
  }
  if (rawPassword && rawPassword.length < 6) {
    throw new ServiceValidationError('Password must be at least 6 characters.');
  }

  const existingInSchool = await db
    .select({
      id: schoolIt.id,
      phoneNumber: schoolIt.phoneNumber,
      email: schoolIt.email,
    })
    .from(schoolIt)
    .where(eq(schoolIt.schoolId, input.schoolId));

  if (existingInSchool.some((o) => o.phoneNumber.trim() === phoneNumber)) {
    throw new ServiceValidationError(
      `Phone number "${phoneNumber}" is already registered to a School IT account in this school.`,
      409
    );
  }
  if (
    email &&
    existingInSchool.some((o) => o.email && o.email.trim().toLowerCase() === email.toLowerCase())
  ) {
    throw new ServiceValidationError(
      `Email "${email}" is already registered to a School IT account in this school.`,
      409
    );
  }

  const passwordToHash = rawPassword || '123456';
  const passwordHash = await bcrypt.hash(passwordToHash, 10);

  const [created] = await insertReturning(db, schoolIt, {
    schoolId: input.schoolId,
    fullName,
    email,
    phoneNumber,
    gender,
    roleType,
    isActive: 1,
    passwordHash,
    forcePasswordChange: 1,
    requiresReset: 1,
  });

  return {
    id: created.id,
    schoolId: created.schoolId,
    fullName: created.fullName,
    email: created.email,
    phoneNumber: created.phoneNumber,
    gender: created.gender,
    roleType: created.roleType,
    isActive: created.isActive,
    requiresReset: created.requiresReset || created.forcePasswordChange,
    createdAt: created.createdAt,
  };
}

export async function revokeSchoolItSession(schoolItId: number) {
  await db
    .update(users)
    .set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null })
    .where(and(eq(users.linkedRole, 'school_it'), eq(users.linkedEntityId, schoolItId)));
}
