import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// Authenticated Firebase users mapped to SQL + active EduLinCore portal context
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  linkedRole: text('linked_role'),
  linkedSchoolId: integer('linked_school_id'),
  linkedEntityId: integer('linked_entity_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const pricingPlans = pgTable('pricing_plans', {
  id: serial('id').primaryKey(),
  planName: text('plan_name').notNull(),
  planCode: text('plan_code').notNull().unique(),
  price: doublePrecision('price').notNull().default(0),
  billingPeriod: text('billing_period').notNull().default('term'),
  extraMonths: integer('extra_months').notNull().default(0),
  description: text('description'),
  isActive: integer('is_active').notNull().default(1),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const admins = pgTable('admins', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phoneNumber: text('phone_number'),
  passwordHash: text('password_hash').notNull(),
  roleLabel: text('role_label').notNull().default('Super Admin'),
  requiresReset: integer('requires_reset').notNull().default(0),
  isDefaultSeeded: integer('is_default_seeded').notNull().default(0),
  setupCompleted: integer('setup_completed').notNull().default(0),
  secretCodeHash: text('secret_code_hash'),
  secretCodeUpdatedAt: timestamp('secret_code_updated_at'),
  secretVerifyAttempts: integer('secret_verify_attempts').notNull().default(0),
  secretLockedUntil: timestamp('secret_locked_until'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const trustedDevices = pgTable(
  'trusted_devices',
  {
    id: serial('id').primaryKey(),
    deviceTokenHash: text('device_token_hash').notNull(),
    role: text('role').notNull(),
    schoolId: integer('school_id'),
    entityId: integer('entity_id').notNull(),
    displayName: text('display_name').notNull(),
    identityLabel: text('identity_label').notNull(),
    schoolName: text('school_name'),
    schoolCode: text('school_code'),
    staySignedIn: integer('stay_signed_in').notNull().default(1),
    lastUsedAt: timestamp('last_used_at').defaultNow(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('trusted_devices_token_hash_idx').on(table.deviceTokenHash),
    index('trusted_devices_role_entity_idx').on(table.role, table.entityId),
  ]
);

export const socialLinks = pgTable(
  'social_links',
  {
    id: serial('id').primaryKey(),
    firebaseUid: text('firebase_uid').notNull(),
    provider: text('provider').notNull().default('google'),
    email: text('email').notNull(),
    displayName: text('display_name'),
    role: text('role').notNull(),
    schoolId: integer('school_id'),
    entityId: integer('entity_id').notNull(),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [
    index('social_links_uid_idx').on(table.firebaseUid),
    index('social_links_email_idx').on(table.email),
    index('social_links_role_entity_idx').on(table.role, table.entityId),
  ]
);

export const schools = pgTable('schools', {
  id: serial('id').primaryKey(),
  pricingPlanId: integer('pricing_plan_id').references(() => pricingPlans.id),
  schoolName: text('school_name').notNull(),
  schoolCode: text('school_code'),
  schoolLevel: text('school_level').notNull().default('secondary'),
  curriculumMode: text('curriculum_mode').notNull().default('DUAL'),
  district: text('district'),
  province: text('province'),
  classNamingSystem: text('class_naming_system'),
  classNamingType: text('class_naming_type'),
  classNamingCustom: text('class_naming_custom'),
  gradeSetupDone: integer('grade_setup_done').notNull().default(0),
  isDeleted: integer('is_deleted').notNull().default(0),
  isSuspended: integer('is_suspended').notNull().default(0),
  suspensionReason: text('suspension_reason'),
  suspendedAt: timestamp('suspended_at'),
  complianceStatus: text('compliance_status').notNull().default('compliant'),
  complianceNotes: text('compliance_notes'),
  lastCheckedAt: timestamp('last_checked_at'),
  isDemo: integer('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const zambiaDistricts = pgTable('zambia_districts', {
  id: serial('id').primaryKey(),
  province: text('province').notNull(),
  districtName: text('district_name').notNull(),
  isCustom: integer('is_custom').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const headteachers = pgTable(
  'headteachers',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: text('full_name').notNull(),
    email: text('email'),
    phoneNumber: text('phone_number').notNull(),
    gender: text('gender').notNull().default('Male'),
    passwordHash: text('password_hash').notNull(),
    requiresReset: integer('requires_reset').notNull().default(0),
    mustChangePassword: integer('must_change_password').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('headteachers_school_idx').on(table.schoolId)]
);

export const schoolIt = pgTable(
  'school_it',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: text('full_name').notNull(),
    email: text('email'),
    phoneNumber: text('phone_number').notNull(),
    gender: text('gender').notNull().default('Male'),
    roleType: text('role_type').notNull().default('primary'),
    isActive: integer('is_active').notNull().default(1),
    passwordHash: text('password_hash').notNull(),
    forcePasswordChange: integer('force_password_change').notNull().default(0),
    requiresReset: integer('requires_reset').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('school_it_school_idx').on(table.schoolId)]
);

export const teachers = pgTable(
  'teachers',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: text('full_name').notNull(),
    email: text('email'),
    phoneNumber: text('phone_number').notNull(),
    gender: text('gender').notNull().default('Male'),
    level: text('level').notNull().default('secondary'),
    passwordHash: text('password_hash').notNull(),
    requiresReset: integer('requires_reset').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('teachers_school_idx').on(table.schoolId)]
);

export const students = pgTable(
  'students',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    studentIdNumber: text('student_id_number').notNull(),
    fullName: text('full_name').notNull(),
    gender: text('gender').notNull(),
    dob: text('dob'),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('students_school_id_num_idx').on(table.schoolId, table.studentIdNumber)]
);

export const parents = pgTable(
  'parents',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: text('full_name').notNull(),
    email: text('email'),
    phoneNumber: text('phone_number').notNull(),
    relationship: text('relationship').notNull().default('Parent/Guardian'),
    passwordHash: text('password_hash').notNull(),
    requiresReset: integer('requires_reset').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow(),
  },
  (table) => [index('parents_school_idx').on(table.schoolId)]
);

export const parentStudents = pgTable('parent_students', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  parentId: integer('parent_id')
    .references(() => parents.id, { onDelete: 'cascade' })
    .notNull(),
  studentId: integer('student_id')
    .references(() => students.id, { onDelete: 'cascade' })
    .notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const studentEnrollments = pgTable(
  'student_enrollments',
  {
    id: serial('id').primaryKey(),
    studentId: integer('student_id')
      .references(() => students.id, { onDelete: 'cascade' })
      .notNull(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    academicYear: text('academic_year').notNull(),
    gradeLevel: text('grade_level').notNull(),
    className: text('class_name').notNull(),
    curriculumType: text('curriculum_type'),
    cbcPathway: text('cbc_pathway'),
    promotionStatus: text('promotion_status').notNull().default('Pending'),
    verificationStatus: text('verification_status').notNull().default('Verified'),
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

export const gradeLevels = pgTable('grade_levels', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  gradeName: text('grade_name').notNull(),
  curriculumType: text('curriculum_type').notNull().default('CBC'),
  educationStage: text('education_stage'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const classNames = pgTable('class_names', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  className: text('class_name').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const classCurriculumConfigs = pgTable(
  'class_curriculum_configs',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    gradeLevel: text('grade_level').notNull(),
    className: text('class_name').notNull(),
    curriculumType: text('curriculum_type').notNull().default('CBC'),
    educationStage: text('education_stage'),
    cbcPathway: text('cbc_pathway'),
    selectedSubjectsJson: text('selected_subjects_json'),
    createdAt: timestamp('created_at').defaultNow(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [index('class_curriculum_school_idx').on(table.schoolId)]
);

export const subjects = pgTable('subjects', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  subjectName: text('subject_name').notNull(),
  shortName: text('short_name').notNull(),
  curriculumType: text('curriculum_type').notNull().default('BOTH'),
  category: text('category'),
  levelBand: text('level_band'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const teacherAssignments = pgTable(
  'teacher_assignments',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    teacherId: integer('teacher_id')
      .references(() => teachers.id, { onDelete: 'cascade' })
      .notNull(),
    subjectId: integer('subject_id')
      .references(() => subjects.id, { onDelete: 'cascade' })
      .notNull(),
    gradeLevel: text('grade_level').notNull(),
    className: text('class_name').notNull(),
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

export const marks = pgTable(
  'marks',
  {
    id: serial('id').primaryKey(),
    schoolId: integer('school_id')
      .references(() => schools.id, { onDelete: 'cascade' })
      .notNull(),
    enrollmentId: integer('enrollment_id')
      .references(() => studentEnrollments.id, { onDelete: 'cascade' })
      .notNull(),
    studentId: integer('student_id')
      .references(() => students.id, { onDelete: 'cascade' })
      .notNull(),
    studentIdNumber: text('student_id_number'),
    teacherId: integer('teacher_id').references(() => teachers.id, {
      onDelete: 'set null',
    }),
    subjectId: integer('subject_id')
      .references(() => subjects.id, { onDelete: 'cascade' })
      .notNull(),
    className: text('class_name').notNull(),
    academicYear: text('academic_year').notNull(),
    term: text('term').notNull(),
    assessmentType: text('assessment_type').notNull(),
    score: doublePrecision('score').notNull().default(0),
    absent: integer('absent').notNull().default(0),
    enteredBy: integer('entered_by'),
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

export const schoolPayments = pgTable('school_payments', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  pricingPlanId: integer('pricing_plan_id').references(() => pricingPlans.id),
  billingPeriod: text('billing_period').notNull(),
  academicYear: text('academic_year').notNull(),
  termName: text('term_name'),
  amountDue: doublePrecision('amount_due').notNull().default(0),
  amountPaid: doublePrecision('amount_paid').notNull().default(0),
  paymentStatus: text('payment_status').notNull().default('pending'),
  paymentDate: text('payment_date'),
  paymentMethod: text('payment_method'),
  paymentReference: text('payment_reference'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const schoolPaymentSubmissions = pgTable('school_payment_submissions', {
  id: serial('id').primaryKey(),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  schoolPaymentId: integer('school_payment_id').references(
    () => schoolPayments.id,
    { onDelete: 'set null' }
  ),
  amount: doublePrecision('amount').notNull(),
  transactionReference: text('transaction_reference').notNull(),
  paymentMessage: text('payment_message'),
  paymentDate: text('payment_date'),
  submittedBy: integer('submitted_by'),
  submittedRole: text('submitted_role').notNull(),
  submittedAt: timestamp('submitted_at').defaultNow(),
  verificationStatus: text('verification_status').notNull().default('pending'),
  verificationNotes: text('verification_notes'),
});

export const adminAuditLogs = pgTable('admin_audit_logs', {
  id: serial('id').primaryKey(),
  adminId: integer('admin_id'),
  adminName: text('admin_name').notNull(),
  actorRole: text('actor_role').notNull().default('admin'),
  scopeDistrict: text('scope_district'),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: integer('target_id'),
  targetName: text('target_name'),
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const districtAdmins = pgTable('district_admins', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phoneNumber: text('phone_number'),
  district: text('district').notNull(),
  province: text('province'),
  officeTitle: text('office_title').notNull().default('District System Administrator'),
  passwordHash: text('password_hash').notNull(),
  requiresReset: integer('requires_reset').notNull().default(0),
  isActive: integer('is_active').notNull().default(1),
  isDemo: integer('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const debsOfficers = pgTable('debs_officers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phoneNumber: text('phone_number'),
  district: text('district').notNull(),
  province: text('province'),
  officeTitle: text('office_title').notNull().default('District Education Board Secretary'),
  passwordHash: text('password_hash').notNull(),
  requiresReset: integer('requires_reset').notNull().default(0),
  isActive: integer('is_active').notNull().default(1),
  isDemo: integer('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const demoVersionRequests = pgTable('demo_version_requests', {
  id: serial('id').primaryKey(),
  requesterName: text('requester_name').notNull(),
  organizationName: text('organization_name').notNull(),
  organizationType: text('organization_type').notNull().default('school_secondary'),
  district: text('district'),
  email: text('email'),
  phoneNumber: text('phone_number').notNull(),
  demoRoleUsed: text('demo_role_used'),
  message: text('message'),
  status: text('status').notNull().default('new'),
  adminNotes: text('admin_notes'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const debsFollowups = pgTable('debs_followups', {
  id: serial('id').primaryKey(),
  debsOfficerId: integer('debs_officer_id').references(() => debsOfficers.id, {
    onDelete: 'set null',
  }),
  schoolId: integer('school_id')
    .references(() => schools.id, { onDelete: 'cascade' })
    .notNull(),
  district: text('district').notNull(),
  academicYear: text('academic_year').notNull(),
  term: text('term').notNull(),
  category: text('category').notNull(),
  subjectOrGrade: text('subject_or_grade'),
  priority: text('priority').notNull().default('high'),
  status: text('status').notNull().default('open'),
  notes: text('notes').notNull(),
  schoolResponse: text('school_response'),
  createdAt: timestamp('created_at').defaultNow(),
  resolvedAt: timestamp('resolved_at'),
});

export const peoOfficers = pgTable('peo_officers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull().unique(),
  phoneNumber: text('phone_number'),
  province: text('province').notNull(),
  officeTitle: text('office_title').notNull().default('Provincial Education Officer (PEO)'),
  passwordHash: text('password_hash').notNull(),
  requiresReset: integer('requires_reset').notNull().default(0),
  isActive: integer('is_active').notNull().default(1),
  isDemo: integer('is_demo').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const peoDirectives = pgTable('peo_directives', {
  id: serial('id').primaryKey(),
  peoOfficerId: integer('peo_officer_id').references(() => peoOfficers.id, {
    onDelete: 'set null',
  }),
  province: text('province').notNull(),
  targetDistrict: text('target_district'),
  targetSchoolId: integer('target_school_id').references(() => schools.id, {
    onDelete: 'cascade',
  }),
  academicYear: text('academic_year').notNull(),
  term: text('term').notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  priority: text('priority').notNull().default('high'),
  status: text('status').notNull().default('issued'),
  directiveText: text('directive_text').notNull(),
  responseText: text('response_text'),
  dueDate: text('due_date'),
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
