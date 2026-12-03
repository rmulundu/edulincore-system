import { relations } from 'drizzle-orm';
import {
  double,
  index,
  int,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

// Authenticated Firebase users mapped to MySQL + active EduLinCore portal context
export const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  uid: varchar('uid', { length: 191 }).notNull().unique(),
  email: varchar('email', { length: 191 }).notNull(),
  displayName: varchar('display_name', { length: 191 }),
  linkedRole: varchar('linked_role', { length: 64 }),
  linkedSchoolId: int('linked_school_id'),
  linkedEntityId: int('linked_entity_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const pricingPlans = mysqlTable('pricing_plans', {
  id: int('id').autoincrement().primaryKey(),
  planName: varchar('plan_name', { length: 191 }).notNull(),
  planCode: varchar('plan_code', { length: 128 }).notNull().unique(),
  price: double('price').notNull().default(0),
  billingPeriod: varchar('billing_period', { length: 64 }).notNull().default('term'),
  extraMonths: int('extra_months').notNull().default(0),
  description: text('description'),
  isActive: int('is_active').notNull().default(1),
  sortOrder: int('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const admins = mysqlTable('admins', {
  id: int('id').autoincrement().primaryKey(),
  fullName: varchar('full_name', { length: 191 }).notNull(),
  email: varchar('email', { length: 191 }).notNull().unique(),
  phoneNumber: varchar('phone_number', { length: 64 }),
  passwordHash: text('password_hash').notNull(),
  roleLabel: varchar('role_label', { length: 128 }).notNull().default('Super Admin'),
  requiresReset: int('requires_reset').notNull().default(0),
  isDefaultSeeded: int('is_default_seeded').notNull().default(0),
  setupCompleted: int('setup_completed').notNull().default(0),
  secretCodeHash: text('secret_code_hash'),
  secretCodeUpdatedAt: timestamp('secret_code_updated_at'),
  secretVerifyAttempts: int('secret_verify_attempts').notNull().default(0),
  secretLockedUntil: timestamp('secret_locked_until'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const trustedDevices = mysqlTable(
  'trusted_devices',
  {
    id: int('id').autoincrement().primaryKey(),
    deviceTokenHash: varchar('device_token_hash', { length: 191 }).notNull(),
    role: varchar('role', { length: 64 }).notNull(),
    schoolId: int('school_id'),
    entityId: int('entity_id').notNull(),
    displayName: varchar('display_name', { length: 191 }).notNull(),
    identityLabel: varchar('identity_label', { length: 191 }).notNull(),
    schoolName: varchar('school_name', { length: 191 }),
    schoolCode: varchar('school_code', { length: 64 }),
    staySignedIn: int('stay_signed_in').notNull().default(1),
    lastUsedAt: timestamp('last_used_at').defaultNow(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('trusted_devices_token_hash_idx').on(table.deviceTokenHash),
    index('trusted_devices_role_entity_idx').on(table.role, table.entityId),
  ]
);

export const socialLinks = mysqlTable(
  'social_links',
  {
    id: int('id').autoincrement().primaryKey(),
    firebaseUid: varchar('firebase_uid', { length: 191 }).notNull(),
    provider: varchar('provider', { length: 64 }).notNull().default('google'),
    email: varchar('email', { length: 191 }).notNull(),
    displayName: varchar('display_name', { length: 191 }),
    role: varchar('role', { length: 64 }).notNull(),
    schoolId: int('school_id'),
    entityId: int('entity_id').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('social_links_uid_idx').on(table.firebaseUid),
    index('social_links_email_idx').on(table.email),
    index('social_links_role_entity_idx').on(table.role, table.entityId),
  ]
);

export const schools = mysqlTable('schools', {
  id: int('id').autoincrement().primaryKey(),
  pricingPlanId: int('pricing_plan_id').references(() => pricingPlans.id),
  schoolName: varchar('school_name', { length: 191 }).notNull(),
  schoolCode: varchar('school_code', { length: 64 }),
  schoolLevel: varchar('school_level', { length: 64 }).notNull().default('secondary'),
  curriculumMode: varchar('curriculum_mode', { length: 64 }).notNull().default('DUAL'),
  district: varchar('district', { length: 128 }),
  province: varchar('province', { length: 128 }),
  classNamingSystem: varchar('class_naming_system', { length: 64 }),
  classNamingType: varchar('class_naming_type', { length: 64 }),
  classNamingCustom: varchar('class_naming_custom', { length: 191 }),
  gradeSetupDone: int('grade_setup_done').notNull().default(0),
  isDeleted: int('is_deleted').notNull().default(0),
  isSuspended: int('is_suspended').notNull().default(0),
  suspensionReason: text('suspension_reason'),
  suspendedAt: timestamp('suspended_at'),
  complianceStatus: varchar('compliance_status', { length: 64 }).notNull().default('compliant'),
  complianceNotes: text('compliance_notes'),
  lastCheckedAt: timestamp('last_checked_at'),
  isDemo: int('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const zambiaDistricts = mysqlTable(
  'zambia_districts',
  {
    id: int('id').autoincrement().primaryKey(),
    province: varchar('province', { length: 128 }).notNull(),
    districtName: varchar('district_name', { length: 128 }).notNull(),
    isCustom: int('is_custom').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [uniqueIndex('zambia_districts_prov_dist_uq').on(table.province, table.districtName)]
);

export const headteachers = mysqlTable(
  'headteachers',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: varchar('full_name', { length: 191 }).notNull(),
    email: varchar('email', { length: 191 }),
    phoneNumber: varchar('phone_number', { length: 64 }).notNull(),
    gender: varchar('gender', { length: 32 }).notNull().default('Male'),
    passwordHash: text('password_hash').notNull(),
    requiresReset: int('requires_reset').notNull().default(0),
    mustChangePassword: int('must_change_password').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('headteachers_school_idx').on(table.schoolId)]
);

export const schoolIt = mysqlTable(
  'school_it',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: varchar('full_name', { length: 191 }).notNull(),
    email: varchar('email', { length: 191 }),
    phoneNumber: varchar('phone_number', { length: 64 }).notNull(),
    gender: varchar('gender', { length: 32 }).notNull().default('Male'),
    roleType: varchar('role_type', { length: 64 }).notNull().default('primary'),
    isActive: int('is_active').notNull().default(1),
    passwordHash: text('password_hash').notNull(),
    forcePasswordChange: int('force_password_change').notNull().default(0),
    requiresReset: int('requires_reset').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('school_it_school_idx').on(table.schoolId)]
);

export const teachers = mysqlTable(
  'teachers',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: varchar('full_name', { length: 191 }).notNull(),
    email: varchar('email', { length: 191 }),
    phoneNumber: varchar('phone_number', { length: 64 }).notNull(),
    gender: varchar('gender', { length: 32 }).notNull().default('Male'),
    level: varchar('level', { length: 64 }).notNull().default('secondary'),
    passwordHash: text('password_hash').notNull(),
    requiresReset: int('requires_reset').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('teachers_school_idx').on(table.schoolId)]
);

export const students = mysqlTable(
  'students',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    studentIdNumber: varchar('student_id_number', { length: 64 }).notNull(),
    fullName: varchar('full_name', { length: 191 }).notNull(),
    gender: varchar('gender', { length: 32 }).notNull(),
    dob: varchar('dob', { length: 64 }),
    status: varchar('status', { length: 64 }).notNull().default('active'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('students_school_id_num_idx').on(table.schoolId, table.studentIdNumber)]
);

export const parents = mysqlTable(
  'parents',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: varchar('full_name', { length: 191 }).notNull(),
    email: varchar('email', { length: 191 }),
    phoneNumber: varchar('phone_number', { length: 64 }).notNull(),
    relationship: varchar('relationship', { length: 64 }).notNull().default('Parent/Guardian'),
    passwordHash: text('password_hash').notNull(),
    requiresReset: int('requires_reset').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('parents_school_idx').on(table.schoolId)]
);

export const parentStudents = mysqlTable('parent_students', {
  id: int('id').autoincrement().primaryKey(),
  schoolId: int('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  parentId: int('parent_id')
    .references(() => parents.id, { onDelete: 'cascade' })
    .notNull(),
  studentId: int('student_id')
    .references(() => students.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const studentEnrollments = mysqlTable(
  'student_enrollments',
  {
    id: int('id').autoincrement().primaryKey(),
    studentId: int('student_id')
      .references(() => students.id, { onDelete: 'cascade' })
      .notNull(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    academicYear: varchar('academic_year', { length: 32 }).notNull(),
    gradeLevel: varchar('grade_level', { length: 64 }).notNull(),
    className: varchar('class_name', { length: 64 }).notNull(),
    curriculumType: varchar('curriculum_type', { length: 64 }),
    cbcPathway: varchar('cbc_pathway', { length: 128 }),
    promotionStatus: varchar('promotion_status', { length: 64 }).notNull().default('Pending'),
    verificationStatus: varchar('verification_status', { length: 64 }).notNull().default('Verified'),
    enrolledAt: timestamp('enrolled_at').defaultNow(),
  },
  (table) => [
    index('enrollments_school_year_grade_class_idx').on(
      table.schoolId,
      table.academicYear,
      table.gradeLevel,
      table.className
    ),
    index('enrollments_school_student_idx').on(table.schoolId, table.studentId),
  ]
);

export const gradeLevels = mysqlTable('grade_levels', {
  id: int('id').autoincrement().primaryKey(),
  schoolId: int('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  gradeName: varchar('grade_name', { length: 64 }).notNull(),
  curriculumType: varchar('curriculum_type', { length: 64 }).notNull().default('CBC'),
  educationStage: varchar('education_stage', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const classNames = mysqlTable('class_names', {
  id: int('id').autoincrement().primaryKey(),
  schoolId: int('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  className: varchar('class_name', { length: 64 }).notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const classCurriculumConfigs = mysqlTable(
  'class_curriculum_configs',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    gradeLevel: varchar('grade_level', { length: 64 }).notNull(),
    className: varchar('class_name', { length: 64 }).notNull(),
    curriculumType: varchar('curriculum_type', { length: 64 }).notNull().default('CBC'),
    educationStage: varchar('education_stage', { length: 64 }),
    cbcPathway: varchar('cbc_pathway', { length: 128 }),
    selectedSubjectsJson: text('selected_subjects_json'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [
    index('class_curriculum_school_idx').on(table.schoolId),
    uniqueIndex('class_curriculum_configs_school_grade_class_uq').on(
      table.schoolId,
      table.gradeLevel,
      table.className
    ),
  ]
);

export const subjects = mysqlTable('subjects', {
  id: int('id').autoincrement().primaryKey(),
  schoolId: int('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  subjectName: varchar('subject_name', { length: 191 }).notNull(),
  shortName: varchar('short_name', { length: 64 }).notNull(),
  curriculumType: varchar('curriculum_type', { length: 64 }).notNull().default('BOTH'),
  category: varchar('category', { length: 64 }),
  levelBand: varchar('level_band', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow(),
});

export const teacherAssignments = mysqlTable(
  'teacher_assignments',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    teacherId: int('teacher_id')
      .references(() => teachers.id, { onDelete: 'cascade' })
      .notNull(),
    subjectId: int('subject_id')
      .references(() => subjects.id, { onDelete: 'cascade' })
      .notNull(),
    gradeLevel: varchar('grade_level', { length: 64 }).notNull(),
    className: varchar('class_name', { length: 64 }).notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('assignments_lookup_idx').on(
      table.schoolId,
      table.teacherId,
      table.gradeLevel,
      table.className,
      table.subjectId
    ),
  ]
);

export const marks = mysqlTable(
  'marks',
  {
    id: int('id').autoincrement().primaryKey(),
    schoolId: int('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    enrollmentId: int('enrollment_id')
      .references(() => studentEnrollments.id, { onDelete: 'cascade' })
      .notNull(),
    studentId: int('student_id')
      .references(() => students.id, { onDelete: 'cascade' })
      .notNull(),
    studentIdNumber: varchar('student_id_number', { length: 64 }),
    teacherId: int('teacher_id').references(() => teachers.id, {
      onDelete: 'set null',
    }),
    subjectId: int('subject_id')
      .references(() => subjects.id, { onDelete: 'cascade' })
      .notNull(),
    className: varchar('class_name', { length: 64 }).notNull(),
    academicYear: varchar('academic_year', { length: 32 }).notNull(),
    term: varchar('term', { length: 32 }).notNull(),
    assessmentType: varchar('assessment_type', { length: 64 }).notNull(),
    score: double('score').notNull().default(0),
    absent: int('absent').notNull().default(0),
    enteredBy: int('entered_by'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    uniqueIndex('marks_unique_assessment_idx').on(
      table.enrollmentId,
      table.subjectId,
      table.term,
      table.academicYear,
      table.assessmentType,
      table.schoolId
    ),
    index('marks_school_period_subject_idx').on(
      table.schoolId,
      table.academicYear,
      table.term,
      table.assessmentType,
      table.subjectId
    ),
    index('marks_school_student_idx').on(table.schoolId, table.studentId),
  ]
);

export const schoolPayments = mysqlTable('school_payments', {
  id: int('id').autoincrement().primaryKey(),
  schoolId: int('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  pricingPlanId: int('pricing_plan_id').references(() => pricingPlans.id),
  billingPeriod: varchar('billing_period', { length: 64 }).notNull(),
  academicYear: varchar('academic_year', { length: 32 }).notNull(),
  termName: varchar('term_name', { length: 64 }),
  amountDue: double('amount_due').notNull().default(0),
  amountPaid: double('amount_paid').notNull().default(0),
  paymentStatus: varchar('payment_status', { length: 64 }).notNull().default('pending'),
  paymentDate: varchar('payment_date', { length: 64 }),
  paymentMethod: varchar('payment_method', { length: 64 }),
  paymentReference: varchar('payment_reference', { length: 191 }),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const schoolPaymentSubmissions = mysqlTable('school_payment_submissions', {
  id: int('id').autoincrement().primaryKey(),
  schoolId: int('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  schoolPaymentId: int('school_payment_id').references(
    () => schoolPayments.id,
    { onDelete: 'set null' }
  ),
  amount: double('amount').notNull(),
  transactionReference: varchar('transaction_reference', { length: 191 }).notNull(),
  paymentMessage: text('payment_message'),
  paymentDate: varchar('payment_date', { length: 64 }),
  submittedBy: int('submitted_by'),
  submittedRole: varchar('submitted_role', { length: 64 }).notNull(),
  submittedAt: timestamp('submitted_at').defaultNow(),
  verificationStatus: varchar('verification_status', { length: 64 }).notNull().default('pending'),
  verificationNotes: text('verification_notes'),
});

export const adminAuditLogs = mysqlTable('admin_audit_logs', {
  id: int('id').autoincrement().primaryKey(),
  adminId: int('admin_id'),
  adminName: varchar('admin_name', { length: 191 }).notNull(),
  actorRole: varchar('actor_role', { length: 64 }).notNull().default('admin'),
  scopeDistrict: varchar('scope_district', { length: 128 }),
  action: varchar('action', { length: 128 }).notNull(),
  targetType: varchar('target_type', { length: 128 }).notNull(),
  targetId: int('target_id'),
  targetName: varchar('target_name', { length: 191 }),
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const districtAdmins = mysqlTable('district_admins', {
  id: int('id').autoincrement().primaryKey(),
  fullName: varchar('full_name', { length: 191 }).notNull(),
  email: varchar('email', { length: 191 }).notNull().unique(),
  phoneNumber: varchar('phone_number', { length: 64 }),
  district: varchar('district', { length: 128 }).notNull(),
  province: varchar('province', { length: 128 }),
  officeTitle: varchar('office_title', { length: 191 })
    .notNull()
    .default('District System Administrator'),
  passwordHash: text('password_hash').notNull(),
  requiresReset: int('requires_reset').notNull().default(0),
  isActive: int('is_active').notNull().default(1),
  isDemo: int('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const debsOfficers = mysqlTable('debs_officers', {
  id: int('id').autoincrement().primaryKey(),
  fullName: varchar('full_name', { length: 191 }).notNull(),
  email: varchar('email', { length: 191 }).notNull().unique(),
  phoneNumber: varchar('phone_number', { length: 64 }),
  district: varchar('district', { length: 128 }).notNull(),
  province: varchar('province', { length: 128 }),
  officeTitle: varchar('office_title', { length: 191 })
    .notNull()
    .default('District Education Board Secretary'),
  passwordHash: text('password_hash').notNull(),
  requiresReset: int('requires_reset').notNull().default(0),
  isActive: int('is_active').notNull().default(1),
  isDemo: int('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const demoVersionRequests = mysqlTable('demo_version_requests', {
  id: int('id').autoincrement().primaryKey(),
  requesterName: varchar('requester_name', { length: 191 }).notNull(),
  organizationName: varchar('organization_name', { length: 191 }).notNull(),
  organizationType: varchar('organization_type', { length: 64 })
    .notNull()
    .default('school_secondary'),
  district: varchar('district', { length: 128 }),
  email: varchar('email', { length: 191 }),
  phoneNumber: varchar('phone_number', { length: 64 }).notNull(),
  demoRoleUsed: varchar('demo_role_used', { length: 64 }),
  message: text('message'),
  status: varchar('status', { length: 64 }).notNull().default('new'),
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const debsFollowups = mysqlTable('debs_followups', {
  id: int('id').autoincrement().primaryKey(),
  debsOfficerId: int('debs_officer_id').references(() => debsOfficers.id, {
    onDelete: 'set null',
  }),
  schoolId: int('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  district: varchar('district', { length: 128 }).notNull(),
  academicYear: varchar('academic_year', { length: 32 }).notNull(),
  term: varchar('term', { length: 32 }).notNull(),
  category: varchar('category', { length: 128 }).notNull(),
  subjectOrGrade: varchar('subject_or_grade', { length: 128 }),
  priority: varchar('priority', { length: 32 }).notNull().default('high'),
  status: varchar('status', { length: 32 }).notNull().default('open'),
  notes: text('notes').notNull(),
  schoolResponse: text('school_response'),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
});

export const peoOfficers = mysqlTable('peo_officers', {
  id: int('id').autoincrement().primaryKey(),
  fullName: varchar('full_name', { length: 191 }).notNull(),
  email: varchar('email', { length: 191 }).notNull().unique(),
  phoneNumber: varchar('phone_number', { length: 64 }),
  province: varchar('province', { length: 128 }).notNull(),
  officeTitle: varchar('office_title', { length: 191 })
    .notNull()
    .default('Provincial Education Officer (PEO)'),
  passwordHash: text('password_hash').notNull(),
  requiresReset: int('requires_reset').notNull().default(0),
  isActive: int('is_active').notNull().default(1),
  isDemo: int('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const peoDirectives = mysqlTable('peo_directives', {
  id: int('id').autoincrement().primaryKey(),
  peoOfficerId: int('peo_officer_id').references(() => peoOfficers.id, {
    onDelete: 'set null',
  }),
  province: varchar('province', { length: 128 }).notNull(),
  targetDistrict: varchar('target_district', { length: 128 }),
  targetSchoolId: int('target_school_id').references(() => schools.id, {
    onDelete: 'cascade',
  }),
  academicYear: varchar('academic_year', { length: 32 }).notNull(),
  term: varchar('term', { length: 32 }).notNull(),
  category: varchar('category', { length: 128 }).notNull(),
  title: varchar('title', { length: 191 }).notNull(),
  priority: varchar('priority', { length: 32 }).notNull().default('high'),
  status: varchar('status', { length: 32 }).notNull().default('issued'),
  directiveText: text('directive_text').notNull(),
  responseText: text('response_text'),
  dueDate: varchar('due_date', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
});

// Drizzle Relations
export const debsFollowupsRelations = relations(debsFollowups, ({ one }) => ({
  officer: one(debsOfficers, {
    fields: [debsFollowups.debsOfficerId],
    references: [debsOfficers.id],
  }),
  school: one(schools, {
    fields: [debsFollowups.schoolId],
    references: [schools.id],
  }),
}));

export const peoDirectivesRelations = relations(peoDirectives, ({ one }) => ({
  officer: one(peoOfficers, {
    fields: [peoDirectives.peoOfficerId],
    references: [peoOfficers.id],
  }),
  school: one(schools, {
    fields: [peoDirectives.targetSchoolId],
    references: [schools.id],
  }),
}));

export const pricingPlansRelations = relations(pricingPlans, ({ many }) => ({
  schools: many(schools),
}));

export const schoolsRelations = relations(schools, ({ one, many }) => ({
  pricingPlan: one(pricingPlans, {
    fields: [schools.pricingPlanId],
    references: [pricingPlans.id],
  }),
  headteachers: many(headteachers),
  schoolItOfficers: many(schoolIt),
  teachers: many(teachers),
  students: many(students),
  gradeLevels: many(gradeLevels),
  classNames: many(classNames),
  subjects: many(subjects),
  payments: many(schoolPayments),
  paymentSubmissions: many(schoolPaymentSubmissions),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  school: one(schools, {
    fields: [students.schoolId],
    references: [schools.id],
  }),
  enrollments: many(studentEnrollments),
  marks: many(marks),
}));

export const studentEnrollmentsRelations = relations(
  studentEnrollments,
  ({ one, many }) => ({
    student: one(students, {
      fields: [studentEnrollments.studentId],
      references: [students.id],
    }),
    school: one(schools, {
      fields: [studentEnrollments.schoolId],
      references: [schools.id],
    }),
    marks: many(marks),
  })
);

export const teachersRelations = relations(teachers, ({ one, many }) => ({
  school: one(schools, {
    fields: [teachers.schoolId],
    references: [schools.id],
  }),
  assignments: many(teacherAssignments),
}));

export const teacherAssignmentsRelations = relations(
  teacherAssignments,
  ({ one }) => ({
    school: one(schools, {
      fields: [teacherAssignments.schoolId],
      references: [schools.id],
    }),
    teacher: one(teachers, {
      fields: [teacherAssignments.teacherId],
      references: [teachers.id],
    }),
    subject: one(subjects, {
      fields: [teacherAssignments.subjectId],
      references: [subjects.id],
    }),
  })
);

export const marksRelations = relations(marks, ({ one }) => ({
  school: one(schools, {
    fields: [marks.schoolId],
    references: [schools.id],
  }),
  enrollment: one(studentEnrollments, {
    fields: [marks.enrollmentId],
    references: [studentEnrollments.id],
  }),
  student: one(students, {
    fields: [marks.studentId],
    references: [students.id],
  }),
  subject: one(subjects, {
    fields: [marks.subjectId],
    references: [subjects.id],
  }),
}));
