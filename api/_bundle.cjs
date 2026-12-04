var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc11) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc11 = __getOwnPropDesc(from, key)) || desc11.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/vercel-entry.ts
var vercel_entry_exports = {};
__export(vercel_entry_exports, {
  default: () => handler
});
module.exports = __toCommonJS(vercel_entry_exports);

// src/app.ts
var import_fs2 = __toESM(require("fs"), 1);
var import_path2 = __toESM(require("path"), 1);
var import_dotenv = __toESM(require("dotenv"), 1);
var import_express12 = __toESM(require("express"), 1);

// src/db/index.ts
var import_mysql2 = require("drizzle-orm/mysql2");
var import_node_postgres = require("drizzle-orm/node-postgres");
var import_promise = __toESM(require("mysql2/promise"), 1);
var import_pg = require("pg");

// src/db/dialect.ts
function resolveDatabaseUrl() {
  return process.env.DATABASE_URL?.trim() || process.env.MYSQL_URL?.trim() || process.env.POSTGRES_URL?.trim() || process.env.NEON_DATABASE_URL?.trim() || process.env.POSTGRES_PRISMA_URL?.trim() || process.env.DATABASE_URL_UNPOOLED?.trim() || process.env.POSTGRES_URL_NON_POOLING?.trim() || void 0;
}
function getSqlDialect() {
  const explicit = (process.env.DB_DIALECT || process.env.SQL_DIALECT || "").trim().toLowerCase();
  if (explicit === "mysql" || explicit === "mariadb") {
    return "mysql";
  }
  if (explicit === "postgres" || explicit === "postgresql" || explicit === "pg") {
    return "postgresql";
  }
  const url = (resolveDatabaseUrl() || "").toLowerCase();
  if (url.startsWith("mysql://") || url.startsWith("mysql2://")) {
    return "mysql";
  }
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
    return "postgresql";
  }
  if (process.env.MYSQL_HOST?.trim() && !process.env.PGHOST?.trim()) {
    return "mysql";
  }
  return "postgresql";
}
function isMysqlDialect() {
  return getSqlDialect() === "mysql";
}

// src/db/schema.mysql.ts
var schema_mysql_exports = {};
__export(schema_mysql_exports, {
  adminAuditLogs: () => adminAuditLogs,
  admins: () => admins,
  classCurriculumConfigs: () => classCurriculumConfigs,
  classNames: () => classNames,
  debsFollowups: () => debsFollowups,
  debsFollowupsRelations: () => debsFollowupsRelations,
  debsOfficers: () => debsOfficers,
  demoVersionRequests: () => demoVersionRequests,
  districtAdmins: () => districtAdmins,
  gradeLevels: () => gradeLevels,
  headteachers: () => headteachers,
  marks: () => marks,
  marksRelations: () => marksRelations,
  parentStudents: () => parentStudents,
  parents: () => parents,
  peoDirectives: () => peoDirectives,
  peoDirectivesRelations: () => peoDirectivesRelations,
  peoOfficers: () => peoOfficers,
  pricingPlans: () => pricingPlans,
  pricingPlansRelations: () => pricingPlansRelations,
  schoolIt: () => schoolIt,
  schoolPaymentSubmissions: () => schoolPaymentSubmissions,
  schoolPayments: () => schoolPayments,
  schools: () => schools,
  schoolsRelations: () => schoolsRelations,
  socialLinks: () => socialLinks,
  studentEnrollments: () => studentEnrollments,
  studentEnrollmentsRelations: () => studentEnrollmentsRelations,
  students: () => students,
  studentsRelations: () => studentsRelations,
  subjects: () => subjects,
  teacherAssignments: () => teacherAssignments,
  teacherAssignmentsRelations: () => teacherAssignmentsRelations,
  teachers: () => teachers,
  teachersRelations: () => teachersRelations,
  trustedDevices: () => trustedDevices,
  users: () => users,
  zambiaDistricts: () => zambiaDistricts
});
var import_drizzle_orm = require("drizzle-orm");
var import_mysql_core = require("drizzle-orm/mysql-core");
var users = (0, import_mysql_core.mysqlTable)("users", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  uid: (0, import_mysql_core.varchar)("uid", { length: 191 }).notNull().unique(),
  email: (0, import_mysql_core.varchar)("email", { length: 191 }).notNull(),
  displayName: (0, import_mysql_core.varchar)("display_name", { length: 191 }),
  linkedRole: (0, import_mysql_core.varchar)("linked_role", { length: 64 }),
  linkedSchoolId: (0, import_mysql_core.int)("linked_school_id"),
  linkedEntityId: (0, import_mysql_core.int)("linked_entity_id"),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var pricingPlans = (0, import_mysql_core.mysqlTable)("pricing_plans", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  planName: (0, import_mysql_core.varchar)("plan_name", { length: 191 }).notNull(),
  planCode: (0, import_mysql_core.varchar)("plan_code", { length: 128 }).notNull().unique(),
  price: (0, import_mysql_core.double)("price").notNull().default(0),
  billingPeriod: (0, import_mysql_core.varchar)("billing_period", { length: 64 }).notNull().default("term"),
  extraMonths: (0, import_mysql_core.int)("extra_months").notNull().default(0),
  description: (0, import_mysql_core.text)("description"),
  isActive: (0, import_mysql_core.int)("is_active").notNull().default(1),
  sortOrder: (0, import_mysql_core.int)("sort_order").notNull().default(0),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var admins = (0, import_mysql_core.mysqlTable)("admins", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
  email: (0, import_mysql_core.varchar)("email", { length: 191 }).notNull().unique(),
  phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }),
  passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
  roleLabel: (0, import_mysql_core.varchar)("role_label", { length: 128 }).notNull().default("Super Admin"),
  requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
  isDefaultSeeded: (0, import_mysql_core.int)("is_default_seeded").notNull().default(0),
  setupCompleted: (0, import_mysql_core.int)("setup_completed").notNull().default(0),
  secretCodeHash: (0, import_mysql_core.text)("secret_code_hash"),
  secretCodeUpdatedAt: (0, import_mysql_core.timestamp)("secret_code_updated_at"),
  secretVerifyAttempts: (0, import_mysql_core.int)("secret_verify_attempts").notNull().default(0),
  secretLockedUntil: (0, import_mysql_core.timestamp)("secret_locked_until"),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var trustedDevices = (0, import_mysql_core.mysqlTable)(
  "trusted_devices",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    deviceTokenHash: (0, import_mysql_core.varchar)("device_token_hash", { length: 191 }).notNull(),
    role: (0, import_mysql_core.varchar)("role", { length: 64 }).notNull(),
    schoolId: (0, import_mysql_core.int)("school_id"),
    entityId: (0, import_mysql_core.int)("entity_id").notNull(),
    displayName: (0, import_mysql_core.varchar)("display_name", { length: 191 }).notNull(),
    identityLabel: (0, import_mysql_core.varchar)("identity_label", { length: 191 }).notNull(),
    schoolName: (0, import_mysql_core.varchar)("school_name", { length: 191 }),
    schoolCode: (0, import_mysql_core.varchar)("school_code", { length: 64 }),
    staySignedIn: (0, import_mysql_core.int)("stay_signed_in").notNull().default(1),
    lastUsedAt: (0, import_mysql_core.timestamp)("last_used_at").defaultNow(),
    expiresAt: (0, import_mysql_core.timestamp)("expires_at").notNull(),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_mysql_core.index)("trusted_devices_token_hash_idx").on(table.deviceTokenHash),
    (0, import_mysql_core.index)("trusted_devices_role_entity_idx").on(table.role, table.entityId)
  ]
);
var socialLinks = (0, import_mysql_core.mysqlTable)(
  "social_links",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    firebaseUid: (0, import_mysql_core.varchar)("firebase_uid", { length: 191 }).notNull(),
    provider: (0, import_mysql_core.varchar)("provider", { length: 64 }).notNull().default("google"),
    email: (0, import_mysql_core.varchar)("email", { length: 191 }).notNull(),
    displayName: (0, import_mysql_core.varchar)("display_name", { length: 191 }),
    role: (0, import_mysql_core.varchar)("role", { length: 64 }).notNull(),
    schoolId: (0, import_mysql_core.int)("school_id"),
    entityId: (0, import_mysql_core.int)("entity_id").notNull(),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_mysql_core.index)("social_links_uid_idx").on(table.firebaseUid),
    (0, import_mysql_core.index)("social_links_email_idx").on(table.email),
    (0, import_mysql_core.index)("social_links_role_entity_idx").on(table.role, table.entityId)
  ]
);
var schools = (0, import_mysql_core.mysqlTable)("schools", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  pricingPlanId: (0, import_mysql_core.int)("pricing_plan_id").references(() => pricingPlans.id),
  schoolName: (0, import_mysql_core.varchar)("school_name", { length: 191 }).notNull(),
  schoolCode: (0, import_mysql_core.varchar)("school_code", { length: 64 }),
  schoolLevel: (0, import_mysql_core.varchar)("school_level", { length: 64 }).notNull().default("secondary"),
  curriculumMode: (0, import_mysql_core.varchar)("curriculum_mode", { length: 64 }).notNull().default("DUAL"),
  district: (0, import_mysql_core.varchar)("district", { length: 128 }),
  province: (0, import_mysql_core.varchar)("province", { length: 128 }),
  classNamingSystem: (0, import_mysql_core.varchar)("class_naming_system", { length: 64 }),
  classNamingType: (0, import_mysql_core.varchar)("class_naming_type", { length: 64 }),
  classNamingCustom: (0, import_mysql_core.varchar)("class_naming_custom", { length: 191 }),
  gradeSetupDone: (0, import_mysql_core.int)("grade_setup_done").notNull().default(0),
  isDeleted: (0, import_mysql_core.int)("is_deleted").notNull().default(0),
  isSuspended: (0, import_mysql_core.int)("is_suspended").notNull().default(0),
  suspensionReason: (0, import_mysql_core.text)("suspension_reason"),
  suspendedAt: (0, import_mysql_core.timestamp)("suspended_at"),
  complianceStatus: (0, import_mysql_core.varchar)("compliance_status", { length: 64 }).notNull().default("compliant"),
  complianceNotes: (0, import_mysql_core.text)("compliance_notes"),
  lastCheckedAt: (0, import_mysql_core.timestamp)("last_checked_at"),
  isDemo: (0, import_mysql_core.int)("is_demo").notNull().default(0),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var zambiaDistricts = (0, import_mysql_core.mysqlTable)(
  "zambia_districts",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    province: (0, import_mysql_core.varchar)("province", { length: 128 }).notNull(),
    districtName: (0, import_mysql_core.varchar)("district_name", { length: 128 }).notNull(),
    isCustom: (0, import_mysql_core.int)("is_custom").notNull().default(0),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_mysql_core.uniqueIndex)("zambia_districts_prov_dist_uq").on(table.province, table.districtName)]
);
var headteachers = (0, import_mysql_core.mysqlTable)(
  "headteachers",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
    email: (0, import_mysql_core.varchar)("email", { length: 191 }),
    phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }).notNull(),
    gender: (0, import_mysql_core.varchar)("gender", { length: 32 }).notNull().default("Male"),
    passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
    requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
    mustChangePassword: (0, import_mysql_core.int)("must_change_password").notNull().default(0),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_mysql_core.index)("headteachers_school_idx").on(table.schoolId)]
);
var schoolIt = (0, import_mysql_core.mysqlTable)(
  "school_it",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
    email: (0, import_mysql_core.varchar)("email", { length: 191 }),
    phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }).notNull(),
    gender: (0, import_mysql_core.varchar)("gender", { length: 32 }).notNull().default("Male"),
    roleType: (0, import_mysql_core.varchar)("role_type", { length: 64 }).notNull().default("primary"),
    isActive: (0, import_mysql_core.int)("is_active").notNull().default(1),
    passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
    forcePasswordChange: (0, import_mysql_core.int)("force_password_change").notNull().default(0),
    requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_mysql_core.index)("school_it_school_idx").on(table.schoolId)]
);
var teachers = (0, import_mysql_core.mysqlTable)(
  "teachers",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
    email: (0, import_mysql_core.varchar)("email", { length: 191 }),
    phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }).notNull(),
    gender: (0, import_mysql_core.varchar)("gender", { length: 32 }).notNull().default("Male"),
    level: (0, import_mysql_core.varchar)("level", { length: 64 }).notNull().default("secondary"),
    passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
    requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_mysql_core.index)("teachers_school_idx").on(table.schoolId)]
);
var students = (0, import_mysql_core.mysqlTable)(
  "students",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    studentIdNumber: (0, import_mysql_core.varchar)("student_id_number", { length: 64 }).notNull(),
    fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
    gender: (0, import_mysql_core.varchar)("gender", { length: 32 }).notNull(),
    dob: (0, import_mysql_core.varchar)("dob", { length: 64 }),
    status: (0, import_mysql_core.varchar)("status", { length: 64 }).notNull().default("active"),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_mysql_core.index)("students_school_id_num_idx").on(table.schoolId, table.studentIdNumber)]
);
var parents = (0, import_mysql_core.mysqlTable)(
  "parents",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
    email: (0, import_mysql_core.varchar)("email", { length: 191 }),
    phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }).notNull(),
    relationship: (0, import_mysql_core.varchar)("relationship", { length: 64 }).notNull().default("Parent/Guardian"),
    passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
    requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_mysql_core.index)("parents_school_idx").on(table.schoolId)]
);
var parentStudents = (0, import_mysql_core.mysqlTable)("parent_students", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
  parentId: (0, import_mysql_core.int)("parent_id").references(() => parents.id, { onDelete: "cascade" }).notNull(),
  studentId: (0, import_mysql_core.int)("student_id").references(() => students.id, { onDelete: "cascade" }).notNull(),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var studentEnrollments = (0, import_mysql_core.mysqlTable)(
  "student_enrollments",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    studentId: (0, import_mysql_core.int)("student_id").references(() => students.id, { onDelete: "cascade" }).notNull(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    academicYear: (0, import_mysql_core.varchar)("academic_year", { length: 32 }).notNull(),
    gradeLevel: (0, import_mysql_core.varchar)("grade_level", { length: 64 }).notNull(),
    className: (0, import_mysql_core.varchar)("class_name", { length: 64 }).notNull(),
    curriculumType: (0, import_mysql_core.varchar)("curriculum_type", { length: 64 }),
    cbcPathway: (0, import_mysql_core.varchar)("cbc_pathway", { length: 128 }),
    promotionStatus: (0, import_mysql_core.varchar)("promotion_status", { length: 64 }).notNull().default("Pending"),
    verificationStatus: (0, import_mysql_core.varchar)("verification_status", { length: 64 }).notNull().default("Verified"),
    enrolledAt: (0, import_mysql_core.timestamp)("enrolled_at").defaultNow()
  },
  (table) => [
    (0, import_mysql_core.index)("enrollments_school_year_grade_class_idx").on(
      table.schoolId,
      table.academicYear,
      table.gradeLevel,
      table.className
    ),
    (0, import_mysql_core.index)("enrollments_school_student_idx").on(table.schoolId, table.studentId)
  ]
);
var gradeLevels = (0, import_mysql_core.mysqlTable)("grade_levels", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
  gradeName: (0, import_mysql_core.varchar)("grade_name", { length: 64 }).notNull(),
  curriculumType: (0, import_mysql_core.varchar)("curriculum_type", { length: 64 }).notNull().default("CBC"),
  educationStage: (0, import_mysql_core.varchar)("education_stage", { length: 64 }),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var classNames = (0, import_mysql_core.mysqlTable)("class_names", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
  className: (0, import_mysql_core.varchar)("class_name", { length: 64 }).notNull(),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var classCurriculumConfigs = (0, import_mysql_core.mysqlTable)(
  "class_curriculum_configs",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    gradeLevel: (0, import_mysql_core.varchar)("grade_level", { length: 64 }).notNull(),
    className: (0, import_mysql_core.varchar)("class_name", { length: 64 }).notNull(),
    curriculumType: (0, import_mysql_core.varchar)("curriculum_type", { length: 64 }).notNull().default("CBC"),
    educationStage: (0, import_mysql_core.varchar)("education_stage", { length: 64 }),
    cbcPathway: (0, import_mysql_core.varchar)("cbc_pathway", { length: 128 }),
    selectedSubjectsJson: (0, import_mysql_core.text)("selected_subjects_json"),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow(),
    updatedAt: (0, import_mysql_core.timestamp)("updated_at").defaultNow()
  },
  (table) => [
    (0, import_mysql_core.index)("class_curriculum_school_idx").on(table.schoolId),
    (0, import_mysql_core.uniqueIndex)("class_curriculum_configs_school_grade_class_uq").on(
      table.schoolId,
      table.gradeLevel,
      table.className
    )
  ]
);
var subjects = (0, import_mysql_core.mysqlTable)("subjects", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
  subjectName: (0, import_mysql_core.varchar)("subject_name", { length: 191 }).notNull(),
  shortName: (0, import_mysql_core.varchar)("short_name", { length: 64 }).notNull(),
  curriculumType: (0, import_mysql_core.varchar)("curriculum_type", { length: 64 }).notNull().default("BOTH"),
  category: (0, import_mysql_core.varchar)("category", { length: 64 }),
  levelBand: (0, import_mysql_core.varchar)("level_band", { length: 64 }),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var teacherAssignments = (0, import_mysql_core.mysqlTable)(
  "teacher_assignments",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    teacherId: (0, import_mysql_core.int)("teacher_id").references(() => teachers.id, { onDelete: "cascade" }).notNull(),
    subjectId: (0, import_mysql_core.int)("subject_id").references(() => subjects.id, { onDelete: "cascade" }).notNull(),
    gradeLevel: (0, import_mysql_core.varchar)("grade_level", { length: 64 }).notNull(),
    className: (0, import_mysql_core.varchar)("class_name", { length: 64 }).notNull(),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_mysql_core.index)("assignments_lookup_idx").on(
      table.schoolId,
      table.teacherId,
      table.gradeLevel,
      table.className,
      table.subjectId
    )
  ]
);
var marks = (0, import_mysql_core.mysqlTable)(
  "marks",
  {
    id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
    schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
    enrollmentId: (0, import_mysql_core.int)("enrollment_id").references(() => studentEnrollments.id, { onDelete: "cascade" }).notNull(),
    studentId: (0, import_mysql_core.int)("student_id").references(() => students.id, { onDelete: "cascade" }).notNull(),
    studentIdNumber: (0, import_mysql_core.varchar)("student_id_number", { length: 64 }),
    teacherId: (0, import_mysql_core.int)("teacher_id").references(() => teachers.id, {
      onDelete: "set null"
    }),
    subjectId: (0, import_mysql_core.int)("subject_id").references(() => subjects.id, { onDelete: "cascade" }).notNull(),
    className: (0, import_mysql_core.varchar)("class_name", { length: 64 }).notNull(),
    academicYear: (0, import_mysql_core.varchar)("academic_year", { length: 32 }).notNull(),
    term: (0, import_mysql_core.varchar)("term", { length: 32 }).notNull(),
    assessmentType: (0, import_mysql_core.varchar)("assessment_type", { length: 64 }).notNull(),
    score: (0, import_mysql_core.double)("score").notNull().default(0),
    absent: (0, import_mysql_core.int)("absent").notNull().default(0),
    enteredBy: (0, import_mysql_core.int)("entered_by"),
    createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_mysql_core.uniqueIndex)("marks_unique_assessment_idx").on(
      table.enrollmentId,
      table.subjectId,
      table.term,
      table.academicYear,
      table.assessmentType,
      table.schoolId
    ),
    (0, import_mysql_core.index)("marks_school_period_subject_idx").on(
      table.schoolId,
      table.academicYear,
      table.term,
      table.assessmentType,
      table.subjectId
    ),
    (0, import_mysql_core.index)("marks_school_student_idx").on(table.schoolId, table.studentId)
  ]
);
var schoolPayments = (0, import_mysql_core.mysqlTable)("school_payments", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
  pricingPlanId: (0, import_mysql_core.int)("pricing_plan_id").references(() => pricingPlans.id),
  billingPeriod: (0, import_mysql_core.varchar)("billing_period", { length: 64 }).notNull(),
  academicYear: (0, import_mysql_core.varchar)("academic_year", { length: 32 }).notNull(),
  termName: (0, import_mysql_core.varchar)("term_name", { length: 64 }),
  amountDue: (0, import_mysql_core.double)("amount_due").notNull().default(0),
  amountPaid: (0, import_mysql_core.double)("amount_paid").notNull().default(0),
  paymentStatus: (0, import_mysql_core.varchar)("payment_status", { length: 64 }).notNull().default("pending"),
  paymentDate: (0, import_mysql_core.varchar)("payment_date", { length: 64 }),
  paymentMethod: (0, import_mysql_core.varchar)("payment_method", { length: 64 }),
  paymentReference: (0, import_mysql_core.varchar)("payment_reference", { length: 191 }),
  notes: (0, import_mysql_core.text)("notes"),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow(),
  updatedAt: (0, import_mysql_core.timestamp)("updated_at").defaultNow()
});
var schoolPaymentSubmissions = (0, import_mysql_core.mysqlTable)("school_payment_submissions", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
  schoolPaymentId: (0, import_mysql_core.int)("school_payment_id").references(
    () => schoolPayments.id,
    { onDelete: "set null" }
  ),
  amount: (0, import_mysql_core.double)("amount").notNull(),
  transactionReference: (0, import_mysql_core.varchar)("transaction_reference", { length: 191 }).notNull(),
  paymentMessage: (0, import_mysql_core.text)("payment_message"),
  paymentDate: (0, import_mysql_core.varchar)("payment_date", { length: 64 }),
  submittedBy: (0, import_mysql_core.int)("submitted_by"),
  submittedRole: (0, import_mysql_core.varchar)("submitted_role", { length: 64 }).notNull(),
  submittedAt: (0, import_mysql_core.timestamp)("submitted_at").defaultNow(),
  verificationStatus: (0, import_mysql_core.varchar)("verification_status", { length: 64 }).notNull().default("pending"),
  verificationNotes: (0, import_mysql_core.text)("verification_notes")
});
var adminAuditLogs = (0, import_mysql_core.mysqlTable)("admin_audit_logs", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  adminId: (0, import_mysql_core.int)("admin_id"),
  adminName: (0, import_mysql_core.varchar)("admin_name", { length: 191 }).notNull(),
  actorRole: (0, import_mysql_core.varchar)("actor_role", { length: 64 }).notNull().default("admin"),
  scopeDistrict: (0, import_mysql_core.varchar)("scope_district", { length: 128 }),
  action: (0, import_mysql_core.varchar)("action", { length: 128 }).notNull(),
  targetType: (0, import_mysql_core.varchar)("target_type", { length: 128 }).notNull(),
  targetId: (0, import_mysql_core.int)("target_id"),
  targetName: (0, import_mysql_core.varchar)("target_name", { length: 191 }),
  details: (0, import_mysql_core.text)("details"),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var districtAdmins = (0, import_mysql_core.mysqlTable)("district_admins", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
  email: (0, import_mysql_core.varchar)("email", { length: 191 }).notNull().unique(),
  phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }),
  district: (0, import_mysql_core.varchar)("district", { length: 128 }).notNull(),
  province: (0, import_mysql_core.varchar)("province", { length: 128 }),
  officeTitle: (0, import_mysql_core.varchar)("office_title", { length: 191 }).notNull().default("District System Administrator"),
  passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
  requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
  isActive: (0, import_mysql_core.int)("is_active").notNull().default(1),
  isDemo: (0, import_mysql_core.int)("is_demo").notNull().default(0),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var debsOfficers = (0, import_mysql_core.mysqlTable)("debs_officers", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
  email: (0, import_mysql_core.varchar)("email", { length: 191 }).notNull().unique(),
  phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }),
  district: (0, import_mysql_core.varchar)("district", { length: 128 }).notNull(),
  province: (0, import_mysql_core.varchar)("province", { length: 128 }),
  officeTitle: (0, import_mysql_core.varchar)("office_title", { length: 191 }).notNull().default("District Education Board Secretary"),
  passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
  requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
  isActive: (0, import_mysql_core.int)("is_active").notNull().default(1),
  isDemo: (0, import_mysql_core.int)("is_demo").notNull().default(0),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var demoVersionRequests = (0, import_mysql_core.mysqlTable)("demo_version_requests", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  requesterName: (0, import_mysql_core.varchar)("requester_name", { length: 191 }).notNull(),
  organizationName: (0, import_mysql_core.varchar)("organization_name", { length: 191 }).notNull(),
  organizationType: (0, import_mysql_core.varchar)("organization_type", { length: 64 }).notNull().default("school_secondary"),
  district: (0, import_mysql_core.varchar)("district", { length: 128 }),
  email: (0, import_mysql_core.varchar)("email", { length: 191 }),
  phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }).notNull(),
  demoRoleUsed: (0, import_mysql_core.varchar)("demo_role_used", { length: 64 }),
  message: (0, import_mysql_core.text)("message"),
  status: (0, import_mysql_core.varchar)("status", { length: 64 }).notNull().default("new"),
  adminNotes: (0, import_mysql_core.text)("admin_notes"),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow(),
  updatedAt: (0, import_mysql_core.timestamp)("updated_at").defaultNow()
});
var debsFollowups = (0, import_mysql_core.mysqlTable)("debs_followups", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  debsOfficerId: (0, import_mysql_core.int)("debs_officer_id").references(() => debsOfficers.id, {
    onDelete: "set null"
  }),
  schoolId: (0, import_mysql_core.int)("school_id").references(() => schools.id, { onDelete: "cascade" }).notNull(),
  district: (0, import_mysql_core.varchar)("district", { length: 128 }).notNull(),
  academicYear: (0, import_mysql_core.varchar)("academic_year", { length: 32 }).notNull(),
  term: (0, import_mysql_core.varchar)("term", { length: 32 }).notNull(),
  category: (0, import_mysql_core.varchar)("category", { length: 128 }).notNull(),
  subjectOrGrade: (0, import_mysql_core.varchar)("subject_or_grade", { length: 128 }),
  priority: (0, import_mysql_core.varchar)("priority", { length: 32 }).notNull().default("high"),
  status: (0, import_mysql_core.varchar)("status", { length: 32 }).notNull().default("open"),
  notes: (0, import_mysql_core.text)("notes").notNull(),
  schoolResponse: (0, import_mysql_core.text)("school_response"),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow(),
  resolvedAt: (0, import_mysql_core.timestamp)("resolved_at")
});
var peoOfficers = (0, import_mysql_core.mysqlTable)("peo_officers", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  fullName: (0, import_mysql_core.varchar)("full_name", { length: 191 }).notNull(),
  email: (0, import_mysql_core.varchar)("email", { length: 191 }).notNull().unique(),
  phoneNumber: (0, import_mysql_core.varchar)("phone_number", { length: 64 }),
  province: (0, import_mysql_core.varchar)("province", { length: 128 }).notNull(),
  officeTitle: (0, import_mysql_core.varchar)("office_title", { length: 191 }).notNull().default("Provincial Education Officer (PEO)"),
  passwordHash: (0, import_mysql_core.text)("password_hash").notNull(),
  requiresReset: (0, import_mysql_core.int)("requires_reset").notNull().default(0),
  isActive: (0, import_mysql_core.int)("is_active").notNull().default(1),
  isDemo: (0, import_mysql_core.int)("is_demo").notNull().default(0),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow()
});
var peoDirectives = (0, import_mysql_core.mysqlTable)("peo_directives", {
  id: (0, import_mysql_core.int)("id").autoincrement().primaryKey(),
  peoOfficerId: (0, import_mysql_core.int)("peo_officer_id").references(() => peoOfficers.id, {
    onDelete: "set null"
  }),
  province: (0, import_mysql_core.varchar)("province", { length: 128 }).notNull(),
  targetDistrict: (0, import_mysql_core.varchar)("target_district", { length: 128 }),
  targetSchoolId: (0, import_mysql_core.int)("target_school_id").references(() => schools.id, {
    onDelete: "cascade"
  }),
  academicYear: (0, import_mysql_core.varchar)("academic_year", { length: 32 }).notNull(),
  term: (0, import_mysql_core.varchar)("term", { length: 32 }).notNull(),
  category: (0, import_mysql_core.varchar)("category", { length: 128 }).notNull(),
  title: (0, import_mysql_core.varchar)("title", { length: 191 }).notNull(),
  priority: (0, import_mysql_core.varchar)("priority", { length: 32 }).notNull().default("high"),
  status: (0, import_mysql_core.varchar)("status", { length: 32 }).notNull().default("issued"),
  directiveText: (0, import_mysql_core.text)("directive_text").notNull(),
  responseText: (0, import_mysql_core.text)("response_text"),
  dueDate: (0, import_mysql_core.varchar)("due_date", { length: 64 }),
  createdAt: (0, import_mysql_core.timestamp)("created_at").defaultNow(),
  resolvedAt: (0, import_mysql_core.timestamp)("resolved_at")
});
var debsFollowupsRelations = (0, import_drizzle_orm.relations)(debsFollowups, ({ one }) => ({
  officer: one(debsOfficers, {
    fields: [debsFollowups.debsOfficerId],
    references: [debsOfficers.id]
  }),
  school: one(schools, {
    fields: [debsFollowups.schoolId],
    references: [schools.id]
  })
}));
var peoDirectivesRelations = (0, import_drizzle_orm.relations)(peoDirectives, ({ one }) => ({
  officer: one(peoOfficers, {
    fields: [peoDirectives.peoOfficerId],
    references: [peoOfficers.id]
  }),
  school: one(schools, {
    fields: [peoDirectives.targetSchoolId],
    references: [schools.id]
  })
}));
var pricingPlansRelations = (0, import_drizzle_orm.relations)(pricingPlans, ({ many }) => ({
  schools: many(schools)
}));
var schoolsRelations = (0, import_drizzle_orm.relations)(schools, ({ one, many }) => ({
  pricingPlan: one(pricingPlans, {
    fields: [schools.pricingPlanId],
    references: [pricingPlans.id]
  }),
  headteachers: many(headteachers),
  schoolItOfficers: many(schoolIt),
  teachers: many(teachers),
  students: many(students),
  gradeLevels: many(gradeLevels),
  classNames: many(classNames),
  subjects: many(subjects),
  payments: many(schoolPayments),
  paymentSubmissions: many(schoolPaymentSubmissions)
}));
var studentsRelations = (0, import_drizzle_orm.relations)(students, ({ one, many }) => ({
  school: one(schools, {
    fields: [students.schoolId],
    references: [schools.id]
  }),
  enrollments: many(studentEnrollments),
  marks: many(marks)
}));
var studentEnrollmentsRelations = (0, import_drizzle_orm.relations)(
  studentEnrollments,
  ({ one, many }) => ({
    student: one(students, {
      fields: [studentEnrollments.studentId],
      references: [students.id]
    }),
    school: one(schools, {
      fields: [studentEnrollments.schoolId],
      references: [schools.id]
    }),
    marks: many(marks)
  })
);
var teachersRelations = (0, import_drizzle_orm.relations)(teachers, ({ one, many }) => ({
  school: one(schools, {
    fields: [teachers.schoolId],
    references: [schools.id]
  }),
  assignments: many(teacherAssignments)
}));
var teacherAssignmentsRelations = (0, import_drizzle_orm.relations)(
  teacherAssignments,
  ({ one }) => ({
    school: one(schools, {
      fields: [teacherAssignments.schoolId],
      references: [schools.id]
    }),
    teacher: one(teachers, {
      fields: [teacherAssignments.teacherId],
      references: [teachers.id]
    }),
    subject: one(subjects, {
      fields: [teacherAssignments.subjectId],
      references: [subjects.id]
    })
  })
);
var marksRelations = (0, import_drizzle_orm.relations)(marks, ({ one }) => ({
  school: one(schools, {
    fields: [marks.schoolId],
    references: [schools.id]
  }),
  enrollment: one(studentEnrollments, {
    fields: [marks.enrollmentId],
    references: [studentEnrollments.id]
  }),
  student: one(students, {
    fields: [marks.studentId],
    references: [students.id]
  }),
  subject: one(subjects, {
    fields: [marks.subjectId],
    references: [subjects.id]
  })
}));

// src/db/schema.pg.ts
var schema_pg_exports = {};
__export(schema_pg_exports, {
  adminAuditLogs: () => adminAuditLogs2,
  admins: () => admins2,
  classCurriculumConfigs: () => classCurriculumConfigs2,
  classNames: () => classNames2,
  debsFollowups: () => debsFollowups2,
  debsFollowupsRelations: () => debsFollowupsRelations2,
  debsOfficers: () => debsOfficers2,
  demoVersionRequests: () => demoVersionRequests2,
  districtAdmins: () => districtAdmins2,
  gradeLevels: () => gradeLevels2,
  headteachers: () => headteachers2,
  marks: () => marks2,
  marksRelations: () => marksRelations2,
  parentStudents: () => parentStudents2,
  parents: () => parents2,
  peoDirectives: () => peoDirectives2,
  peoDirectivesRelations: () => peoDirectivesRelations2,
  peoOfficers: () => peoOfficers2,
  pricingPlans: () => pricingPlans2,
  pricingPlansRelations: () => pricingPlansRelations2,
  schoolIt: () => schoolIt2,
  schoolPaymentSubmissions: () => schoolPaymentSubmissions2,
  schoolPayments: () => schoolPayments2,
  schools: () => schools2,
  schoolsRelations: () => schoolsRelations2,
  socialLinks: () => socialLinks2,
  studentEnrollments: () => studentEnrollments2,
  studentEnrollmentsRelations: () => studentEnrollmentsRelations2,
  students: () => students2,
  studentsRelations: () => studentsRelations2,
  subjects: () => subjects2,
  teacherAssignments: () => teacherAssignments2,
  teacherAssignmentsRelations: () => teacherAssignmentsRelations2,
  teachers: () => teachers2,
  teachersRelations: () => teachersRelations2,
  trustedDevices: () => trustedDevices2,
  users: () => users2,
  zambiaDistricts: () => zambiaDistricts2
});
var import_drizzle_orm2 = require("drizzle-orm");
var import_pg_core = require("drizzle-orm/pg-core");
var users2 = (0, import_pg_core.pgTable)("users", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  uid: (0, import_pg_core.text)("uid").notNull().unique(),
  email: (0, import_pg_core.text)("email").notNull(),
  displayName: (0, import_pg_core.text)("display_name"),
  linkedRole: (0, import_pg_core.text)("linked_role"),
  linkedSchoolId: (0, import_pg_core.integer)("linked_school_id"),
  linkedEntityId: (0, import_pg_core.integer)("linked_entity_id"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var pricingPlans2 = (0, import_pg_core.pgTable)("pricing_plans", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  planName: (0, import_pg_core.text)("plan_name").notNull(),
  planCode: (0, import_pg_core.text)("plan_code").notNull().unique(),
  price: (0, import_pg_core.doublePrecision)("price").notNull().default(0),
  billingPeriod: (0, import_pg_core.text)("billing_period").notNull().default("term"),
  extraMonths: (0, import_pg_core.integer)("extra_months").notNull().default(0),
  description: (0, import_pg_core.text)("description"),
  isActive: (0, import_pg_core.integer)("is_active").notNull().default(1),
  sortOrder: (0, import_pg_core.integer)("sort_order").notNull().default(0),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var admins2 = (0, import_pg_core.pgTable)("admins", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  fullName: (0, import_pg_core.text)("full_name").notNull(),
  email: (0, import_pg_core.text)("email").notNull().unique(),
  phoneNumber: (0, import_pg_core.text)("phone_number"),
  passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
  roleLabel: (0, import_pg_core.text)("role_label").notNull().default("Super Admin"),
  requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
  isDefaultSeeded: (0, import_pg_core.integer)("is_default_seeded").notNull().default(0),
  setupCompleted: (0, import_pg_core.integer)("setup_completed").notNull().default(0),
  secretCodeHash: (0, import_pg_core.text)("secret_code_hash"),
  secretCodeUpdatedAt: (0, import_pg_core.timestamp)("secret_code_updated_at"),
  secretVerifyAttempts: (0, import_pg_core.integer)("secret_verify_attempts").notNull().default(0),
  secretLockedUntil: (0, import_pg_core.timestamp)("secret_locked_until"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var trustedDevices2 = (0, import_pg_core.pgTable)(
  "trusted_devices",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    deviceTokenHash: (0, import_pg_core.text)("device_token_hash").notNull(),
    role: (0, import_pg_core.text)("role").notNull(),
    schoolId: (0, import_pg_core.integer)("school_id"),
    entityId: (0, import_pg_core.integer)("entity_id").notNull(),
    displayName: (0, import_pg_core.text)("display_name").notNull(),
    identityLabel: (0, import_pg_core.text)("identity_label").notNull(),
    schoolName: (0, import_pg_core.text)("school_name"),
    schoolCode: (0, import_pg_core.text)("school_code"),
    staySignedIn: (0, import_pg_core.integer)("stay_signed_in").notNull().default(1),
    lastUsedAt: (0, import_pg_core.timestamp)("last_used_at").defaultNow(),
    expiresAt: (0, import_pg_core.timestamp)("expires_at").notNull(),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_pg_core.index)("trusted_devices_token_hash_idx").on(table.deviceTokenHash),
    (0, import_pg_core.index)("trusted_devices_role_entity_idx").on(table.role, table.entityId)
  ]
);
var socialLinks2 = (0, import_pg_core.pgTable)(
  "social_links",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    firebaseUid: (0, import_pg_core.text)("firebase_uid").notNull(),
    provider: (0, import_pg_core.text)("provider").notNull().default("google"),
    email: (0, import_pg_core.text)("email").notNull(),
    displayName: (0, import_pg_core.text)("display_name"),
    role: (0, import_pg_core.text)("role").notNull(),
    schoolId: (0, import_pg_core.integer)("school_id"),
    entityId: (0, import_pg_core.integer)("entity_id").notNull(),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_pg_core.index)("social_links_uid_idx").on(table.firebaseUid),
    (0, import_pg_core.index)("social_links_email_idx").on(table.email),
    (0, import_pg_core.index)("social_links_role_entity_idx").on(table.role, table.entityId)
  ]
);
var schools2 = (0, import_pg_core.pgTable)("schools", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  pricingPlanId: (0, import_pg_core.integer)("pricing_plan_id").references(() => pricingPlans2.id),
  schoolName: (0, import_pg_core.text)("school_name").notNull(),
  schoolCode: (0, import_pg_core.text)("school_code"),
  schoolLevel: (0, import_pg_core.text)("school_level").notNull().default("secondary"),
  curriculumMode: (0, import_pg_core.text)("curriculum_mode").notNull().default("DUAL"),
  district: (0, import_pg_core.text)("district"),
  province: (0, import_pg_core.text)("province"),
  classNamingSystem: (0, import_pg_core.text)("class_naming_system"),
  classNamingType: (0, import_pg_core.text)("class_naming_type"),
  classNamingCustom: (0, import_pg_core.text)("class_naming_custom"),
  gradeSetupDone: (0, import_pg_core.integer)("grade_setup_done").notNull().default(0),
  isDeleted: (0, import_pg_core.integer)("is_deleted").notNull().default(0),
  isSuspended: (0, import_pg_core.integer)("is_suspended").notNull().default(0),
  suspensionReason: (0, import_pg_core.text)("suspension_reason"),
  suspendedAt: (0, import_pg_core.timestamp)("suspended_at"),
  complianceStatus: (0, import_pg_core.text)("compliance_status").notNull().default("compliant"),
  complianceNotes: (0, import_pg_core.text)("compliance_notes"),
  lastCheckedAt: (0, import_pg_core.timestamp)("last_checked_at"),
  isDemo: (0, import_pg_core.integer)("is_demo").notNull().default(0),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var zambiaDistricts2 = (0, import_pg_core.pgTable)("zambia_districts", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  province: (0, import_pg_core.text)("province").notNull(),
  districtName: (0, import_pg_core.text)("district_name").notNull(),
  isCustom: (0, import_pg_core.integer)("is_custom").notNull().default(0),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var headteachers2 = (0, import_pg_core.pgTable)(
  "headteachers",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_pg_core.text)("full_name").notNull(),
    email: (0, import_pg_core.text)("email"),
    phoneNumber: (0, import_pg_core.text)("phone_number").notNull(),
    gender: (0, import_pg_core.text)("gender").notNull().default("Male"),
    passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
    requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
    mustChangePassword: (0, import_pg_core.integer)("must_change_password").notNull().default(0),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_pg_core.index)("headteachers_school_idx").on(table.schoolId)]
);
var schoolIt2 = (0, import_pg_core.pgTable)(
  "school_it",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_pg_core.text)("full_name").notNull(),
    email: (0, import_pg_core.text)("email"),
    phoneNumber: (0, import_pg_core.text)("phone_number").notNull(),
    gender: (0, import_pg_core.text)("gender").notNull().default("Male"),
    roleType: (0, import_pg_core.text)("role_type").notNull().default("primary"),
    isActive: (0, import_pg_core.integer)("is_active").notNull().default(1),
    passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
    forcePasswordChange: (0, import_pg_core.integer)("force_password_change").notNull().default(0),
    requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_pg_core.index)("school_it_school_idx").on(table.schoolId)]
);
var teachers2 = (0, import_pg_core.pgTable)(
  "teachers",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_pg_core.text)("full_name").notNull(),
    email: (0, import_pg_core.text)("email"),
    phoneNumber: (0, import_pg_core.text)("phone_number").notNull(),
    gender: (0, import_pg_core.text)("gender").notNull().default("Male"),
    level: (0, import_pg_core.text)("level").notNull().default("secondary"),
    passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
    requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_pg_core.index)("teachers_school_idx").on(table.schoolId)]
);
var students2 = (0, import_pg_core.pgTable)(
  "students",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    studentIdNumber: (0, import_pg_core.text)("student_id_number").notNull(),
    fullName: (0, import_pg_core.text)("full_name").notNull(),
    gender: (0, import_pg_core.text)("gender").notNull(),
    dob: (0, import_pg_core.text)("dob"),
    status: (0, import_pg_core.text)("status").notNull().default("active"),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_pg_core.index)("students_school_id_num_idx").on(table.schoolId, table.studentIdNumber)]
);
var parents2 = (0, import_pg_core.pgTable)(
  "parents",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    fullName: (0, import_pg_core.text)("full_name").notNull(),
    email: (0, import_pg_core.text)("email"),
    phoneNumber: (0, import_pg_core.text)("phone_number").notNull(),
    relationship: (0, import_pg_core.text)("relationship").notNull().default("Parent/Guardian"),
    passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
    requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [(0, import_pg_core.index)("parents_school_idx").on(table.schoolId)]
);
var parentStudents2 = (0, import_pg_core.pgTable)("parent_students", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
  parentId: (0, import_pg_core.integer)("parent_id").references(() => parents2.id, { onDelete: "cascade" }).notNull(),
  studentId: (0, import_pg_core.integer)("student_id").references(() => students2.id, { onDelete: "cascade" }).notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var studentEnrollments2 = (0, import_pg_core.pgTable)(
  "student_enrollments",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    studentId: (0, import_pg_core.integer)("student_id").references(() => students2.id, { onDelete: "cascade" }).notNull(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    academicYear: (0, import_pg_core.text)("academic_year").notNull(),
    gradeLevel: (0, import_pg_core.text)("grade_level").notNull(),
    className: (0, import_pg_core.text)("class_name").notNull(),
    curriculumType: (0, import_pg_core.text)("curriculum_type"),
    cbcPathway: (0, import_pg_core.text)("cbc_pathway"),
    promotionStatus: (0, import_pg_core.text)("promotion_status").notNull().default("Pending"),
    verificationStatus: (0, import_pg_core.text)("verification_status").notNull().default("Verified"),
    enrolledAt: (0, import_pg_core.timestamp)("enrolled_at").defaultNow()
  },
  (table) => [
    (0, import_pg_core.index)("enrollments_school_year_grade_class_idx").on(
      table.schoolId,
      table.academicYear,
      table.gradeLevel,
      table.className
    ),
    (0, import_pg_core.index)("enrollments_school_student_idx").on(table.schoolId, table.studentId)
  ]
);
var gradeLevels2 = (0, import_pg_core.pgTable)("grade_levels", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
  gradeName: (0, import_pg_core.text)("grade_name").notNull(),
  curriculumType: (0, import_pg_core.text)("curriculum_type").notNull().default("CBC"),
  educationStage: (0, import_pg_core.text)("education_stage"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var classNames2 = (0, import_pg_core.pgTable)("class_names", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
  className: (0, import_pg_core.text)("class_name").notNull(),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var classCurriculumConfigs2 = (0, import_pg_core.pgTable)(
  "class_curriculum_configs",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    gradeLevel: (0, import_pg_core.text)("grade_level").notNull(),
    className: (0, import_pg_core.text)("class_name").notNull(),
    curriculumType: (0, import_pg_core.text)("curriculum_type").notNull().default("CBC"),
    educationStage: (0, import_pg_core.text)("education_stage"),
    cbcPathway: (0, import_pg_core.text)("cbc_pathway"),
    selectedSubjectsJson: (0, import_pg_core.text)("selected_subjects_json"),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
    updatedAt: (0, import_pg_core.timestamp)("updated_at").defaultNow()
  },
  (table) => [(0, import_pg_core.index)("class_curriculum_school_idx").on(table.schoolId)]
);
var subjects2 = (0, import_pg_core.pgTable)("subjects", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
  subjectName: (0, import_pg_core.text)("subject_name").notNull(),
  shortName: (0, import_pg_core.text)("short_name").notNull(),
  curriculumType: (0, import_pg_core.text)("curriculum_type").notNull().default("BOTH"),
  category: (0, import_pg_core.text)("category"),
  levelBand: (0, import_pg_core.text)("level_band"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var teacherAssignments2 = (0, import_pg_core.pgTable)(
  "teacher_assignments",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    teacherId: (0, import_pg_core.integer)("teacher_id").references(() => teachers2.id, { onDelete: "cascade" }).notNull(),
    subjectId: (0, import_pg_core.integer)("subject_id").references(() => subjects2.id, { onDelete: "cascade" }).notNull(),
    gradeLevel: (0, import_pg_core.text)("grade_level").notNull(),
    className: (0, import_pg_core.text)("class_name").notNull(),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_pg_core.index)("assignments_lookup_idx").on(
      table.schoolId,
      table.teacherId,
      table.gradeLevel,
      table.className,
      table.subjectId
    )
  ]
);
var marks2 = (0, import_pg_core.pgTable)(
  "marks",
  {
    id: (0, import_pg_core.serial)("id").primaryKey(),
    schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
    enrollmentId: (0, import_pg_core.integer)("enrollment_id").references(() => studentEnrollments2.id, { onDelete: "cascade" }).notNull(),
    studentId: (0, import_pg_core.integer)("student_id").references(() => students2.id, { onDelete: "cascade" }).notNull(),
    studentIdNumber: (0, import_pg_core.text)("student_id_number"),
    teacherId: (0, import_pg_core.integer)("teacher_id").references(() => teachers2.id, {
      onDelete: "set null"
    }),
    subjectId: (0, import_pg_core.integer)("subject_id").references(() => subjects2.id, { onDelete: "cascade" }).notNull(),
    className: (0, import_pg_core.text)("class_name").notNull(),
    academicYear: (0, import_pg_core.text)("academic_year").notNull(),
    term: (0, import_pg_core.text)("term").notNull(),
    assessmentType: (0, import_pg_core.text)("assessment_type").notNull(),
    score: (0, import_pg_core.doublePrecision)("score").notNull().default(0),
    absent: (0, import_pg_core.integer)("absent").notNull().default(0),
    enteredBy: (0, import_pg_core.integer)("entered_by"),
    createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
  },
  (table) => [
    (0, import_pg_core.uniqueIndex)("marks_unique_assessment_idx").on(
      table.enrollmentId,
      table.subjectId,
      table.term,
      table.academicYear,
      table.assessmentType,
      table.schoolId
    ),
    (0, import_pg_core.index)("marks_school_period_subject_idx").on(
      table.schoolId,
      table.academicYear,
      table.term,
      table.assessmentType,
      table.subjectId
    ),
    (0, import_pg_core.index)("marks_school_student_idx").on(table.schoolId, table.studentId)
  ]
);
var schoolPayments2 = (0, import_pg_core.pgTable)("school_payments", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
  pricingPlanId: (0, import_pg_core.integer)("pricing_plan_id").references(() => pricingPlans2.id),
  billingPeriod: (0, import_pg_core.text)("billing_period").notNull(),
  academicYear: (0, import_pg_core.text)("academic_year").notNull(),
  termName: (0, import_pg_core.text)("term_name"),
  amountDue: (0, import_pg_core.doublePrecision)("amount_due").notNull().default(0),
  amountPaid: (0, import_pg_core.doublePrecision)("amount_paid").notNull().default(0),
  paymentStatus: (0, import_pg_core.text)("payment_status").notNull().default("pending"),
  paymentDate: (0, import_pg_core.text)("payment_date"),
  paymentMethod: (0, import_pg_core.text)("payment_method"),
  paymentReference: (0, import_pg_core.text)("payment_reference"),
  notes: (0, import_pg_core.text)("notes"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at").defaultNow()
});
var schoolPaymentSubmissions2 = (0, import_pg_core.pgTable)("school_payment_submissions", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
  schoolPaymentId: (0, import_pg_core.integer)("school_payment_id").references(
    () => schoolPayments2.id,
    { onDelete: "set null" }
  ),
  amount: (0, import_pg_core.doublePrecision)("amount").notNull(),
  transactionReference: (0, import_pg_core.text)("transaction_reference").notNull(),
  paymentMessage: (0, import_pg_core.text)("payment_message"),
  paymentDate: (0, import_pg_core.text)("payment_date"),
  submittedBy: (0, import_pg_core.integer)("submitted_by"),
  submittedRole: (0, import_pg_core.text)("submitted_role").notNull(),
  submittedAt: (0, import_pg_core.timestamp)("submitted_at").defaultNow(),
  verificationStatus: (0, import_pg_core.text)("verification_status").notNull().default("pending"),
  verificationNotes: (0, import_pg_core.text)("verification_notes")
});
var adminAuditLogs2 = (0, import_pg_core.pgTable)("admin_audit_logs", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  adminId: (0, import_pg_core.integer)("admin_id"),
  adminName: (0, import_pg_core.text)("admin_name").notNull(),
  actorRole: (0, import_pg_core.text)("actor_role").notNull().default("admin"),
  scopeDistrict: (0, import_pg_core.text)("scope_district"),
  action: (0, import_pg_core.text)("action").notNull(),
  targetType: (0, import_pg_core.text)("target_type").notNull(),
  targetId: (0, import_pg_core.integer)("target_id"),
  targetName: (0, import_pg_core.text)("target_name"),
  details: (0, import_pg_core.text)("details"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var districtAdmins2 = (0, import_pg_core.pgTable)("district_admins", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  fullName: (0, import_pg_core.text)("full_name").notNull(),
  email: (0, import_pg_core.text)("email").notNull().unique(),
  phoneNumber: (0, import_pg_core.text)("phone_number"),
  district: (0, import_pg_core.text)("district").notNull(),
  province: (0, import_pg_core.text)("province"),
  officeTitle: (0, import_pg_core.text)("office_title").notNull().default("District System Administrator"),
  passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
  requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
  isActive: (0, import_pg_core.integer)("is_active").notNull().default(1),
  isDemo: (0, import_pg_core.integer)("is_demo").notNull().default(0),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var debsOfficers2 = (0, import_pg_core.pgTable)("debs_officers", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  fullName: (0, import_pg_core.text)("full_name").notNull(),
  email: (0, import_pg_core.text)("email").notNull().unique(),
  phoneNumber: (0, import_pg_core.text)("phone_number"),
  district: (0, import_pg_core.text)("district").notNull(),
  province: (0, import_pg_core.text)("province"),
  officeTitle: (0, import_pg_core.text)("office_title").notNull().default("District Education Board Secretary"),
  passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
  requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
  isActive: (0, import_pg_core.integer)("is_active").notNull().default(1),
  isDemo: (0, import_pg_core.integer)("is_demo").notNull().default(0),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var demoVersionRequests2 = (0, import_pg_core.pgTable)("demo_version_requests", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  requesterName: (0, import_pg_core.text)("requester_name").notNull(),
  organizationName: (0, import_pg_core.text)("organization_name").notNull(),
  organizationType: (0, import_pg_core.text)("organization_type").notNull().default("school_secondary"),
  district: (0, import_pg_core.text)("district"),
  email: (0, import_pg_core.text)("email"),
  phoneNumber: (0, import_pg_core.text)("phone_number").notNull(),
  demoRoleUsed: (0, import_pg_core.text)("demo_role_used"),
  message: (0, import_pg_core.text)("message"),
  status: (0, import_pg_core.text)("status").notNull().default("new"),
  adminNotes: (0, import_pg_core.text)("admin_notes"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
  updatedAt: (0, import_pg_core.timestamp)("updated_at").defaultNow()
});
var debsFollowups2 = (0, import_pg_core.pgTable)("debs_followups", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  debsOfficerId: (0, import_pg_core.integer)("debs_officer_id").references(() => debsOfficers2.id, {
    onDelete: "set null"
  }),
  schoolId: (0, import_pg_core.integer)("school_id").references(() => schools2.id, { onDelete: "cascade" }).notNull(),
  district: (0, import_pg_core.text)("district").notNull(),
  academicYear: (0, import_pg_core.text)("academic_year").notNull(),
  term: (0, import_pg_core.text)("term").notNull(),
  category: (0, import_pg_core.text)("category").notNull(),
  subjectOrGrade: (0, import_pg_core.text)("subject_or_grade"),
  priority: (0, import_pg_core.text)("priority").notNull().default("high"),
  status: (0, import_pg_core.text)("status").notNull().default("open"),
  notes: (0, import_pg_core.text)("notes").notNull(),
  schoolResponse: (0, import_pg_core.text)("school_response"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
  resolvedAt: (0, import_pg_core.timestamp)("resolved_at")
});
var peoOfficers2 = (0, import_pg_core.pgTable)("peo_officers", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  fullName: (0, import_pg_core.text)("full_name").notNull(),
  email: (0, import_pg_core.text)("email").notNull().unique(),
  phoneNumber: (0, import_pg_core.text)("phone_number"),
  province: (0, import_pg_core.text)("province").notNull(),
  officeTitle: (0, import_pg_core.text)("office_title").notNull().default("Provincial Education Officer (PEO)"),
  passwordHash: (0, import_pg_core.text)("password_hash").notNull(),
  requiresReset: (0, import_pg_core.integer)("requires_reset").notNull().default(0),
  isActive: (0, import_pg_core.integer)("is_active").notNull().default(1),
  isDemo: (0, import_pg_core.integer)("is_demo").notNull().default(0),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow()
});
var peoDirectives2 = (0, import_pg_core.pgTable)("peo_directives", {
  id: (0, import_pg_core.serial)("id").primaryKey(),
  peoOfficerId: (0, import_pg_core.integer)("peo_officer_id").references(() => peoOfficers2.id, {
    onDelete: "set null"
  }),
  province: (0, import_pg_core.text)("province").notNull(),
  targetDistrict: (0, import_pg_core.text)("target_district"),
  targetSchoolId: (0, import_pg_core.integer)("target_school_id").references(() => schools2.id, {
    onDelete: "cascade"
  }),
  academicYear: (0, import_pg_core.text)("academic_year").notNull(),
  term: (0, import_pg_core.text)("term").notNull(),
  category: (0, import_pg_core.text)("category").notNull(),
  title: (0, import_pg_core.text)("title").notNull(),
  priority: (0, import_pg_core.text)("priority").notNull().default("high"),
  status: (0, import_pg_core.text)("status").notNull().default("issued"),
  directiveText: (0, import_pg_core.text)("directive_text").notNull(),
  responseText: (0, import_pg_core.text)("response_text"),
  dueDate: (0, import_pg_core.text)("due_date"),
  createdAt: (0, import_pg_core.timestamp)("created_at").defaultNow(),
  resolvedAt: (0, import_pg_core.timestamp)("resolved_at")
});
var debsFollowupsRelations2 = (0, import_drizzle_orm2.relations)(debsFollowups2, ({ one }) => ({
  officer: one(debsOfficers2, {
    fields: [debsFollowups2.debsOfficerId],
    references: [debsOfficers2.id]
  }),
  school: one(schools2, {
    fields: [debsFollowups2.schoolId],
    references: [schools2.id]
  })
}));
var peoDirectivesRelations2 = (0, import_drizzle_orm2.relations)(peoDirectives2, ({ one }) => ({
  officer: one(peoOfficers2, {
    fields: [peoDirectives2.peoOfficerId],
    references: [peoOfficers2.id]
  }),
  school: one(schools2, {
    fields: [peoDirectives2.targetSchoolId],
    references: [schools2.id]
  })
}));
var pricingPlansRelations2 = (0, import_drizzle_orm2.relations)(pricingPlans2, ({ many }) => ({
  schools: many(schools2)
}));
var schoolsRelations2 = (0, import_drizzle_orm2.relations)(schools2, ({ one, many }) => ({
  pricingPlan: one(pricingPlans2, {
    fields: [schools2.pricingPlanId],
    references: [pricingPlans2.id]
  }),
  headteachers: many(headteachers2),
  schoolItOfficers: many(schoolIt2),
  teachers: many(teachers2),
  students: many(students2),
  gradeLevels: many(gradeLevels2),
  classNames: many(classNames2),
  subjects: many(subjects2),
  payments: many(schoolPayments2),
  paymentSubmissions: many(schoolPaymentSubmissions2)
}));
var studentsRelations2 = (0, import_drizzle_orm2.relations)(students2, ({ one, many }) => ({
  school: one(schools2, {
    fields: [students2.schoolId],
    references: [schools2.id]
  }),
  enrollments: many(studentEnrollments2),
  marks: many(marks2)
}));
var studentEnrollmentsRelations2 = (0, import_drizzle_orm2.relations)(
  studentEnrollments2,
  ({ one, many }) => ({
    student: one(students2, {
      fields: [studentEnrollments2.studentId],
      references: [students2.id]
    }),
    school: one(schools2, {
      fields: [studentEnrollments2.schoolId],
      references: [schools2.id]
    }),
    marks: many(marks2)
  })
);
var teachersRelations2 = (0, import_drizzle_orm2.relations)(teachers2, ({ one, many }) => ({
  school: one(schools2, {
    fields: [teachers2.schoolId],
    references: [schools2.id]
  }),
  assignments: many(teacherAssignments2)
}));
var teacherAssignmentsRelations2 = (0, import_drizzle_orm2.relations)(
  teacherAssignments2,
  ({ one }) => ({
    school: one(schools2, {
      fields: [teacherAssignments2.schoolId],
      references: [schools2.id]
    }),
    teacher: one(teachers2, {
      fields: [teacherAssignments2.teacherId],
      references: [teachers2.id]
    }),
    subject: one(subjects2, {
      fields: [teacherAssignments2.subjectId],
      references: [subjects2.id]
    })
  })
);
var marksRelations2 = (0, import_drizzle_orm2.relations)(marks2, ({ one }) => ({
  school: one(schools2, {
    fields: [marks2.schoolId],
    references: [schools2.id]
  }),
  enrollment: one(studentEnrollments2, {
    fields: [marks2.enrollmentId],
    references: [studentEnrollments2.id]
  }),
  student: one(students2, {
    fields: [marks2.studentId],
    references: [students2.id]
  }),
  subject: one(subjects2, {
    fields: [marks2.subjectId],
    references: [subjects2.id]
  })
}));

// src/db/index.ts
var DB_DIALECT = getSqlDialect();
var isServerless = Boolean(process.env.VERCEL);
function createPgPool() {
  if (!global._postgresPool) {
    const connectionString = resolveDatabaseUrl();
    const useSsl = process.env.SQL_SSL === "true" || Boolean(connectionString) && process.env.SQL_SSL !== "false" && !connectionString.includes("localhost") && !connectionString.includes("127.0.0.1");
    global._postgresPool = new import_pg.Pool({
      ...connectionString ? {
        connectionString,
        ssl: useSsl ? { rejectUnauthorized: false } : false
      } : {
        host: process.env.SQL_HOST || process.env.PGHOST,
        port: process.env.SQL_PORT || process.env.PGPORT ? Number(process.env.SQL_PORT || process.env.PGPORT) : void 0,
        user: process.env.SQL_USER || process.env.PGUSER,
        password: process.env.SQL_PASSWORD || process.env.PGPASSWORD,
        database: process.env.SQL_DB_NAME || process.env.PGDATABASE,
        ssl: process.env.SQL_SSL === "true" || process.env.PGSSLMODE === "require" ? { rejectUnauthorized: false } : void 0
      },
      max: Number(process.env.SQL_POOL_MAX || (isServerless ? 5 : 10)),
      idleTimeoutMillis: isServerless ? 5e3 : 1e4,
      connectionTimeoutMillis: 15e3,
      allowExitOnIdle: true,
      keepAlive: true
    });
    global._postgresPool.on("error", (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      const lower = msg.toLowerCase();
      if (lower.includes("connection terminated unexpectedly") || lower.includes("econnreset") || lower.includes("terminating connection") || lower.includes("connection closed")) {
        return;
      }
      console.warn("Idle PostgreSQL pool client recycled:", msg);
    });
  }
  return global._postgresPool;
}
function createMysqlPool() {
  if (!global._mysqlPool) {
    const rawUrl = resolveDatabaseUrl();
    const connectionString = rawUrl ? rawUrl.replace(/^mysql2:\/\//i, "mysql://") : void 0;
    const useSsl = process.env.SQL_SSL === "true" || process.env.MYSQL_SSL === "true" || Boolean(connectionString) && process.env.SQL_SSL !== "false" && process.env.MYSQL_SSL !== "false" && !connectionString.includes("localhost") && !connectionString.includes("127.0.0.1");
    const poolLimit = Number(process.env.SQL_POOL_MAX || (isServerless ? 5 : 10));
    global._mysqlPool = import_promise.default.createPool(
      connectionString ? {
        uri: connectionString,
        connectionLimit: poolLimit,
        waitForConnections: true,
        enableKeepAlive: true,
        keepAliveInitialDelay: 1e4,
        connectTimeout: 15e3,
        ...useSsl ? { ssl: { rejectUnauthorized: false } } : {}
      } : {
        host: process.env.SQL_HOST || process.env.MYSQL_HOST || "127.0.0.1",
        port: Number(process.env.SQL_PORT || process.env.MYSQL_PORT || 3306),
        user: process.env.SQL_USER || process.env.MYSQL_USER,
        password: process.env.SQL_PASSWORD || process.env.MYSQL_PASSWORD,
        database: process.env.SQL_DB_NAME || process.env.MYSQL_DATABASE,
        connectionLimit: poolLimit,
        waitForConnections: true,
        enableKeepAlive: true,
        keepAliveInitialDelay: 1e4,
        connectTimeout: 15e3,
        ...useSsl ? { ssl: { rejectUnauthorized: false } } : {}
      }
    );
    global._mysqlPool.on?.("error", (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn("Idle MySQL pool client recycled:", msg);
    });
  }
  return global._mysqlPool;
}
var pgPool = isMysqlDialect() ? null : createPgPool();
var mysqlPool = isMysqlDialect() ? createMysqlPool() : null;
var db = isMysqlDialect() ? (0, import_mysql2.drizzle)(mysqlPool, { schema: schema_mysql_exports, mode: "default" }) : (0, import_node_postgres.drizzle)(pgPool, { schema: schema_pg_exports });
async function executeRawSql(sqlText) {
  if (isMysqlDialect()) {
    const [rows] = await mysqlPool.query(sqlText);
    return {
      rows: Array.isArray(rows) ? rows : []
    };
  }
  const result = await pgPool.query(sqlText);
  return {
    rows: result.rows || []
  };
}
var NON_RETRYABLE_DB_CODES = /* @__PURE__ */ new Set([
  // PostgreSQL
  "28P01",
  // invalid_password
  "28000",
  // invalid_authorization_specification
  "42P01",
  // undefined_table
  "42703",
  // undefined_column
  "42601",
  // syntax_error
  "42501",
  // insufficient_privilege
  // MySQL
  "ER_ACCESS_DENIED_ERROR",
  "ER_DBACCESS_DENIED_ERROR",
  "ER_BAD_DB_ERROR",
  "ER_NO_SUCH_TABLE",
  "ER_BAD_FIELD_ERROR",
  "ER_PARSE_ERROR"
]);
var RETRYABLE_DB_CODES = /* @__PURE__ */ new Set([
  // PostgreSQL
  "40001",
  // serialization_failure
  "40P01",
  // deadlock_detected
  "57P01",
  // admin_shutdown
  "57P02",
  // crash_shutdown
  "57P03",
  // cannot_connect_now
  "53300",
  // too_many_connections
  "53400",
  // configuration_limit_exceeded
  "08000",
  // connection_exception
  "08001",
  // sqlclient_unable_to_establish_sqlconnection
  "08003",
  // connection_does_not_exist
  "08006",
  // connection_failure
  // MySQL
  "ER_LOCK_DEADLOCK",
  "ER_LOCK_WAIT_TIMEOUT",
  "ER_CON_COUNT_ERROR",
  "PROTOCOL_CONNECTION_LOST",
  "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
  "ECONNRESET",
  "ETIMEDOUT"
]);
function isRetryableDbError(err) {
  if (!err || typeof err !== "object") return false;
  const code = String(err.code || "");
  if (NON_RETRYABLE_DB_CODES.has(code)) return false;
  if (RETRYABLE_DB_CODES.has(code)) return true;
  const msg = String(err.message || "").toLowerCase();
  return msg.includes("deadlock") || msg.includes("lock wait timeout") || msg.includes("connection terminated") || msg.includes("connection closed") || msg.includes("connection lost") || msg.includes("timeout exceeded") || msg.includes("econnreset") || msg.includes("etimedout") || msg.includes("socket hang up");
}
async function withDbRetry(fn, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt >= maxAttempts || !isRetryableDbError(err)) {
        throw err;
      }
      const jitter = Math.floor(Math.random() * 150);
      await new Promise((resolve) => setTimeout(resolve, attempt * 500 + jitter));
    }
  }
  throw lastError;
}

// src/db/seed.ts
var import_bcryptjs2 = __toESM(require("bcryptjs"), 1);
var import_drizzle_orm5 = require("drizzle-orm");

// src/db/compat.ts
var import_drizzle_orm3 = require("drizzle-orm");
function ciLike(column, pattern) {
  if (isMysqlDialect()) {
    return import_drizzle_orm3.sql`LOWER(${column}) LIKE LOWER(${pattern})`;
  }
  return (0, import_drizzle_orm3.ilike)(column, pattern);
}
async function insertReturning(runner, table, values) {
  if (Array.isArray(values) && values.length === 0) {
    return [];
  }
  if (!isMysqlDialect()) {
    return await runner.insert(table).values(values).returning();
  }
  const rowsToInsert = Array.isArray(values) ? values : [values];
  const insertedIds = [];
  for (const row of rowsToInsert) {
    const [result] = await runner.insert(table).values(row);
    const id = Number(result.insertId ?? 0);
    if (id > 0) insertedIds.push(id);
  }
  if (insertedIds.length === 0) return [];
  const idCol = table.id;
  return await runner.select().from(table).where((0, import_drizzle_orm3.inArray)(idCol, insertedIds)).orderBy((0, import_drizzle_orm3.asc)(idCol));
}
async function insertIgnore(runner, table, values) {
  if (Array.isArray(values) && values.length === 0) {
    return;
  }
  if (!isMysqlDialect()) {
    await runner.insert(table).values(values).onConflictDoNothing();
    return;
  }
  await runner.insert(table).values(values).ignore();
}
async function updateReturning(runner, table, setValues, whereClause) {
  if (!isMysqlDialect()) {
    const query = runner.update(table).set(setValues);
    const targeted = whereClause ? query.where(whereClause) : query;
    return await targeted.returning();
  }
  const idCol = table.id;
  const selectQuery = runner.select({ id: idCol }).from(table);
  const matched = whereClause ? await selectQuery.where(whereClause) : await selectQuery;
  if (matched.length === 0) return [];
  const ids = matched.map((m) => Number(m.id));
  await runner.update(table).set(setValues).where((0, import_drizzle_orm3.inArray)(idCol, ids));
  return await runner.select().from(table).where((0, import_drizzle_orm3.inArray)(idCol, ids)).orderBy((0, import_drizzle_orm3.asc)(idCol));
}
async function deleteReturning(runner, table, whereClause) {
  if (!isMysqlDialect()) {
    const query = runner.delete(table);
    const targeted = whereClause ? query.where(whereClause) : query;
    return await targeted.returning();
  }
  const selectQuery = runner.select().from(table);
  const existing = whereClause ? await selectQuery.where(whereClause) : await selectQuery;
  if (existing.length === 0) return [];
  const idCol = table.id;
  const ids = existing.map((r) => Number(r.id));
  await runner.delete(table).where((0, import_drizzle_orm3.inArray)(idCol, ids));
  return existing;
}
async function upsertUserByUid(runner, table, uid, email, displayName) {
  if (!isMysqlDialect()) {
    const uidCol2 = table.uid;
    const result = await runner.insert(table).values({ uid, email, displayName }).onConflictDoUpdate({
      target: uidCol2,
      set: {
        email,
        ...displayName ? { displayName } : {}
      }
    }).returning();
    return result[0];
  }
  const uidCol = table.uid;
  await runner.insert(table).values({ uid, email, displayName }).onDuplicateKeyUpdate({
    set: {
      email,
      ...displayName ? { displayName } : {}
    }
  });
  const [row] = await runner.select().from(table).where((0, import_drizzle_orm3.eq)(uidCol, uid)).limit(1);
  return row;
}
async function upsertMarksChunk(runner, table, chunk) {
  if (chunk.length === 0) return;
  if (!isMysqlDialect()) {
    const t = table;
    await runner.insert(table).values(chunk).onConflictDoUpdate({
      target: [
        t.enrollmentId,
        t.subjectId,
        t.term,
        t.academicYear,
        t.assessmentType,
        t.schoolId
      ],
      set: {
        score: import_drizzle_orm3.sql`excluded.score`,
        absent: import_drizzle_orm3.sql`excluded.absent`,
        teacherId: import_drizzle_orm3.sql`excluded.teacher_id`,
        enteredBy: import_drizzle_orm3.sql`excluded.entered_by`,
        className: import_drizzle_orm3.sql`excluded.class_name`
      }
    });
    return;
  }
  await runner.insert(table).values(chunk).onDuplicateKeyUpdate({
    set: {
      score: import_drizzle_orm3.sql`VALUES(score)`,
      absent: import_drizzle_orm3.sql`VALUES(absent)`,
      teacherId: import_drizzle_orm3.sql`VALUES(teacher_id)`,
      enteredBy: import_drizzle_orm3.sql`VALUES(entered_by)`,
      className: import_drizzle_orm3.sql`VALUES(class_name)`
    }
  });
}

// src/db/ensureSchema.ts
var schemaPromise = null;
var PG_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "users" (
    "id" SERIAL PRIMARY KEY,
    "uid" TEXT NOT NULL UNIQUE,
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "linked_role" TEXT,
    "linked_school_id" INTEGER,
    "linked_entity_id" INTEGER,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "pricing_plans" (
    "id" SERIAL PRIMARY KEY,
    "plan_name" TEXT NOT NULL,
    "plan_code" TEXT NOT NULL UNIQUE,
    "price" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "billing_period" TEXT NOT NULL DEFAULT 'term',
    "extra_months" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "admins" (
    "id" SERIAL PRIMARY KEY,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "phone_number" TEXT,
    "password_hash" TEXT NOT NULL,
    "role_label" TEXT NOT NULL DEFAULT 'Super Admin',
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "is_default_seeded" INTEGER NOT NULL DEFAULT 0,
    "setup_completed" INTEGER NOT NULL DEFAULT 0,
    "secret_code_hash" TEXT,
    "secret_code_updated_at" TIMESTAMP,
    "secret_verify_attempts" INTEGER NOT NULL DEFAULT 0,
    "secret_locked_until" TIMESTAMP,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "trusted_devices" (
    "id" SERIAL PRIMARY KEY,
    "device_token_hash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "school_id" INTEGER,
    "entity_id" INTEGER NOT NULL,
    "display_name" TEXT NOT NULL,
    "identity_label" TEXT NOT NULL,
    "school_name" TEXT,
    "school_code" TEXT,
    "stay_signed_in" INTEGER NOT NULL DEFAULT 1,
    "last_used_at" TIMESTAMP DEFAULT NOW(),
    "expires_at" TIMESTAMP NOT NULL,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "trusted_devices_token_hash_idx" ON "trusted_devices" ("device_token_hash")`,
  `CREATE INDEX IF NOT EXISTS "trusted_devices_role_entity_idx" ON "trusted_devices" ("role", "entity_id")`,
  `CREATE TABLE IF NOT EXISTS "social_links" (
    "id" SERIAL PRIMARY KEY,
    "firebase_uid" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'google',
    "email" TEXT NOT NULL,
    "display_name" TEXT,
    "role" TEXT NOT NULL,
    "school_id" INTEGER,
    "entity_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "social_links_uid_idx" ON "social_links" ("firebase_uid")`,
  `CREATE INDEX IF NOT EXISTS "social_links_email_idx" ON "social_links" ("email")`,
  `CREATE INDEX IF NOT EXISTS "social_links_role_entity_idx" ON "social_links" ("role", "entity_id")`,
  `CREATE TABLE IF NOT EXISTS "zambia_districts" (
    "id" SERIAL PRIMARY KEY,
    "province" TEXT NOT NULL,
    "district_name" TEXT NOT NULL,
    "is_custom" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "zambia_districts_prov_dist_uq" ON "zambia_districts" (LOWER("province"), LOWER("district_name"))`,
  `CREATE TABLE IF NOT EXISTS "schools" (
    "id" SERIAL PRIMARY KEY,
    "pricing_plan_id" INTEGER REFERENCES "pricing_plans"("id"),
    "school_name" TEXT NOT NULL,
    "school_code" TEXT,
    "school_level" TEXT NOT NULL DEFAULT 'secondary',
    "curriculum_mode" TEXT NOT NULL DEFAULT 'DUAL',
    "district" TEXT,
    "province" TEXT,
    "class_naming_system" TEXT,
    "class_naming_type" TEXT,
    "class_naming_custom" TEXT,
    "grade_setup_done" INTEGER NOT NULL DEFAULT 0,
    "is_deleted" INTEGER NOT NULL DEFAULT 0,
    "is_suspended" INTEGER NOT NULL DEFAULT 0,
    "suspension_reason" TEXT,
    "suspended_at" TIMESTAMP,
    "compliance_status" TEXT NOT NULL DEFAULT 'compliant',
    "compliance_notes" TEXT,
    "last_checked_at" TIMESTAMP,
    "is_demo" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "headteachers" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "full_name" TEXT NOT NULL,
    "email" TEXT,
    "phone_number" TEXT NOT NULL,
    "gender" TEXT NOT NULL DEFAULT 'Male',
    "password_hash" TEXT NOT NULL,
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "must_change_password" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "headteachers_school_idx" ON "headteachers" ("school_id")`,
  `CREATE TABLE IF NOT EXISTS "school_it" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "full_name" TEXT NOT NULL,
    "email" TEXT,
    "phone_number" TEXT NOT NULL,
    "gender" TEXT NOT NULL DEFAULT 'Male',
    "role_type" TEXT NOT NULL DEFAULT 'primary',
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "password_hash" TEXT NOT NULL,
    "force_password_change" INTEGER NOT NULL DEFAULT 0,
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "school_it_school_idx" ON "school_it" ("school_id")`,
  `CREATE TABLE IF NOT EXISTS "teachers" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "full_name" TEXT NOT NULL,
    "email" TEXT,
    "phone_number" TEXT NOT NULL,
    "gender" TEXT NOT NULL DEFAULT 'Male',
    "level" TEXT NOT NULL DEFAULT 'secondary',
    "password_hash" TEXT NOT NULL,
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "teachers_school_idx" ON "teachers" ("school_id")`,
  `CREATE TABLE IF NOT EXISTS "students" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "student_id_number" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "gender" TEXT NOT NULL,
    "dob" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "students_school_id_num_idx" ON "students" ("school_id", "student_id_number")`,
  `CREATE TABLE IF NOT EXISTS "parents" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "full_name" TEXT NOT NULL,
    "email" TEXT,
    "phone_number" TEXT NOT NULL,
    "relationship" TEXT NOT NULL DEFAULT 'Parent/Guardian',
    "password_hash" TEXT NOT NULL,
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "parents_school_idx" ON "parents" ("school_id")`,
  `CREATE TABLE IF NOT EXISTS "parent_students" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "parent_id" INTEGER NOT NULL REFERENCES "parents"("id") ON DELETE CASCADE,
    "student_id" INTEGER NOT NULL REFERENCES "students"("id") ON DELETE CASCADE,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "student_enrollments" (
    "id" SERIAL PRIMARY KEY,
    "student_id" INTEGER NOT NULL REFERENCES "students"("id") ON DELETE CASCADE,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "academic_year" TEXT NOT NULL,
    "grade_level" TEXT NOT NULL,
    "class_name" TEXT NOT NULL,
    "curriculum_type" TEXT,
    "cbc_pathway" TEXT,
    "promotion_status" TEXT NOT NULL DEFAULT 'Pending',
    "verification_status" TEXT NOT NULL DEFAULT 'Verified',
    "enrolled_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "enrollments_school_year_grade_class_idx" ON "student_enrollments" ("school_id", "academic_year", "grade_level", "class_name")`,
  `CREATE INDEX IF NOT EXISTS "enrollments_school_student_idx" ON "student_enrollments" ("school_id", "student_id")`,
  `CREATE TABLE IF NOT EXISTS "grade_levels" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "grade_name" TEXT NOT NULL,
    "curriculum_type" TEXT NOT NULL DEFAULT 'CBC',
    "education_stage" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "class_names" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "class_name" TEXT NOT NULL,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "class_curriculum_configs" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "grade_level" TEXT NOT NULL,
    "class_name" TEXT NOT NULL,
    "curriculum_type" TEXT NOT NULL DEFAULT 'CBC',
    "education_stage" TEXT,
    "cbc_pathway" TEXT,
    "selected_subjects_json" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW(),
    "updated_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "class_curriculum_school_idx" ON "class_curriculum_configs" ("school_id")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "class_curriculum_configs_school_grade_class_uq" ON "class_curriculum_configs" ("school_id", LOWER("grade_level"), LOWER("class_name"))`,
  `CREATE TABLE IF NOT EXISTS "subjects" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "subject_name" TEXT NOT NULL,
    "short_name" TEXT NOT NULL,
    "curriculum_type" TEXT NOT NULL DEFAULT 'BOTH',
    "category" TEXT,
    "level_band" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "teacher_assignments" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "teacher_id" INTEGER NOT NULL REFERENCES "teachers"("id") ON DELETE CASCADE,
    "subject_id" INTEGER NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
    "grade_level" TEXT NOT NULL,
    "class_name" TEXT NOT NULL,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS "assignments_lookup_idx" ON "teacher_assignments" ("school_id", "teacher_id", "grade_level", "class_name", "subject_id")`,
  `CREATE TABLE IF NOT EXISTS "marks" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "enrollment_id" INTEGER NOT NULL REFERENCES "student_enrollments"("id") ON DELETE CASCADE,
    "student_id" INTEGER NOT NULL REFERENCES "students"("id") ON DELETE CASCADE,
    "student_id_number" TEXT,
    "teacher_id" INTEGER REFERENCES "teachers"("id") ON DELETE SET NULL,
    "subject_id" INTEGER NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
    "class_name" TEXT NOT NULL,
    "academic_year" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "assessment_type" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "absent" INTEGER NOT NULL DEFAULT 0,
    "entered_by" INTEGER,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "marks_unique_assessment_idx" ON "marks" ("enrollment_id", "subject_id", "term", "academic_year", "assessment_type", "school_id")`,
  `CREATE INDEX IF NOT EXISTS "marks_school_period_subject_idx" ON "marks" ("school_id", "academic_year", "term", "assessment_type", "subject_id")`,
  `CREATE INDEX IF NOT EXISTS "marks_school_student_idx" ON "marks" ("school_id", "student_id")`,
  `CREATE TABLE IF NOT EXISTS "school_payments" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "pricing_plan_id" INTEGER REFERENCES "pricing_plans"("id"),
    "billing_period" TEXT NOT NULL,
    "academic_year" TEXT NOT NULL,
    "term_name" TEXT,
    "amount_due" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "amount_paid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "payment_status" TEXT NOT NULL DEFAULT 'pending',
    "payment_date" TEXT,
    "payment_method" TEXT,
    "payment_reference" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW(),
    "updated_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "school_payment_submissions" (
    "id" SERIAL PRIMARY KEY,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "school_payment_id" INTEGER REFERENCES "school_payments"("id") ON DELETE SET NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "transaction_reference" TEXT NOT NULL,
    "payment_message" TEXT,
    "payment_date" TEXT,
    "submitted_by" INTEGER,
    "submitted_role" TEXT NOT NULL,
    "submitted_at" TIMESTAMP DEFAULT NOW(),
    "verification_status" TEXT NOT NULL DEFAULT 'pending',
    "verification_notes" TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
    "id" SERIAL PRIMARY KEY,
    "admin_id" INTEGER,
    "admin_name" TEXT NOT NULL,
    "actor_role" TEXT NOT NULL DEFAULT 'admin',
    "scope_district" TEXT,
    "action" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" INTEGER,
    "target_name" TEXT,
    "details" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "district_admins" (
    "id" SERIAL PRIMARY KEY,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "phone_number" TEXT,
    "district" TEXT NOT NULL,
    "province" TEXT,
    "office_title" TEXT NOT NULL DEFAULT 'District System Administrator',
    "password_hash" TEXT NOT NULL,
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "is_demo" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "debs_officers" (
    "id" SERIAL PRIMARY KEY,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "phone_number" TEXT,
    "district" TEXT NOT NULL,
    "province" TEXT,
    "office_title" TEXT NOT NULL DEFAULT 'District Education Board Secretary',
    "password_hash" TEXT NOT NULL,
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "is_demo" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "demo_version_requests" (
    "id" SERIAL PRIMARY KEY,
    "requester_name" TEXT NOT NULL,
    "organization_name" TEXT NOT NULL,
    "organization_type" TEXT NOT NULL DEFAULT 'school_secondary',
    "district" TEXT,
    "email" TEXT,
    "phone_number" TEXT NOT NULL,
    "demo_role_used" TEXT,
    "message" TEXT,
    "status" TEXT NOT NULL DEFAULT 'new',
    "admin_notes" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW(),
    "updated_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "debs_followups" (
    "id" SERIAL PRIMARY KEY,
    "debs_officer_id" INTEGER REFERENCES "debs_officers"("id") ON DELETE SET NULL,
    "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
    "district" TEXT NOT NULL,
    "academic_year" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subject_or_grade" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'high',
    "status" TEXT NOT NULL DEFAULT 'open',
    "notes" TEXT NOT NULL,
    "school_response" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW(),
    "resolved_at" TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS "peo_officers" (
    "id" SERIAL PRIMARY KEY,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL UNIQUE,
    "phone_number" TEXT,
    "province" TEXT NOT NULL,
    "office_title" TEXT NOT NULL DEFAULT 'Provincial Education Officer (PEO)',
    "password_hash" TEXT NOT NULL,
    "requires_reset" INTEGER NOT NULL DEFAULT 0,
    "is_active" INTEGER NOT NULL DEFAULT 1,
    "is_demo" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS "peo_directives" (
    "id" SERIAL PRIMARY KEY,
    "peo_officer_id" INTEGER REFERENCES "peo_officers"("id") ON DELETE SET NULL,
    "province" TEXT NOT NULL,
    "target_district" TEXT,
    "target_school_id" INTEGER REFERENCES "schools"("id") ON DELETE CASCADE,
    "academic_year" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'high',
    "status" TEXT NOT NULL DEFAULT 'issued',
    "directive_text" TEXT NOT NULL,
    "response_text" TEXT,
    "due_date" TEXT,
    "created_at" TIMESTAMP DEFAULT NOW(),
    "resolved_at" TIMESTAMP
  )`
];
var PG_UPGRADE_STATEMENTS = [
  `ALTER TABLE "schools" DROP CONSTRAINT IF EXISTS "schools_school_name_key"`,
  `ALTER TABLE "schools" DROP CONSTRAINT IF EXISTS "schools_school_name_unique"`,
  `ALTER TABLE "schools" ADD COLUMN IF NOT EXISTS "curriculum_mode" TEXT NOT NULL DEFAULT 'DUAL'`,
  `ALTER TABLE "student_enrollments" ADD COLUMN IF NOT EXISTS "curriculum_type" TEXT`,
  `ALTER TABLE "student_enrollments" ADD COLUMN IF NOT EXISTS "cbc_pathway" TEXT`,
  `ALTER TABLE "grade_levels" ADD COLUMN IF NOT EXISTS "curriculum_type" TEXT NOT NULL DEFAULT 'CBC'`,
  `ALTER TABLE "grade_levels" ADD COLUMN IF NOT EXISTS "education_stage" TEXT`,
  `ALTER TABLE "subjects" ADD COLUMN IF NOT EXISTS "curriculum_type" TEXT NOT NULL DEFAULT 'BOTH'`,
  `ALTER TABLE "subjects" ADD COLUMN IF NOT EXISTS "category" TEXT`,
  `ALTER TABLE "subjects" ADD COLUMN IF NOT EXISTS "level_band" TEXT`,
  `ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "is_default_seeded" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "setup_completed" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "secret_code_hash" TEXT`,
  `ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "secret_code_updated_at" TIMESTAMP`,
  `ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "secret_verify_attempts" INTEGER NOT NULL DEFAULT 0`,
  `ALTER TABLE "admins" ADD COLUMN IF NOT EXISTS "secret_locked_until" TIMESTAMP`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "schools_school_code_uq" ON "schools" (LOWER("school_code")) WHERE "school_code" IS NOT NULL AND TRIM("school_code") <> '' AND "is_deleted" = 0`
];
var MYSQL_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS \`users\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`uid\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL,
    \`display_name\` VARCHAR(191) NULL,
    \`linked_role\` VARCHAR(64) NULL,
    \`linked_school_id\` INT NULL,
    \`linked_entity_id\` INT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`users_uid_uq\` (\`uid\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`pricing_plans\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`plan_name\` VARCHAR(191) NOT NULL,
    \`plan_code\` VARCHAR(128) NOT NULL,
    \`price\` DOUBLE NOT NULL DEFAULT 0,
    \`billing_period\` VARCHAR(64) NOT NULL DEFAULT 'term',
    \`extra_months\` INT NOT NULL DEFAULT 0,
    \`description\` TEXT NULL,
    \`is_active\` INT NOT NULL DEFAULT 1,
    \`sort_order\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`pricing_plans_code_uq\` (\`plan_code\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`admins\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL,
    \`phone_number\` VARCHAR(64) NULL,
    \`password_hash\` TEXT NOT NULL,
    \`role_label\` VARCHAR(128) NOT NULL DEFAULT 'Super Admin',
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`is_default_seeded\` INT NOT NULL DEFAULT 0,
    \`setup_completed\` INT NOT NULL DEFAULT 0,
    \`secret_code_hash\` TEXT NULL,
    \`secret_code_updated_at\` TIMESTAMP NULL DEFAULT NULL,
    \`secret_verify_attempts\` INT NOT NULL DEFAULT 0,
    \`secret_locked_until\` TIMESTAMP NULL DEFAULT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`admins_email_uq\` (\`email\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`trusted_devices\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`device_token_hash\` VARCHAR(191) NOT NULL,
    \`role\` VARCHAR(64) NOT NULL,
    \`school_id\` INT NULL,
    \`entity_id\` INT NOT NULL,
    \`display_name\` VARCHAR(191) NOT NULL,
    \`identity_label\` VARCHAR(191) NOT NULL,
    \`school_name\` VARCHAR(191) NULL,
    \`school_code\` VARCHAR(64) NULL,
    \`stay_signed_in\` INT NOT NULL DEFAULT 1,
    \`last_used_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`expires_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`trusted_devices_token_hash_idx\` (\`device_token_hash\`),
    INDEX \`trusted_devices_role_entity_idx\` (\`role\`, \`entity_id\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`social_links\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`firebase_uid\` VARCHAR(191) NOT NULL,
    \`provider\` VARCHAR(64) NOT NULL DEFAULT 'google',
    \`email\` VARCHAR(191) NOT NULL,
    \`display_name\` VARCHAR(191) NULL,
    \`role\` VARCHAR(64) NOT NULL,
    \`school_id\` INT NULL,
    \`entity_id\` INT NOT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`social_links_uid_idx\` (\`firebase_uid\`),
    INDEX \`social_links_email_idx\` (\`email\`),
    INDEX \`social_links_role_entity_idx\` (\`role\`, \`entity_id\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`zambia_districts\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`province\` VARCHAR(128) NOT NULL,
    \`district_name\` VARCHAR(128) NOT NULL,
    \`is_custom\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`zambia_districts_prov_dist_uq\` (\`province\`, \`district_name\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`schools\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`pricing_plan_id\` INT NULL,
    \`school_name\` VARCHAR(191) NOT NULL,
    \`school_code\` VARCHAR(64) NULL,
    \`school_level\` VARCHAR(64) NOT NULL DEFAULT 'secondary',
    \`curriculum_mode\` VARCHAR(64) NOT NULL DEFAULT 'DUAL',
    \`district\` VARCHAR(128) NULL,
    \`province\` VARCHAR(128) NULL,
    \`class_naming_system\` VARCHAR(64) NULL,
    \`class_naming_type\` VARCHAR(64) NULL,
    \`class_naming_custom\` VARCHAR(191) NULL,
    \`grade_setup_done\` INT NOT NULL DEFAULT 0,
    \`is_deleted\` INT NOT NULL DEFAULT 0,
    \`is_suspended\` INT NOT NULL DEFAULT 0,
    \`suspension_reason\` TEXT NULL,
    \`suspended_at\` TIMESTAMP NULL DEFAULT NULL,
    \`compliance_status\` VARCHAR(64) NOT NULL DEFAULT 'compliant',
    \`compliance_notes\` TEXT NULL,
    \`last_checked_at\` TIMESTAMP NULL DEFAULT NULL,
    \`is_demo\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`schools_school_code_idx\` (\`school_code\`),
    CONSTRAINT \`schools_pricing_plan_fk\` FOREIGN KEY (\`pricing_plan_id\`) REFERENCES \`pricing_plans\`(\`id\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`headteachers\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NULL,
    \`phone_number\` VARCHAR(64) NOT NULL,
    \`gender\` VARCHAR(32) NOT NULL DEFAULT 'Male',
    \`password_hash\` TEXT NOT NULL,
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`must_change_password\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`headteachers_school_idx\` (\`school_id\`),
    CONSTRAINT \`headteachers_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`school_it\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NULL,
    \`phone_number\` VARCHAR(64) NOT NULL,
    \`gender\` VARCHAR(32) NOT NULL DEFAULT 'Male',
    \`role_type\` VARCHAR(64) NOT NULL DEFAULT 'primary',
    \`is_active\` INT NOT NULL DEFAULT 1,
    \`password_hash\` TEXT NOT NULL,
    \`force_password_change\` INT NOT NULL DEFAULT 0,
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`school_it_school_idx\` (\`school_id\`),
    CONSTRAINT \`school_it_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`teachers\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NULL,
    \`phone_number\` VARCHAR(64) NOT NULL,
    \`gender\` VARCHAR(32) NOT NULL DEFAULT 'Male',
    \`level\` VARCHAR(64) NOT NULL DEFAULT 'secondary',
    \`password_hash\` TEXT NOT NULL,
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`teachers_school_idx\` (\`school_id\`),
    CONSTRAINT \`teachers_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`students\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`student_id_number\` VARCHAR(64) NOT NULL,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`gender\` VARCHAR(32) NOT NULL,
    \`dob\` VARCHAR(64) NULL,
    \`status\` VARCHAR(64) NOT NULL DEFAULT 'active',
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`students_school_id_num_idx\` (\`school_id\`, \`student_id_number\`),
    CONSTRAINT \`students_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`parents\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NULL,
    \`phone_number\` VARCHAR(64) NOT NULL,
    \`relationship\` VARCHAR(64) NOT NULL DEFAULT 'Parent/Guardian',
    \`password_hash\` TEXT NOT NULL,
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`parents_school_idx\` (\`school_id\`),
    CONSTRAINT \`parents_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`parent_students\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`parent_id\` INT NOT NULL,
    \`student_id\` INT NOT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT \`parent_students_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`parent_students_parent_fk\` FOREIGN KEY (\`parent_id\`) REFERENCES \`parents\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`parent_students_student_fk\` FOREIGN KEY (\`student_id\`) REFERENCES \`students\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`student_enrollments\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`student_id\` INT NOT NULL,
    \`school_id\` INT NOT NULL,
    \`academic_year\` VARCHAR(32) NOT NULL,
    \`grade_level\` VARCHAR(64) NOT NULL,
    \`class_name\` VARCHAR(64) NOT NULL,
    \`curriculum_type\` VARCHAR(64) NULL,
    \`cbc_pathway\` VARCHAR(128) NULL,
    \`promotion_status\` VARCHAR(64) NOT NULL DEFAULT 'Pending',
    \`verification_status\` VARCHAR(64) NOT NULL DEFAULT 'Verified',
    \`enrolled_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`enrollments_school_year_grade_class_idx\` (\`school_id\`, \`academic_year\`, \`grade_level\`, \`class_name\`),
    INDEX \`enrollments_school_student_idx\` (\`school_id\`, \`student_id\`),
    CONSTRAINT \`student_enrollments_student_fk\` FOREIGN KEY (\`student_id\`) REFERENCES \`students\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`student_enrollments_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`grade_levels\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`grade_name\` VARCHAR(64) NOT NULL,
    \`curriculum_type\` VARCHAR(64) NOT NULL DEFAULT 'CBC',
    \`education_stage\` VARCHAR(64) NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT \`grade_levels_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`class_names\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`class_name\` VARCHAR(64) NOT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT \`class_names_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`class_curriculum_configs\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`grade_level\` VARCHAR(64) NOT NULL,
    \`class_name\` VARCHAR(64) NOT NULL,
    \`curriculum_type\` VARCHAR(64) NOT NULL DEFAULT 'CBC',
    \`education_stage\` VARCHAR(64) NULL,
    \`cbc_pathway\` VARCHAR(128) NULL,
    \`selected_subjects_json\` TEXT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`class_curriculum_school_idx\` (\`school_id\`),
    UNIQUE KEY \`class_curriculum_configs_school_grade_class_uq\` (\`school_id\`, \`grade_level\`, \`class_name\`),
    CONSTRAINT \`class_curriculum_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`subjects\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`subject_name\` VARCHAR(191) NOT NULL,
    \`short_name\` VARCHAR(64) NOT NULL,
    \`curriculum_type\` VARCHAR(64) NOT NULL DEFAULT 'BOTH',
    \`category\` VARCHAR(64) NULL,
    \`level_band\` VARCHAR(64) NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT \`subjects_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`teacher_assignments\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`teacher_id\` INT NOT NULL,
    \`subject_id\` INT NOT NULL,
    \`grade_level\` VARCHAR(64) NOT NULL,
    \`class_name\` VARCHAR(64) NOT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX \`assignments_lookup_idx\` (\`school_id\`, \`teacher_id\`, \`grade_level\`, \`class_name\`, \`subject_id\`),
    CONSTRAINT \`teacher_assignments_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`teacher_assignments_teacher_fk\` FOREIGN KEY (\`teacher_id\`) REFERENCES \`teachers\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`teacher_assignments_subject_fk\` FOREIGN KEY (\`subject_id\`) REFERENCES \`subjects\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`marks\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`enrollment_id\` INT NOT NULL,
    \`student_id\` INT NOT NULL,
    \`student_id_number\` VARCHAR(64) NULL,
    \`teacher_id\` INT NULL,
    \`subject_id\` INT NOT NULL,
    \`class_name\` VARCHAR(64) NOT NULL,
    \`academic_year\` VARCHAR(32) NOT NULL,
    \`term\` VARCHAR(32) NOT NULL,
    \`assessment_type\` VARCHAR(64) NOT NULL,
    \`score\` DOUBLE NOT NULL DEFAULT 0,
    \`absent\` INT NOT NULL DEFAULT 0,
    \`entered_by\` INT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`marks_unique_assessment_idx\` (\`enrollment_id\`, \`subject_id\`, \`term\`, \`academic_year\`, \`assessment_type\`, \`school_id\`),
    INDEX \`marks_school_period_subject_idx\` (\`school_id\`, \`academic_year\`, \`term\`, \`assessment_type\`, \`subject_id\`),
    INDEX \`marks_school_student_idx\` (\`school_id\`, \`student_id\`),
    CONSTRAINT \`marks_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`marks_enrollment_fk\` FOREIGN KEY (\`enrollment_id\`) REFERENCES \`student_enrollments\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`marks_student_fk\` FOREIGN KEY (\`student_id\`) REFERENCES \`students\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`marks_teacher_fk\` FOREIGN KEY (\`teacher_id\`) REFERENCES \`teachers\`(\`id\`) ON DELETE SET NULL,
    CONSTRAINT \`marks_subject_fk\` FOREIGN KEY (\`subject_id\`) REFERENCES \`subjects\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`school_payments\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`pricing_plan_id\` INT NULL,
    \`billing_period\` VARCHAR(64) NOT NULL,
    \`academic_year\` VARCHAR(32) NOT NULL,
    \`term_name\` VARCHAR(64) NULL,
    \`amount_due\` DOUBLE NOT NULL DEFAULT 0,
    \`amount_paid\` DOUBLE NOT NULL DEFAULT 0,
    \`payment_status\` VARCHAR(64) NOT NULL DEFAULT 'pending',
    \`payment_date\` VARCHAR(64) NULL,
    \`payment_method\` VARCHAR(64) NULL,
    \`payment_reference\` VARCHAR(191) NULL,
    \`notes\` TEXT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT \`school_payments_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`school_payments_plan_fk\` FOREIGN KEY (\`pricing_plan_id\`) REFERENCES \`pricing_plans\`(\`id\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`school_payment_submissions\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`school_id\` INT NOT NULL,
    \`school_payment_id\` INT NULL,
    \`amount\` DOUBLE NOT NULL,
    \`transaction_reference\` VARCHAR(191) NOT NULL,
    \`payment_message\` TEXT NULL,
    \`payment_date\` VARCHAR(64) NULL,
    \`submitted_by\` INT NULL,
    \`submitted_role\` VARCHAR(64) NOT NULL,
    \`submitted_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`verification_status\` VARCHAR(64) NOT NULL DEFAULT 'pending',
    \`verification_notes\` TEXT NULL,
    CONSTRAINT \`school_payment_sub_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`school_payment_sub_payment_fk\` FOREIGN KEY (\`school_payment_id\`) REFERENCES \`school_payments\`(\`id\`) ON DELETE SET NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`admin_audit_logs\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`admin_id\` INT NULL,
    \`admin_name\` VARCHAR(191) NOT NULL,
    \`actor_role\` VARCHAR(64) NOT NULL DEFAULT 'admin',
    \`scope_district\` VARCHAR(128) NULL,
    \`action\` VARCHAR(128) NOT NULL,
    \`target_type\` VARCHAR(128) NOT NULL,
    \`target_id\` INT NULL,
    \`target_name\` VARCHAR(191) NULL,
    \`details\` TEXT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`district_admins\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL,
    \`phone_number\` VARCHAR(64) NULL,
    \`district\` VARCHAR(128) NOT NULL,
    \`province\` VARCHAR(128) NULL,
    \`office_title\` VARCHAR(191) NOT NULL DEFAULT 'District System Administrator',
    \`password_hash\` TEXT NOT NULL,
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`is_active\` INT NOT NULL DEFAULT 1,
    \`is_demo\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`district_admins_email_uq\` (\`email\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`debs_officers\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL,
    \`phone_number\` VARCHAR(64) NULL,
    \`district\` VARCHAR(128) NOT NULL,
    \`province\` VARCHAR(128) NULL,
    \`office_title\` VARCHAR(191) NOT NULL DEFAULT 'District Education Board Secretary',
    \`password_hash\` TEXT NOT NULL,
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`is_active\` INT NOT NULL DEFAULT 1,
    \`is_demo\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`debs_officers_email_uq\` (\`email\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`demo_version_requests\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`requester_name\` VARCHAR(191) NOT NULL,
    \`organization_name\` VARCHAR(191) NOT NULL,
    \`organization_type\` VARCHAR(64) NOT NULL DEFAULT 'school_secondary',
    \`district\` VARCHAR(128) NULL,
    \`email\` VARCHAR(191) NULL,
    \`phone_number\` VARCHAR(64) NOT NULL,
    \`demo_role_used\` VARCHAR(64) NULL,
    \`message\` TEXT NULL,
    \`status\` VARCHAR(64) NOT NULL DEFAULT 'new',
    \`admin_notes\` TEXT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`updated_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`debs_followups\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`debs_officer_id\` INT NULL,
    \`school_id\` INT NOT NULL,
    \`district\` VARCHAR(128) NOT NULL,
    \`academic_year\` VARCHAR(32) NOT NULL,
    \`term\` VARCHAR(32) NOT NULL,
    \`category\` VARCHAR(128) NOT NULL,
    \`subject_or_grade\` VARCHAR(128) NULL,
    \`priority\` VARCHAR(32) NOT NULL DEFAULT 'high',
    \`status\` VARCHAR(32) NOT NULL DEFAULT 'open',
    \`notes\` TEXT NOT NULL,
    \`school_response\` TEXT NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`resolved_at\` TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT \`debs_followups_officer_fk\` FOREIGN KEY (\`debs_officer_id\`) REFERENCES \`debs_officers\`(\`id\`) ON DELETE SET NULL,
    CONSTRAINT \`debs_followups_school_fk\` FOREIGN KEY (\`school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`peo_officers\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`full_name\` VARCHAR(191) NOT NULL,
    \`email\` VARCHAR(191) NOT NULL,
    \`phone_number\` VARCHAR(64) NULL,
    \`province\` VARCHAR(128) NOT NULL,
    \`office_title\` VARCHAR(191) NOT NULL DEFAULT 'Provincial Education Officer (PEO)',
    \`password_hash\` TEXT NOT NULL,
    \`requires_reset\` INT NOT NULL DEFAULT 0,
    \`is_active\` INT NOT NULL DEFAULT 1,
    \`is_demo\` INT NOT NULL DEFAULT 0,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY \`peo_officers_email_uq\` (\`email\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  `CREATE TABLE IF NOT EXISTS \`peo_directives\` (
    \`id\` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`peo_officer_id\` INT NULL,
    \`province\` VARCHAR(128) NOT NULL,
    \`target_district\` VARCHAR(128) NULL,
    \`target_school_id\` INT NULL,
    \`academic_year\` VARCHAR(32) NOT NULL,
    \`term\` VARCHAR(32) NOT NULL,
    \`category\` VARCHAR(128) NOT NULL,
    \`title\` VARCHAR(191) NOT NULL,
    \`priority\` VARCHAR(32) NOT NULL DEFAULT 'high',
    \`status\` VARCHAR(32) NOT NULL DEFAULT 'issued',
    \`directive_text\` TEXT NOT NULL,
    \`response_text\` TEXT NULL,
    \`due_date\` VARCHAR(64) NULL,
    \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    \`resolved_at\` TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT \`peo_directives_officer_fk\` FOREIGN KEY (\`peo_officer_id\`) REFERENCES \`peo_officers\`(\`id\`) ON DELETE SET NULL,
    CONSTRAINT \`peo_directives_school_fk\` FOREIGN KEY (\`target_school_id\`) REFERENCES \`schools\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
];
var MYSQL_COLUMN_UPGRADES = [
  {
    table: "schools",
    column: "curriculum_mode",
    ddl: "ALTER TABLE `schools` ADD COLUMN `curriculum_mode` VARCHAR(64) NOT NULL DEFAULT 'DUAL'"
  },
  {
    table: "student_enrollments",
    column: "curriculum_type",
    ddl: "ALTER TABLE `student_enrollments` ADD COLUMN `curriculum_type` VARCHAR(64) NULL"
  },
  {
    table: "student_enrollments",
    column: "cbc_pathway",
    ddl: "ALTER TABLE `student_enrollments` ADD COLUMN `cbc_pathway` VARCHAR(128) NULL"
  },
  {
    table: "grade_levels",
    column: "curriculum_type",
    ddl: "ALTER TABLE `grade_levels` ADD COLUMN `curriculum_type` VARCHAR(64) NOT NULL DEFAULT 'CBC'"
  },
  {
    table: "grade_levels",
    column: "education_stage",
    ddl: "ALTER TABLE `grade_levels` ADD COLUMN `education_stage` VARCHAR(64) NULL"
  },
  {
    table: "subjects",
    column: "curriculum_type",
    ddl: "ALTER TABLE `subjects` ADD COLUMN `curriculum_type` VARCHAR(64) NOT NULL DEFAULT 'BOTH'"
  },
  {
    table: "subjects",
    column: "category",
    ddl: "ALTER TABLE `subjects` ADD COLUMN `category` VARCHAR(64) NULL"
  },
  {
    table: "subjects",
    column: "level_band",
    ddl: "ALTER TABLE `subjects` ADD COLUMN `level_band` VARCHAR(64) NULL"
  },
  {
    table: "admins",
    column: "is_default_seeded",
    ddl: "ALTER TABLE `admins` ADD COLUMN `is_default_seeded` INT NOT NULL DEFAULT 0"
  },
  {
    table: "admins",
    column: "setup_completed",
    ddl: "ALTER TABLE `admins` ADD COLUMN `setup_completed` INT NOT NULL DEFAULT 0"
  },
  {
    table: "admins",
    column: "secret_code_hash",
    ddl: "ALTER TABLE `admins` ADD COLUMN `secret_code_hash` TEXT NULL"
  },
  {
    table: "admins",
    column: "secret_code_updated_at",
    ddl: "ALTER TABLE `admins` ADD COLUMN `secret_code_updated_at` TIMESTAMP NULL DEFAULT NULL"
  },
  {
    table: "admins",
    column: "secret_verify_attempts",
    ddl: "ALTER TABLE `admins` ADD COLUMN `secret_verify_attempts` INT NOT NULL DEFAULT 0"
  },
  {
    table: "admins",
    column: "secret_locked_until",
    ddl: "ALTER TABLE `admins` ADD COLUMN `secret_locked_until` TIMESTAMP NULL DEFAULT NULL"
  }
];
async function ensurePostgresSchemaReady() {
  const check = await executeRawSql(`
    SELECT
      to_regclass('public.class_curriculum_configs') AS cfg,
      to_regclass('public.zambia_districts') AS zd,
      to_regclass('public.trusted_devices') AS td,
      to_regclass('public.social_links') AS sl,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'schools' AND column_name = 'curriculum_mode'
      ) AS has_school_mode,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'curriculum_type'
      ) AS has_subject_curric,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'admins' AND column_name = 'setup_completed'
      ) AS has_admin_setup
  `);
  const row = check.rows?.[0];
  if (!row?.cfg || !row?.zd || !row?.td || !row?.sl) {
    for (const stmt of PG_SCHEMA_STATEMENTS) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const pgErr = err;
        if (pgErr?.code === "42501") {
          break;
        }
        throw err;
      }
    }
  }
  if (!row?.cfg || !row?.zd || !row?.td || !row?.sl || !row?.has_school_mode || !row?.has_subject_curric || !row?.has_admin_setup) {
    for (const stmt of PG_UPGRADE_STATEMENTS) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const pgErr = err;
        if (pgErr?.code === "42501") {
          break;
        }
        throw err;
      }
    }
  } else {
    for (const stmt of [
      PG_UPGRADE_STATEMENTS[0],
      PG_UPGRADE_STATEMENTS[1],
      PG_UPGRADE_STATEMENTS[PG_UPGRADE_STATEMENTS.length - 1]
    ]) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const pgErr = err;
        if (pgErr?.code === "42501") {
          break;
        }
        throw err;
      }
    }
  }
}
async function ensureMysqlSchemaReady() {
  const existingTablesResult = await executeRawSql(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
  `);
  const existingTables = new Set(
    existingTablesResult.rows.map((r) => String(r.table_name ?? r.TABLE_NAME ?? "").toLowerCase())
  );
  const requiredMarkerTables = [
    "users",
    "schools",
    "class_curriculum_configs",
    "zambia_districts",
    "trusted_devices",
    "social_links",
    "peo_directives"
  ];
  const needsCreate = requiredMarkerTables.some((name) => !existingTables.has(name));
  if (needsCreate) {
    for (const stmt of MYSQL_SCHEMA_STATEMENTS) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const code = err?.code;
        if (code === "ER_TABLEACCESS_DENIED_ERROR" || code === "ER_DBACCESS_DENIED_ERROR") {
          break;
        }
        throw err;
      }
    }
  }
  const existingColumnsResult = await executeRawSql(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name IN ('schools', 'student_enrollments', 'grade_levels', 'subjects', 'admins')
  `);
  const columnKeys = new Set(
    existingColumnsResult.rows.map(
      (r) => `${String(r.table_name ?? r.TABLE_NAME ?? "").toLowerCase()}.${String(
        r.column_name ?? r.COLUMN_NAME ?? ""
      ).toLowerCase()}`
    )
  );
  for (const upgrade of MYSQL_COLUMN_UPGRADES) {
    const key = `${upgrade.table}.${upgrade.column}`;
    if (columnKeys.has(key)) continue;
    try {
      await executeRawSql(upgrade.ddl);
    } catch (err) {
      const code = err?.code;
      if (code === "ER_DUP_FIELDNAME" || code === "ER_TABLEACCESS_DENIED_ERROR" || code === "ER_DBACCESS_DENIED_ERROR") {
        continue;
      }
      throw err;
    }
  }
}
async function ensureSchemaReady() {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      if (isMysqlDialect()) {
        await ensureMysqlSchemaReady();
      } else {
        await ensurePostgresSchemaReady();
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}

// src/db/schema.ts
var useMysql = isMysqlDialect();
var users3 = useMysql ? users : users2;
var pricingPlans3 = useMysql ? pricingPlans : pricingPlans2;
var admins3 = useMysql ? admins : admins2;
var trustedDevices3 = useMysql ? trustedDevices : trustedDevices2;
var socialLinks3 = useMysql ? socialLinks : socialLinks2;
var schools3 = useMysql ? schools : schools2;
var zambiaDistricts3 = useMysql ? zambiaDistricts : zambiaDistricts2;
var headteachers3 = useMysql ? headteachers : headteachers2;
var schoolIt3 = useMysql ? schoolIt : schoolIt2;
var teachers3 = useMysql ? teachers : teachers2;
var students3 = useMysql ? students : students2;
var parents3 = useMysql ? parents : parents2;
var parentStudents3 = useMysql ? parentStudents : parentStudents2;
var studentEnrollments3 = useMysql ? studentEnrollments : studentEnrollments2;
var gradeLevels3 = useMysql ? gradeLevels : gradeLevels2;
var classNames3 = useMysql ? classNames : classNames2;
var classCurriculumConfigs3 = useMysql ? classCurriculumConfigs : classCurriculumConfigs2;
var subjects3 = useMysql ? subjects : subjects2;
var teacherAssignments3 = useMysql ? teacherAssignments : teacherAssignments2;
var marks3 = useMysql ? marks : marks2;
var schoolPayments3 = useMysql ? schoolPayments : schoolPayments2;
var schoolPaymentSubmissions3 = useMysql ? schoolPaymentSubmissions : schoolPaymentSubmissions2;
var adminAuditLogs3 = useMysql ? adminAuditLogs : adminAuditLogs2;
var districtAdmins3 = useMysql ? districtAdmins : districtAdmins2;
var debsOfficers3 = useMysql ? debsOfficers : debsOfficers2;
var demoVersionRequests3 = useMysql ? demoVersionRequests : demoVersionRequests2;
var debsFollowups3 = useMysql ? debsFollowups : debsFollowups2;
var peoOfficers3 = useMysql ? peoOfficers : peoOfficers2;
var peoDirectives3 = useMysql ? peoDirectives : peoDirectives2;

// src/lib/zambiaCurriculum.ts
var ZAMBIA_PROVINCES_AND_DISTRICTS = [
  {
    province: "Central",
    districts: [
      "Chibombo",
      "Chisamba",
      "Chitambo",
      "Kabwe",
      "Kapiri Mposhi",
      "Luano",
      "Mkushi",
      "Mumbwa",
      "Ngabwe",
      "Serenje",
      "Shibuyunji"
    ]
  },
  {
    province: "Copperbelt",
    districts: [
      "Chililabombwe",
      "Chingola",
      "Kalulushi",
      "Kitwe",
      "Luanshya",
      "Lufwanyama",
      "Masaiti",
      "Mpongwe",
      "Mufulira",
      "Ndola"
    ]
  },
  {
    province: "Eastern",
    districts: [
      "Chadiza",
      "Chama",
      "Chasefu",
      "Chipangali",
      "Chipata",
      "Kasenengwa",
      "Katete",
      "Lumezi",
      "Lundazi",
      "Lusangazi",
      "Mambwe",
      "Nyimba",
      "Petauke",
      "Sinda",
      "Vubwi"
    ]
  },
  {
    province: "Luapula",
    districts: [
      "Chembe",
      "Chienge",
      "Chifunabuli",
      "Chipili",
      "Kawambwa",
      "Lunga",
      "Mansa",
      "Milenge",
      "Mwansabombwe",
      "Mwense",
      "Nchelenge",
      "Samfya"
    ]
  },
  {
    province: "Lusaka",
    districts: ["Chilanga", "Chirundu", "Chongwe", "Kafue", "Luangwa", "Lusaka", "Rufunsa"]
  },
  {
    province: "Muchinga",
    districts: [
      "Chinsali",
      "Isoka",
      "Kanchibiya",
      "Lavushimanda",
      "Mafinga",
      "Mpika",
      "Nakonde",
      "Shiwangandu"
    ]
  },
  {
    province: "Northern",
    districts: [
      "Chilubi",
      "Kaputa",
      "Kasama",
      "Lunte",
      "Lupososhi",
      "Luwingu",
      "Mbala",
      "Mporokoso",
      "Mpulungu",
      "Mungwi",
      "Nsama",
      "Senga Hill"
    ]
  },
  {
    province: "North-Western",
    districts: [
      "Chavuma",
      "Ikelenge",
      "Kabompo",
      "Kalumbila",
      "Kasempa",
      "Manyinga",
      "Mufumbwe",
      "Mushindamo",
      "Mwinilunga",
      "Solwezi",
      "Zambezi"
    ]
  },
  {
    province: "Southern",
    districts: [
      "Chikankata",
      "Choma",
      "Gwembe",
      "Itezhi-Tezhi",
      "Kalomo",
      "Kazungula",
      "Livingstone",
      "Mazabuka",
      "Monze",
      "Namwala",
      "Pemba",
      "Siavonga",
      "Sinazongwe",
      "Zimba"
    ]
  },
  {
    province: "Western",
    districts: [
      "Kalabo",
      "Kaoma",
      "Limulunga",
      "Luampa",
      "Lukulu",
      "Mitete",
      "Mongu",
      "Mulobezi",
      "Mwandi",
      "Nalolo",
      "Nkeyema",
      "Senanga",
      "Sesheke",
      "Shangombo",
      "Sikongo",
      "Sioma"
    ]
  }
];
var ZAMBIA_PROVINCE_NAMES = ZAMBIA_PROVINCES_AND_DISTRICTS.map((p) => p.province);
var PRIMARY_OBC_GRADES = [
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7"
];
var PRIMARY_OBC_SUBJECTS = [
  {
    subjectName: "Mathematics",
    shortName: "MATH",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "primary_obc"
  },
  {
    subjectName: "English",
    shortName: "ENG",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "primary_obc"
  },
  {
    subjectName: "Zambian Language",
    shortName: "ZLANG",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "primary_obc",
    notes: "Bemba, Nyanja, Lozi, Tonga, Luvale, Lunda, or Kaonde"
  },
  {
    subjectName: "Integrated Science",
    shortName: "ISCI",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "primary_obc"
  },
  {
    subjectName: "Social Studies",
    shortName: "SST",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "primary_obc"
  },
  {
    subjectName: "Creative and Technology Studies",
    shortName: "CTS",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "primary_obc"
  },
  {
    subjectName: "Special Paper 1",
    shortName: "SP1",
    curriculumType: "OBC",
    category: "ECZ Assessment",
    levelBand: "primary_obc"
  },
  {
    subjectName: "Special Paper 2",
    shortName: "SP2",
    curriculumType: "OBC",
    category: "ECZ Assessment",
    levelBand: "primary_obc"
  }
];
var LOWER_PRIMARY_CBC_GRADES = ["Grade 1", "Grade 2", "Grade 3"];
var UPPER_PRIMARY_CBC_GRADES = ["Grade 4", "Grade 5", "Grade 6"];
var LOWER_PRIMARY_CBC_SUBJECTS = [
  {
    subjectName: "Literacy and Language",
    shortName: "LIT",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "lower_primary_cbc",
    notes: "Includes English and a familiar Zambian language"
  },
  {
    subjectName: "Mathematics and Science",
    shortName: "MSCI",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "lower_primary_cbc"
  },
  {
    subjectName: "Creative and Technology Studies (CTS)",
    shortName: "CTS",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "lower_primary_cbc"
  }
];
var UPPER_PRIMARY_CBC_SUBJECTS = [
  {
    subjectName: "English Language",
    shortName: "ENG",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc",
    notes: "Or Sign Language for hearing-impaired learners"
  },
  {
    subjectName: "Zambian Language",
    shortName: "ZLANG",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc"
  },
  {
    subjectName: "Mathematics",
    shortName: "MATH",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc"
  },
  {
    subjectName: "Science",
    shortName: "SCI",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc"
  },
  {
    subjectName: "Social Studies",
    shortName: "SST",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc"
  },
  {
    subjectName: "Technology Studies",
    shortName: "TECH",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc"
  },
  {
    subjectName: "Expressive Arts",
    shortName: "EA",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc"
  },
  {
    subjectName: "Home Economics",
    shortName: "HE",
    curriculumType: "CBC",
    category: "Learning Area",
    levelBand: "upper_primary_cbc"
  }
];
var SECONDARY_OBC_GRADES = ["Grade 10", "Grade 11", "Grade 12"];
var SECONDARY_OBC_SUBJECTS = [
  // Core Subjects
  {
    subjectName: "Mathematics",
    shortName: "MATH",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "English",
    shortName: "ENG",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Civic Education",
    shortName: "CIV",
    curriculumType: "OBC",
    category: "Core",
    levelBand: "secondary_obc"
  },
  // Sciences (Sankhani / Elective Sciences)
  {
    subjectName: "Biology",
    shortName: "BIO",
    curriculumType: "OBC",
    category: "Sciences",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Chemistry",
    shortName: "CHEM",
    curriculumType: "OBC",
    category: "Sciences",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Physics",
    shortName: "PHY",
    curriculumType: "OBC",
    category: "Sciences",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Agricultural Science",
    shortName: "AGRIC",
    curriculumType: "OBC",
    category: "Sciences",
    levelBand: "secondary_obc"
  },
  // Humanities & Others (Sankhani)
  {
    subjectName: "History",
    shortName: "HIST",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Geography",
    shortName: "GEO",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Religious Education",
    shortName: "RE",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Business Studies",
    shortName: "BS",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Commerce",
    shortName: "COM",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Accounts",
    shortName: "ACC",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Literature in English",
    shortName: "LIT-E",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Zambian Language",
    shortName: "ZLANG",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Computer Studies",
    shortName: "COMP",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Design and Technology",
    shortName: "DT",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Home Economics",
    shortName: "HE",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  },
  {
    subjectName: "Art and Design",
    shortName: "ART",
    curriculumType: "OBC",
    category: "Humanities & Others",
    levelBand: "secondary_obc"
  }
];
var SECONDARY_CBC_OLEVEL_GRADES = ["Form 1", "Form 2", "Form 3", "Form 4"];
var SECONDARY_CBC_ALEVEL_GRADES = ["Form 5", "Form 6"];
var CBC_CAREER_PATHWAYS = [
  {
    id: "natural_sciences",
    name: "Natural Sciences",
    targetSubjectCount: "7 Subjects",
    mathematicsType: "Mathematics 2",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 2", shortName: "MATH2" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "Biology", shortName: "BIO" },
      { subjectName: "Chemistry", shortName: "CHEM" },
      { subjectName: "Physics", shortName: "PHY" },
      { subjectName: "ICT", shortName: "ICT" }
    ],
    electiveGroups: []
  },
  {
    id: "agricultural_science",
    name: "Agricultural Science",
    targetSubjectCount: "8 Subjects",
    mathematicsType: "Mathematics 1",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 1", shortName: "MATH1" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "Agricultural Science", shortName: "AGRIC" },
      { subjectName: "Biology", shortName: "BIO" },
      { subjectName: "Chemistry", shortName: "CHEM" },
      { subjectName: "Physics", shortName: "PHY" },
      { subjectName: "ICT", shortName: "ICT" }
    ],
    electiveGroups: []
  },
  {
    id: "stem_technology",
    name: "STEM \u2013 Career Pathways \u2013 Technology",
    targetSubjectCount: "6/7 Subjects",
    mathematicsType: "Mathematics 2",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 2", shortName: "MATH2" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "Chemistry", shortName: "CHEM" },
      { subjectName: "Physics", shortName: "PHY" },
      { subjectName: "ICT", shortName: "ICT" }
    ],
    electiveGroups: [
      {
        label: "Technology Core Track",
        instruction: "Select Computer Science 1, Computer Science 2, or Design and Technology (*Computer Science 1/2 students also take ICT)",
        options: [
          { subjectName: "Computer Science 1", shortName: "CS1" },
          { subjectName: "Computer Science 2", shortName: "CS2" },
          { subjectName: "Design and Technology", shortName: "DT" }
        ]
      }
    ],
    notes: "Those taking Computer Science 1 or 2 also take ICT."
  },
  {
    id: "home_economics_hospitality_tourism",
    name: "Home Economics & Hospitality & Tourism",
    targetSubjectCount: "8 Subjects",
    mathematicsType: "Mathematics 1",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 1", shortName: "MATH1" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "Biology", shortName: "BIO" },
      { subjectName: "ICT", shortName: "ICT" }
    ],
    electiveGroups: [
      {
        label: "Science Option",
        instruction: "Choose Chemistry OR Physics (*Chemistry is optional if taking Physics and Tourism)",
        options: [
          { subjectName: "Chemistry", shortName: "CHEM" },
          { subjectName: "Physics", shortName: "PHY" }
        ]
      },
      {
        label: "Pathway Specialization",
        instruction: "Choose one subject from the specializations below",
        options: [
          { subjectName: "Art and Design", shortName: "ART" },
          { subjectName: "Geography", shortName: "GEO" },
          { subjectName: "History", shortName: "HIST" },
          { subjectName: "Religious Education", shortName: "RE" },
          { subjectName: "Hospitality", shortName: "HOSP" },
          { subjectName: "Travel and Tourism", shortName: "TOUR" }
        ]
      }
    ],
    notes: "Chemistry is optional if taking Physics and Travel & Tourism."
  },
  {
    id: "social_sciences",
    name: "Social Sciences Career Pathway",
    targetSubjectCount: "8 Subjects",
    mathematicsType: "Mathematics 1",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 1", shortName: "MATH1" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "ICT", shortName: "ICT" }
    ],
    electiveGroups: [
      {
        label: "Humanities & Languages Combination",
        instruction: "Choose History & Religious Education, Literature in English, or Zambian Languages & Literature in Zambian Languages",
        options: [
          { subjectName: "History", shortName: "HIST" },
          { subjectName: "Religious Education", shortName: "RE" },
          { subjectName: "Literature in English", shortName: "LIT-E" },
          { subjectName: "Zambian Language", shortName: "ZLANG" },
          { subjectName: "Literature in Zambian Languages", shortName: "LIT-Z" }
        ]
      },
      {
        label: "Language / Science Elective",
        instruction: "Choose Foreign Language OR Biology OR Chemistry OR Physics",
        options: [
          { subjectName: "Foreign Language", shortName: "FLANG" },
          { subjectName: "Biology", shortName: "BIO" },
          { subjectName: "Chemistry", shortName: "CHEM" },
          { subjectName: "Physics", shortName: "PHY" }
        ]
      }
    ]
  },
  {
    id: "business_finance",
    name: "Business & Finance",
    targetSubjectCount: "7 Subjects",
    mathematicsType: "Mathematics 1",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 1", shortName: "MATH1" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "Principles of Accounts", shortName: "POA" },
      { subjectName: "Commerce", shortName: "COM" },
      { subjectName: "ICT", shortName: "ICT" }
    ],
    electiveGroups: [
      {
        label: "Humanities Elective",
        instruction: "Choose one: Art and Design OR Geography OR History OR Religious Education",
        options: [
          { subjectName: "Art and Design", shortName: "ART" },
          { subjectName: "Geography", shortName: "GEO" },
          { subjectName: "History", shortName: "HIST" },
          { subjectName: "Religious Education", shortName: "RE" }
        ]
      },
      {
        label: "Physical Science Elective",
        instruction: "Choose one: Chemistry OR Physics",
        options: [
          { subjectName: "Chemistry", shortName: "CHEM" },
          { subjectName: "Physics", shortName: "PHY" }
        ]
      }
    ]
  },
  {
    id: "performing_creative_arts",
    name: "Performing & Creative Arts",
    targetSubjectCount: "8 Subjects",
    mathematicsType: "Mathematics 1",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 1", shortName: "MATH1" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "Zambian Language", shortName: "ZLANG" },
      { subjectName: "Biology", shortName: "BIO" },
      { subjectName: "ICT", shortName: "ICT" }
    ],
    electiveGroups: [
      {
        label: "Arts / Science Elective",
        instruction: "Choose one: Art and Design OR Geography OR History OR Religious Education OR Chemistry OR Physics",
        options: [
          { subjectName: "Art and Design", shortName: "ART" },
          { subjectName: "Geography", shortName: "GEO" },
          { subjectName: "History", shortName: "HIST" },
          { subjectName: "Religious Education", shortName: "RE" },
          { subjectName: "Chemistry", shortName: "CHEM" },
          { subjectName: "Physics", shortName: "PHY" }
        ]
      },
      {
        label: "Literature Choice",
        instruction: "Choose Literature in English OR Literature in Zambian Languages",
        options: [
          { subjectName: "Literature in English", shortName: "LIT-E" },
          { subjectName: "Literature in Zambian Languages", shortName: "LIT-Z" }
        ]
      }
    ]
  },
  {
    id: "physical_education_sports",
    name: "Physical Education & Sports",
    targetSubjectCount: "7 Subjects",
    mathematicsType: "Mathematics 1",
    compulsorySubjects: [
      { subjectName: "English Language", shortName: "ENG" },
      { subjectName: "Mathematics 1", shortName: "MATH1" },
      { subjectName: "Civic Education", shortName: "CIV" },
      { subjectName: "Biology", shortName: "BIO" },
      { subjectName: "Physical Education", shortName: "PE" }
    ],
    electiveGroups: [
      {
        label: "Elective Subject",
        instruction: "Choose one: Geography OR History OR Religious Education OR Chemistry OR Physics",
        options: [
          { subjectName: "Geography", shortName: "GEO" },
          { subjectName: "History", shortName: "HIST" },
          { subjectName: "Religious Education", shortName: "RE" },
          { subjectName: "Chemistry", shortName: "CHEM" },
          { subjectName: "Physics", shortName: "PHY" }
        ]
      }
    ]
  }
];
var SECONDARY_CBC_ALL_SUBJECTS = (() => {
  const seen = /* @__PURE__ */ new Map();
  const addSub = (subjectName, shortName, category) => {
    const key = subjectName.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, {
        subjectName,
        shortName,
        curriculumType: "CBC",
        category,
        levelBand: "secondary_cbc"
      });
    }
  };
  for (const p of CBC_CAREER_PATHWAYS) {
    for (const s of p.compulsorySubjects) {
      addSub(s.subjectName, s.shortName, p.name);
    }
    for (const g of p.electiveGroups) {
      for (const s of g.options) {
        addSub(s.subjectName, s.shortName, "Pathway Elective");
      }
    }
  }
  return Array.from(seen.values());
})();
function inferDefaultCurriculumForGrade(gradeLevel) {
  const norm = gradeLevel.trim().toLowerCase();
  if (/^grade\s*(7|8|9|10|11|12)\b/i.test(norm)) return "OBC";
  return "CBC";
}
function inferEducationStage(gradeLevel, curriculumType = "CBC") {
  const norm = gradeLevel.trim().toLowerCase();
  if (norm.includes("ece") || norm.includes("nursery") || norm.includes("reception")) {
    return "ece";
  }
  const formMatch = norm.match(/\bform\s*(\d+)\b/i);
  if (formMatch) {
    const n = Number(formMatch[1]);
    return n >= 5 ? "cbc_alevel" : "cbc_olevel";
  }
  const gradeMatch = norm.match(/\bgrade\s*(\d+)\b/i);
  if (gradeMatch) {
    const n = Number(gradeMatch[1]);
    if (n >= 8) return "secondary_obc";
    if (n === 7) return "primary_obc";
    if (curriculumType === "OBC") return "primary_obc";
    return n >= 4 ? "upper_primary_cbc" : "lower_primary_cbc";
  }
  return curriculumType === "OBC" ? "secondary_obc" : "cbc_olevel";
}
function formatEducationStageLabel(stage) {
  switch (stage) {
    case "ece":
      return "Early Childhood Education (ECE)";
    case "primary_obc":
      return "Primary OBC (Grades 1\u20137, phasing out 2028)";
    case "lower_primary_cbc":
      return "CBC Lower Primary (Grades 1\u20133)";
    case "upper_primary_cbc":
      return "CBC Upper Primary (Grades 4\u20136)";
    case "secondary_obc":
      return "Secondary OBC (Grades 10\u201312, phasing out 2028)";
    case "cbc_olevel":
      return "CBC Secondary Ordinary Level (Forms 1\u20134)";
    case "cbc_alevel":
      return "CBC Secondary A-Level (Forms 5\u20136)";
    default:
      return "Zambian National Curriculum";
  }
}
var CURRICULUM_PRESET_PACKS = [
  {
    id: "primary_obc",
    label: "Primary OBC (Grades 1\u20137)",
    curriculumType: "OBC",
    stage: "primary_obc",
    grades: PRIMARY_OBC_GRADES,
    subjects: PRIMARY_OBC_SUBJECTS,
    description: "Div 1 to Div 4 & Fail grading; 8 subjects including Special Paper 1 & 2 (phasing out 2028)."
  },
  {
    id: "lower_primary_cbc",
    label: "CBC Lower Primary (Grades 1\u20133)",
    curriculumType: "CBC",
    stage: "lower_primary_cbc",
    grades: LOWER_PRIMARY_CBC_GRADES,
    subjects: LOWER_PRIMARY_CBC_SUBJECTS,
    description: "3 integrated CBC learning areas: Literacy & Language, Mathematics & Science, and CTS."
  },
  {
    id: "upper_primary_cbc",
    label: "CBC Upper Primary (Grades 4\u20136)",
    curriculumType: "CBC",
    stage: "upper_primary_cbc",
    grades: UPPER_PRIMARY_CBC_GRADES,
    subjects: UPPER_PRIMARY_CBC_SUBJECTS,
    description: "8 CBC learning areas (learners typically take up to 7): English/Sign Language, Zambian Language, Math, Science, Social Studies, Tech Studies, Expressive Arts, Home Economics."
  },
  {
    id: "secondary_obc",
    label: "Secondary OBC (Grades 10\u201312)",
    curriculumType: "OBC",
    stage: "secondary_obc",
    grades: SECONDARY_OBC_GRADES,
    subjects: SECONDARY_OBC_SUBJECTS,
    description: "1 to 9 ECZ grading scale; 19 subjects across Core, Sciences, and Humanities & Others (phasing out 2028)."
  },
  {
    id: "secondary_cbc_olevel",
    label: "CBC Secondary O-Level (Forms 1\u20134)",
    curriculumType: "CBC",
    stage: "cbc_olevel",
    grades: SECONDARY_CBC_OLEVEL_GRADES,
    subjects: SECONDARY_CBC_ALL_SUBJECTS,
    description: "Ordinary Level Forms 1\u20134 across all 8 CBC Career Pathways with Mathematics 1 & Mathematics 2."
  },
  {
    id: "secondary_cbc_alevel",
    label: "CBC Secondary A-Level (Forms 5\u20136)",
    curriculumType: "CBC",
    stage: "cbc_alevel",
    grades: SECONDARY_CBC_ALEVEL_GRADES,
    subjects: SECONDARY_CBC_ALL_SUBJECTS,
    description: "Advanced Level Forms 5\u20136 across CBC Career Pathways with specialized Mathematics 1 / Mathematics 2 tracks."
  }
];

// src/services/schoolManagementService.ts
var import_bcryptjs = __toESM(require("bcryptjs"), 1);
var import_drizzle_orm4 = require("drizzle-orm");
var ServiceValidationError = class extends Error {
  constructor(message, status = 400, rowErrors) {
    super(message);
    this.status = status;
    this.rowErrors = rowErrors;
  }
};
function extractSchoolNumericCode(schoolCode, fallbackId) {
  const digits = (schoolCode || "").replace(/\D+/g, "");
  if (digits) {
    const parsed = parseInt(digits, 10);
    if (!Number.isNaN(parsed) && parsed > 0) return String(parsed);
  }
  return String(Math.max(1, fallbackId));
}
function formatGeneratedStudentId(academicYear, schoolNumericCode, serialNumber) {
  const yearDigits = academicYear.trim().slice(-2).padStart(2, "0");
  return `${yearDigits}${schoolNumericCode}${String(serialNumber).padStart(4, "0")}`;
}
function getStartingSerialForSchoolYear(existingStudentIds, yearDigits, schoolNumericCode, totalExistingCount) {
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
async function ensureSchoolStudentsHaveSystemIds(schoolId) {
  const missingStudents = await db.select({ id: students3.id }).from(students3).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(students3.schoolId, schoolId), import_drizzle_orm4.sql`TRIM(COALESCE(${students3.studentIdNumber}, '')) = ''`));
  if (missingStudents.length === 0) return 0;
  const [[school], allSchoolStudents, enrollments] = await Promise.all([
    db.select().from(schools3).where((0, import_drizzle_orm4.eq)(schools3.id, schoolId)).limit(1),
    db.select({ id: students3.id, studentIdNumber: students3.studentIdNumber }).from(students3).where((0, import_drizzle_orm4.eq)(students3.schoolId, schoolId)),
    db.select({ studentId: studentEnrollments3.studentId, academicYear: studentEnrollments3.academicYear }).from(studentEnrollments3).where((0, import_drizzle_orm4.eq)(studentEnrollments3.schoolId, schoolId)).orderBy((0, import_drizzle_orm4.desc)(studentEnrollments3.id))
  ]);
  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, schoolId);
  const usedIds = new Set(
    allSchoolStudents.map((s) => (s.studentIdNumber || "").trim().toUpperCase()).filter(Boolean)
  );
  const existingIdsList = Array.from(usedIds);
  const latestYearByStudent = /* @__PURE__ */ new Map();
  for (const enr of enrollments) {
    if (!latestYearByStudent.has(enr.studentId) && enr.academicYear) {
      latestYearByStudent.set(enr.studentId, enr.academicYear);
    }
  }
  const defaultYear = String((/* @__PURE__ */ new Date()).getFullYear());
  const seqByYear = /* @__PURE__ */ new Map();
  await db.transaction(async (tx) => {
    for (const ms of missingStudents) {
      const yr = latestYearByStudent.get(ms.id) || defaultYear;
      const yearDigits = yr.trim().slice(-2).padStart(2, "0");
      let seqCounter = seqByYear.get(yearDigits) ?? getStartingSerialForSchoolYear(
        existingIdsList,
        yearDigits,
        schoolNumericCode,
        allSchoolStudents.length
      );
      let candidate = "";
      do {
        seqCounter++;
        candidate = formatGeneratedStudentId(yr, schoolNumericCode, seqCounter);
      } while (usedIds.has(candidate));
      seqByYear.set(yearDigits, seqCounter);
      usedIds.add(candidate);
      await tx.update(students3).set({ studentIdNumber: candidate }).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(students3.id, ms.id), (0, import_drizzle_orm4.eq)(students3.schoolId, schoolId)));
      await tx.update(marks3).set({ studentIdNumber: candidate }).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(marks3.studentId, ms.id), (0, import_drizzle_orm4.eq)(marks3.schoolId, schoolId)));
    }
  });
  return missingStudents.length;
}
async function previewNextStudentSystemIdForSchool(schoolId, academicYear) {
  const yearStr = /^\d{4}$/.test((academicYear || "").trim()) ? (academicYear || "").trim() : String((/* @__PURE__ */ new Date()).getFullYear());
  const yearDigits = yearStr.slice(-2).padStart(2, "0");
  const [[school], existingSchoolStudents] = await Promise.all([
    db.select({ schoolCode: schools3.schoolCode }).from(schools3).where((0, import_drizzle_orm4.eq)(schools3.id, schoolId)).limit(1),
    db.select({ studentIdNumber: students3.studentIdNumber }).from(students3).where((0, import_drizzle_orm4.eq)(students3.schoolId, schoolId))
  ]);
  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, schoolId);
  const existingSet = new Set(
    existingSchoolStudents.map((s) => (s.studentIdNumber || "").trim().toUpperCase()).filter(Boolean)
  );
  let seqNum = getStartingSerialForSchoolYear(
    Array.from(existingSet),
    yearDigits,
    schoolNumericCode,
    existingSchoolStudents.length
  );
  let candidate = "";
  do {
    seqNum++;
    candidate = formatGeneratedStudentId(yearStr, schoolNumericCode, seqNum);
  } while (existingSet.has(candidate));
  return candidate;
}
async function enrollSingleStudentForSchool(input) {
  const fullName = input.fullName.trim().replace(/\s+/g, " ").toUpperCase();
  const rawGender = input.gender.trim().toLowerCase();
  const gender = rawGender === "male" || rawGender === "m" ? "Male" : rawGender === "female" || rawGender === "f" ? "Female" : "";
  const dob = input.dob ? input.dob.trim() : null;
  const gradeLevel = input.gradeLevel.trim();
  const className = input.className.trim();
  const academicYear = input.academicYear.trim();
  if (!fullName || !gender || !gradeLevel || !className || !academicYear) {
    throw new ServiceValidationError(
      "Full name, gender (Male/Female), grade level, class stream, and academic year are required."
    );
  }
  if (!/^\d{4}$/.test(academicYear) || Number(academicYear) < 2015 || Number(academicYear) > 2040) {
    throw new ServiceValidationError("Academic Year must be a valid 4-digit year.");
  }
  if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    throw new ServiceValidationError("Date of Birth must follow YYYY-MM-DD format.");
  }
  const [[school], [classCurriculum], existingSchoolStudents] = await Promise.all([
    db.select().from(schools3).where((0, import_drizzle_orm4.eq)(schools3.id, input.schoolId)).limit(1),
    db.select().from(classCurriculumConfigs3).where(
      (0, import_drizzle_orm4.and)(
        (0, import_drizzle_orm4.eq)(classCurriculumConfigs3.schoolId, input.schoolId),
        import_drizzle_orm4.sql`LOWER(${classCurriculumConfigs3.gradeLevel}) = LOWER(${gradeLevel})`,
        import_drizzle_orm4.sql`LOWER(${classCurriculumConfigs3.className}) = LOWER(${className})`
      )
    ).limit(1),
    db.select({ studentIdNumber: students3.studentIdNumber }).from(students3).where((0, import_drizzle_orm4.eq)(students3.schoolId, input.schoolId))
  ]);
  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, input.schoolId);
  const yearDigits = academicYear.slice(-2).padStart(2, "0");
  const existingSet = new Set(
    existingSchoolStudents.map((s) => (s.studentIdNumber || "").trim().toUpperCase()).filter(Boolean)
  );
  let seqNum = getStartingSerialForSchoolYear(
    Array.from(existingSet),
    yearDigits,
    schoolNumericCode,
    existingSchoolStudents.length
  );
  let studentIdNumber = "";
  let collision = true;
  while (collision) {
    seqNum++;
    studentIdNumber = formatGeneratedStudentId(academicYear, schoolNumericCode, seqNum);
    if (existingSet.has(studentIdNumber)) continue;
    const [dup] = await db.select({ id: students3.id }).from(students3).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(students3.schoolId, input.schoolId), ciLike(students3.studentIdNumber, studentIdNumber))).limit(1);
    collision = Boolean(dup);
  }
  return db.transaction(async (tx) => {
    const [newStudent] = await insertReturning(tx, students3, {
      schoolId: input.schoolId,
      studentIdNumber,
      fullName,
      gender,
      dob,
      status: "active"
    });
    const [newEnrollment] = await insertReturning(tx, studentEnrollments3, {
      studentId: newStudent.id,
      schoolId: input.schoolId,
      academicYear,
      gradeLevel,
      className,
      curriculumType: classCurriculum?.curriculumType || null,
      cbcPathway: classCurriculum?.cbcPathway || null,
      promotionStatus: "Pending",
      verificationStatus: "Verified"
    });
    return { student: newStudent, enrollment: newEnrollment };
  });
}
async function importStudentsFromRowsForSchool(schoolId, rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    throw new ServiceValidationError(
      "Import rejected: The uploaded file contains no student records."
    );
  }
  if (rawRows.length > 500) {
    throw new ServiceValidationError("Import rejected: Maximum 500 students per upload batch.");
  }
  const [
    [school],
    configuredGrades,
    configuredClasses,
    classCurricula,
    existingStudents,
    existingEnrollments
  ] = await Promise.all([
    db.select().from(schools3).where((0, import_drizzle_orm4.eq)(schools3.id, schoolId)).limit(1),
    db.select().from(gradeLevels3).where((0, import_drizzle_orm4.eq)(gradeLevels3.schoolId, schoolId)),
    db.select().from(classNames3).where((0, import_drizzle_orm4.eq)(classNames3.schoolId, schoolId)),
    db.select().from(classCurriculumConfigs3).where((0, import_drizzle_orm4.eq)(classCurriculumConfigs3.schoolId, schoolId)),
    db.select({
      id: students3.id,
      fullName: students3.fullName,
      studentIdNumber: students3.studentIdNumber
    }).from(students3).where((0, import_drizzle_orm4.eq)(students3.schoolId, schoolId)),
    db.select({
      studentId: studentEnrollments3.studentId,
      academicYear: studentEnrollments3.academicYear,
      gradeLevel: studentEnrollments3.gradeLevel,
      className: studentEnrollments3.className
    }).from(studentEnrollments3).where((0, import_drizzle_orm4.eq)(studentEnrollments3.schoolId, schoolId))
  ]);
  const curriculumMap = new Map(
    classCurricula.map((c) => [
      `${c.gradeLevel.trim().toLowerCase()}|${c.className.trim().toLowerCase()}`,
      c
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
      (e) => `${studentNameMap.get(e.studentId) ?? ""}|${e.academicYear}|${e.gradeLevel.toLowerCase()}|${e.className.toLowerCase()}`
    )
  );
  const rowErrors = [];
  const seenIdsInBatch = /* @__PURE__ */ new Set();
  const seenRosterKeysInBatch = /* @__PURE__ */ new Set();
  const schoolNumericCode = extractSchoolNumericCode(school?.schoolCode, schoolId);
  const existingIdsList = existingStudents.map((s) => s.studentIdNumber);
  const seqByYear = /* @__PURE__ */ new Map();
  const validated = [];
  rawRows.forEach((raw, idx) => {
    const rowNumber = Number(raw?.rowNumber ?? idx + 2);
    const fullName = String(raw?.fullName ?? "").trim().replace(/\s+/g, " ").toUpperCase();
    const rawGender = String(raw?.gender ?? "").trim().toLowerCase();
    const rawGrade = String(raw?.gradeLevel ?? "").trim();
    const rawClass = String(raw?.className ?? "").trim();
    const academicYear = String(raw?.academicYear ?? "").trim();
    const dob = String(raw?.dob ?? "").trim() || null;
    if (!fullName) {
      rowErrors.push({ rowNumber, message: "Full Name is blank or missing." });
      return;
    }
    let gender = null;
    if (rawGender === "male" || rawGender === "m") gender = "Male";
    else if (rawGender === "female" || rawGender === "f") gender = "Female";
    if (!gender) {
      rowErrors.push({
        rowNumber,
        message: `Invalid gender "${raw?.gender ?? ""}". Use Male or Female.`
      });
      return;
    }
    const canonicalGrade = gradeByLower.get(rawGrade.toLowerCase());
    if (!canonicalGrade) {
      rowErrors.push({
        rowNumber,
        message: `Grade Level "${rawGrade || "(blank)"}" does not match configured school grades.`
      });
      return;
    }
    const canonicalClass = classByLower.get(rawClass.toLowerCase());
    if (!canonicalClass) {
      rowErrors.push({
        rowNumber,
        message: `Class "${rawClass || "(blank)"}" does not match configured school classes.`
      });
      return;
    }
    if (!/^\d{4}$/.test(academicYear) || Number(academicYear) < 2015 || Number(academicYear) > 2040) {
      rowErrors.push({
        rowNumber,
        message: `Academic Year "${academicYear || "(blank)"}" must be a valid 4-digit year.`
      });
      return;
    }
    if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      rowErrors.push({
        rowNumber,
        message: `Date of Birth "${dob}" must follow YYYY-MM-DD format (or leave blank).`
      });
      return;
    }
    const yearDigits = academicYear.slice(-2).padStart(2, "0");
    let seqCounter = seqByYear.get(yearDigits) ?? getStartingSerialForSchoolYear(
      existingIdsList,
      yearDigits,
      schoolNumericCode,
      existingStudents.length
    );
    let finalId = "";
    do {
      seqCounter++;
      finalId = formatGeneratedStudentId(academicYear, schoolNumericCode, seqCounter);
    } while (existingIdSet.has(finalId) || seenIdsInBatch.has(finalId));
    seqByYear.set(yearDigits, seqCounter);
    const rosterKey = `${fullName}|${academicYear}|${canonicalGrade.toLowerCase()}|${canonicalClass.toLowerCase()}`;
    if (existingEnrollmentSet.has(rosterKey) || seenRosterKeysInBatch.has(rosterKey)) {
      rowErrors.push({
        rowNumber,
        message: `${fullName} is already enrolled in ${canonicalGrade} ${canonicalClass} (${academicYear}) or listed twice.`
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
      studentIdNumber: finalId
    });
  });
  if (rowErrors.length > 0) {
    throw new ServiceValidationError(
      `Import rejected: ${rowErrors.length} validation ${rowErrors.length === 1 ? "issue" : "issues"} found. Please fix your Excel sheet and upload again.`,
      400,
      rowErrors.slice(0, 25)
    );
  }
  return db.transaction(async (tx) => {
    const results = [];
    for (const item of validated) {
      const [newStu] = await insertReturning(tx, students3, {
        schoolId,
        studentIdNumber: item.studentIdNumber,
        fullName: item.fullName,
        gender: item.gender,
        dob: item.dob,
        status: "active"
      });
      const classCurr = curriculumMap.get(
        `${item.gradeLevel.trim().toLowerCase()}|${item.className.trim().toLowerCase()}`
      );
      await tx.insert(studentEnrollments3).values({
        studentId: newStu.id,
        schoolId,
        academicYear: item.academicYear,
        gradeLevel: item.gradeLevel,
        className: item.className,
        curriculumType: classCurr?.curriculumType || null,
        cbcPathway: classCurr?.cbcPathway || null,
        promotionStatus: "Pending",
        verificationStatus: "Verified"
      });
      results.push({
        ...newStu,
        gradeLevel: item.gradeLevel,
        className: item.className,
        academicYear: item.academicYear
      });
    }
    return results;
  });
}
async function createSchoolItAccount(input) {
  const fullName = input.fullName.trim().replace(/\s+/g, " ").toUpperCase();
  const phoneNumber = input.phoneNumber.trim();
  const email = input.email ? input.email.trim() : null;
  const gender = (input.gender || "Male").trim() || "Male";
  const roleType = input.roleType === "assistant" ? "assistant" : "primary";
  const rawPassword = (input.password || "").trim();
  if (!fullName || !phoneNumber) {
    throw new ServiceValidationError("Full name and phone number are required.");
  }
  if (rawPassword && rawPassword.length < 6) {
    throw new ServiceValidationError("Password must be at least 6 characters.");
  }
  const existingInSchool = await db.select({
    id: schoolIt3.id,
    phoneNumber: schoolIt3.phoneNumber,
    email: schoolIt3.email
  }).from(schoolIt3).where((0, import_drizzle_orm4.eq)(schoolIt3.schoolId, input.schoolId));
  if (existingInSchool.some((o) => o.phoneNumber.trim() === phoneNumber)) {
    throw new ServiceValidationError(
      `Phone number "${phoneNumber}" is already registered to a School IT account in this school.`,
      409
    );
  }
  if (email && existingInSchool.some((o) => o.email && o.email.trim().toLowerCase() === email.toLowerCase())) {
    throw new ServiceValidationError(
      `Email "${email}" is already registered to a School IT account in this school.`,
      409
    );
  }
  const passwordToHash = rawPassword || "123456";
  const passwordHash = await import_bcryptjs.default.hash(passwordToHash, 10);
  const [created] = await insertReturning(db, schoolIt3, {
    schoolId: input.schoolId,
    fullName,
    email,
    phoneNumber,
    gender,
    roleType,
    isActive: 1,
    passwordHash,
    forcePasswordChange: 1,
    requiresReset: 1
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
    createdAt: created.createdAt
  };
}
async function revokeSchoolItSession(schoolItId) {
  await db.update(users3).set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null }).where((0, import_drizzle_orm4.and)((0, import_drizzle_orm4.eq)(users3.linkedRole, "school_it"), (0, import_drizzle_orm4.eq)(users3.linkedEntityId, schoolItId)));
}

// src/db/seed.ts
var seedPromise = null;
async function ensureSeeded() {
  if (!seedPromise) {
    seedPromise = withDbRetry(() => runSeed()).catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}
async function seedDebsAndDistrictDepth() {
  await db.delete(debsOfficers3).where((0, import_drizzle_orm5.eq)(debsOfficers3.email, "debs.all@edulincore.com"));
  const staffPassHash = await import_bcryptjs2.default.hash("123456", 10);
  await insertIgnore(db, debsOfficers3, [
    {
      fullName: "KALUBA Mwape",
      email: "debs@mansa.edu.zm",
      phoneNumber: "0977800800",
      district: "Mansa",
      province: "Luapula",
      officeTitle: "District Education Board Secretary (DEBS)",
      passwordHash: staffPassHash,
      requiresReset: 0,
      isActive: 1
    }
  ]);
  const [mansaSec] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "Mansa Secondary School")).limit(1);
  if (mansaSec) {
    const existing2025 = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(studentEnrollments3).where((0, import_drizzle_orm5.and)((0, import_drizzle_orm5.eq)(studentEnrollments3.schoolId, mansaSec.id), (0, import_drizzle_orm5.eq)(studentEnrollments3.academicYear, "2025")));
    if (Number(existing2025[0]?.value ?? 0) === 0) {
      const mansaStudents = await db.select().from(students3).where((0, import_drizzle_orm5.eq)(students3.schoolId, mansaSec.id));
      const mansaSubjects = await db.select().from(subjects3).where((0, import_drizzle_orm5.eq)(subjects3.schoolId, mansaSec.id));
      const mansaTeachers = await db.select().from(teachers3).where((0, import_drizzle_orm5.eq)(teachers3.schoolId, mansaSec.id));
      if (mansaStudents.length > 0 && mansaSubjects.length > 0) {
        const enr2025 = await insertReturning(
          db,
          studentEnrollments3,
          mansaStudents.map((s) => ({
            studentId: s.id,
            schoolId: mansaSec.id,
            academicYear: "2025",
            gradeLevel: "Form 2",
            className: "A",
            promotionStatus: "Promoted",
            verificationStatus: "Verified"
          }))
        );
        const tId = mansaTeachers[0]?.id ?? null;
        const histMarks = [];
        enr2025.forEach((enr, sIdx) => {
          mansaSubjects.forEach((sub, subIdx) => {
            const base = Math.max(32, Math.min(89, 54 + (sIdx * 9 + subIdx * 7) % 34 - 6));
            const isAbs = sIdx === 4 && subIdx === 2;
            for (const [aType, offset] of [
              ["Test 1", -4],
              ["Test 2", -1],
              ["End of Term Test", 0]
            ]) {
              histMarks.push({
                schoolId: mansaSec.id,
                enrollmentId: enr.id,
                studentId: enr.studentId,
                studentIdNumber: mansaStudents[sIdx].studentIdNumber,
                teacherId: tId,
                subjectId: sub.id,
                className: "A",
                academicYear: "2025",
                term: "Term 3",
                assessmentType: aType,
                score: isAbs ? 0 : Math.max(15, Math.min(98, base + offset)),
                absent: isAbs ? 1 : 0,
                enteredBy: tId
              });
            }
          });
        });
        if (histMarks.length > 0) {
          await db.insert(marks3).values(histMarks);
        }
      }
    }
  }
  const [existingMatanda] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "Matanda Secondary School")).limit(1);
  if (!existingMatanda) {
    const [secPlan] = await db.select().from(pricingPlans3).where((0, import_drizzle_orm5.eq)(pricingPlans3.planCode, "SEC-TERM")).limit(1);
    const [matanda] = await insertReturning(db, schools3, {
      pricingPlanId: secPlan?.id ?? null,
      schoolName: "Matanda Secondary School",
      schoolCode: "MAT-004",
      schoolLevel: "secondary",
      district: "Mansa",
      province: "Luapula",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0
    });
    await db.insert(headteachers3).values({
      schoolId: matanda.id,
      fullName: "BWALYA Patrick",
      email: "head.matanda@mansa.edu.zm",
      phoneNumber: "0977100400",
      gender: "Male",
      passwordHash: staffPassHash,
      requiresReset: 0,
      mustChangePassword: 0
    });
    await db.insert(schoolIt3).values({
      schoolId: matanda.id,
      fullName: "MWILA Dorcas",
      email: "it.matanda@mansa.edu.zm",
      phoneNumber: "0977200400",
      gender: "Female",
      passwordHash: staffPassHash,
      forcePasswordChange: 0,
      requiresReset: 0
    });
    const [matTeacher] = await insertReturning(db, teachers3, {
      schoolId: matanda.id,
      fullName: "LUBINDA Cephas",
      email: "teacher.matanda@mansa.edu.zm",
      phoneNumber: "0977300400",
      gender: "Male",
      level: "secondary",
      passwordHash: staffPassHash
    });
    await db.insert(gradeLevels3).values([
      { schoolId: matanda.id, gradeName: "Form 1" },
      { schoolId: matanda.id, gradeName: "Form 2" },
      { schoolId: matanda.id, gradeName: "Form 3" }
    ]);
    await db.insert(classNames3).values([
      { schoolId: matanda.id, className: "A" },
      { schoolId: matanda.id, className: "B" }
    ]);
    const matSubjects = await insertReturning(db, subjects3, [
      { schoolId: matanda.id, subjectName: "Mathematics", shortName: "MATH" },
      { schoolId: matanda.id, subjectName: "English Language", shortName: "ENG" },
      { schoolId: matanda.id, subjectName: "Agricultural Science", shortName: "AGRI" },
      { schoolId: matanda.id, subjectName: "Computer Studies", shortName: "COMP" },
      { schoolId: matanda.id, subjectName: "Biology", shortName: "BIO" }
    ]);
    await db.insert(teacherAssignments3).values(
      matSubjects.map((sub) => ({
        schoolId: matanda.id,
        teacherId: matTeacher.id,
        subjectId: sub.id,
        gradeLevel: "Form 3",
        className: "A"
      }))
    );
    const matStudents = await insertReturning(db, students3, [
      { schoolId: matanda.id, studentIdNumber: "2640001", fullName: "MULENGA Joyce", gender: "Female", dob: "2009-03-11", status: "active" },
      { schoolId: matanda.id, studentIdNumber: "2640002", fullName: "NKONDE Peter", gender: "Male", dob: "2009-07-19", status: "active" },
      { schoolId: matanda.id, studentIdNumber: "2640003", fullName: "KANGWA Esther", gender: "Female", dob: "2009-01-25", status: "active" },
      { schoolId: matanda.id, studentIdNumber: "2640004", fullName: "BANDA Joseph", gender: "Male", dob: "2009-05-04", status: "active" },
      { schoolId: matanda.id, studentIdNumber: "2640005", fullName: "CHIPILI Alice", gender: "Female", dob: "2009-10-12", status: "active" }
    ]);
    const matEnr = await insertReturning(
      db,
      studentEnrollments3,
      matStudents.map((s) => ({
        studentId: s.id,
        schoolId: matanda.id,
        academicYear: "2026",
        gradeLevel: "Form 3",
        className: "A",
        promotionStatus: "Pending",
        verificationStatus: "Verified"
      }))
    );
    const matMatrix = [
      [34, 62, 74, 68, 56],
      // Joyce
      [29, 55, 69, 0, 48],
      // Peter (0 = absent COMP)
      [41, 71, 78, 72, 64],
      // Esther
      [26, 48, 63, 0, 38],
      // Joseph (0 = absent COMP)
      [37, 66, 70, 61, 52]
      // Alice
    ];
    const matMarks = [];
    matEnr.forEach((enr, sIdx) => {
      matSubjects.forEach((sub, subIdx) => {
        const val = matMatrix[sIdx][subIdx];
        const isAbs = val === 0;
        matMarks.push({
          schoolId: matanda.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: matStudents[sIdx].studentIdNumber,
          teacherId: matTeacher.id,
          subjectId: sub.id,
          className: "A",
          academicYear: "2026",
          term: "Term 1",
          assessmentType: "Test 1",
          score: isAbs ? 0 : Math.max(12, val - 2),
          absent: isAbs ? 1 : 0,
          enteredBy: matTeacher.id
        });
        if (sub.shortName !== "COMP") {
          matMarks.push({
            schoolId: matanda.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: matStudents[sIdx].studentIdNumber,
            teacherId: matTeacher.id,
            subjectId: sub.id,
            className: "A",
            academicYear: "2026",
            term: "Term 1",
            assessmentType: "End of Term Test",
            score: isAbs ? 0 : val,
            absent: isAbs ? 1 : 0,
            enteredBy: matTeacher.id
          });
        }
      });
    });
    await db.insert(marks3).values(matMarks);
    const [mansaDebs] = await db.select({ id: debsOfficers3.id }).from(debsOfficers3).where((0, import_drizzle_orm5.eq)(debsOfficers3.district, "Mansa")).limit(1);
    if (mansaDebs) {
      await db.insert(debsFollowups3).values({
        debsOfficerId: mansaDebs.id,
        schoolId: matanda.id,
        district: "Mansa",
        academicYear: "2026",
        term: "Term 1",
        category: "poor_subject_performance",
        subjectOrGrade: "Mathematics (Form 3)",
        priority: "critical",
        status: "open",
        notes: "Form 3 Mathematics pass rate fell below 40% in Term 1. Submit departmental remedial action plan."
      });
    }
  }
  await seedPeoAndMultiTermDepth();
  await seedClientDemoSandbox();
}
async function ensureMultiTermMarksForSchool(schoolId, teacherOffset = 0) {
  const [schoolStus, schoolSubs, schoolTeachers, enr2025, enr2026] = await Promise.all([
    db.select().from(students3).where((0, import_drizzle_orm5.eq)(students3.schoolId, schoolId)),
    db.select().from(subjects3).where((0, import_drizzle_orm5.eq)(subjects3.schoolId, schoolId)),
    db.select().from(teachers3).where((0, import_drizzle_orm5.eq)(teachers3.schoolId, schoolId)),
    db.select().from(studentEnrollments3).where((0, import_drizzle_orm5.and)((0, import_drizzle_orm5.eq)(studentEnrollments3.schoolId, schoolId), (0, import_drizzle_orm5.eq)(studentEnrollments3.academicYear, "2025"))),
    db.select().from(studentEnrollments3).where((0, import_drizzle_orm5.and)((0, import_drizzle_orm5.eq)(studentEnrollments3.schoolId, schoolId), (0, import_drizzle_orm5.eq)(studentEnrollments3.academicYear, "2026")))
  ]);
  if (schoolStus.length === 0 || schoolSubs.length === 0) return;
  const studentMap = new Map(schoolStus.map((s) => [s.id, s]));
  const fallbackTeacherId = schoolTeachers[teacherOffset]?.id ?? schoolTeachers[0]?.id ?? null;
  const extraTerms = [
    { year: "2025", term: "Term 1", enrs: enr2025, delta: -6 },
    { year: "2025", term: "Term 2", enrs: enr2025, delta: -3 },
    { year: "2026", term: "Term 2", enrs: enr2026, delta: 4 }
  ];
  for (const cfg of extraTerms) {
    if (cfg.enrs.length === 0) continue;
    const [{ value: existingCnt }] = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(marks3).where(
      (0, import_drizzle_orm5.and)(
        (0, import_drizzle_orm5.eq)(marks3.schoolId, schoolId),
        (0, import_drizzle_orm5.eq)(marks3.academicYear, cfg.year),
        (0, import_drizzle_orm5.eq)(marks3.term, cfg.term)
      )
    );
    if (Number(existingCnt) > 0) continue;
    const rows = [];
    cfg.enrs.forEach((enr, sIdx) => {
      const stu = studentMap.get(enr.studentId);
      if (!stu) return;
      const isGirl = stu.gender.toLowerCase().startsWith("f");
      schoolSubs.forEach((sub, subIdx) => {
        const genderBias = isGirl ? 3 : -1;
        const base = Math.max(
          28,
          Math.min(94, 56 + (sIdx * 11 + subIdx * 7) % 30 + cfg.delta + genderBias)
        );
        const isAbs = sIdx === cfg.enrs.length - 1 && subIdx === 1 && cfg.term === "Term 1";
        for (const [aType, offset] of [
          ["Test 1", -3],
          ["Test 2", 1],
          ["End of Term Test", 0]
        ]) {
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
            enteredBy: fallbackTeacherId
          });
        }
      });
    });
    if (rows.length > 0) {
      await insertIgnore(db, marks3, rows);
    }
  }
}
async function seedPeoAndMultiTermDepth() {
  const staffPassHash = await import_bcryptjs2.default.hash("123456", 10);
  const demoPassHash = await import_bcryptjs2.default.hash("demo123", 10);
  await insertIgnore(db, peoOfficers3, [
    {
      fullName: "MUMBA Musonda",
      email: "peo@luapula.edu.zm",
      phoneNumber: "0977900900",
      province: "Luapula",
      officeTitle: "Provincial Education Officer (PEO)",
      passwordHash: staffPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 0
    },
    {
      fullName: "KASONGO Mutale (Demo PEO)",
      email: "demo.peo@edulincore.com",
      phoneNumber: "0970000050",
      province: "Demo Province",
      officeTitle: "Provincial Education Officer (Demo)",
      passwordHash: demoPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 1
    }
  ]);
  await insertIgnore(db, debsOfficers3, {
    fullName: "CHILUFYA Francis",
    email: "debs@samfya.edu.zm",
    phoneNumber: "0977800810",
    district: "Samfya",
    province: "Luapula",
    officeTitle: "District Education Board Secretary (DEBS)",
    passwordHash: staffPassHash,
    requiresReset: 0,
    isActive: 1,
    isDemo: 0
  });
  await insertIgnore(db, districtAdmins3, [
    {
      fullName: "PHIRI Emmanuel",
      email: "districtadmin@mansa.edu.zm",
      phoneNumber: "0977850850",
      district: "Mansa",
      province: "Luapula",
      officeTitle: "District System Administrator",
      passwordHash: staffPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 0
    },
    {
      fullName: "KABWE Esther",
      email: "districtadmin@samfya.edu.zm",
      phoneNumber: "0977850860",
      district: "Samfya",
      province: "Luapula",
      officeTitle: "District System Administrator",
      passwordHash: staffPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 0
    },
    {
      fullName: "TEMBO Mwila (Demo District Admin)",
      email: "demo.districtadmin@edulincore.com",
      phoneNumber: "0970000040",
      district: "Demo District",
      province: "Demo Province",
      officeTitle: "District System Administrator (Demo)",
      passwordHash: demoPassHash,
      requiresReset: 0,
      isActive: 1,
      isDemo: 1
    }
  ]);
  const [existingSamfya] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "Samfya Day Secondary School")).limit(1);
  if (!existingSamfya) {
    const [secPlan] = await db.select().from(pricingPlans3).where((0, import_drizzle_orm5.eq)(pricingPlans3.planCode, "SEC-TERM")).limit(1);
    const [samfya] = await insertReturning(db, schools3, {
      pricingPlanId: secPlan?.id ?? null,
      schoolName: "Samfya Day Secondary School",
      schoolCode: "SAM-005",
      schoolLevel: "secondary",
      district: "Samfya",
      province: "Luapula",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0
    });
    await db.insert(headteachers3).values({
      schoolId: samfya.id,
      fullName: "MWANSA Josephine",
      email: "head.samfya@luapula.edu.zm",
      phoneNumber: "0977100500",
      gender: "Female",
      passwordHash: staffPassHash
    });
    await db.insert(schoolIt3).values({
      schoolId: samfya.id,
      fullName: "KASUBA Lawrence",
      email: "it.samfya@luapula.edu.zm",
      phoneNumber: "0977200500",
      gender: "Male",
      roleType: "primary",
      passwordHash: staffPassHash
    });
    const [samTeacher] = await insertReturning(db, teachers3, {
      schoolId: samfya.id,
      fullName: "CHISHIMBA Martin",
      email: "teacher.samfya@luapula.edu.zm",
      phoneNumber: "0977300500",
      gender: "Male",
      level: "secondary",
      passwordHash: staffPassHash
    });
    await db.insert(gradeLevels3).values([
      { schoolId: samfya.id, gradeName: "Form 2" },
      { schoolId: samfya.id, gradeName: "Form 3" }
    ]);
    await db.insert(classNames3).values([{ schoolId: samfya.id, className: "A" }]);
    const samSubjects = await insertReturning(db, subjects3, [
      { schoolId: samfya.id, subjectName: "Mathematics", shortName: "MATH" },
      { schoolId: samfya.id, subjectName: "English Language", shortName: "ENG" },
      { schoolId: samfya.id, subjectName: "Biology", shortName: "BIO" },
      { schoolId: samfya.id, subjectName: "Civic Education", shortName: "CIV" }
    ]);
    await db.insert(teacherAssignments3).values(
      samSubjects.map((sub) => ({
        schoolId: samfya.id,
        teacherId: samTeacher.id,
        subjectId: sub.id,
        gradeLevel: "Form 3",
        className: "A"
      }))
    );
    const samStudents = await insertReturning(db, students3, [
      { schoolId: samfya.id, studentIdNumber: "2650001", fullName: "MPUNDU Chileshe", gender: "Female", dob: "2009-02-10", status: "active" },
      { schoolId: samfya.id, studentIdNumber: "2650002", fullName: "CHAMA Derrick", gender: "Male", dob: "2009-04-18", status: "active" },
      { schoolId: samfya.id, studentIdNumber: "2650003", fullName: "MWEWA Sylvia", gender: "Female", dob: "2009-08-27", status: "active" },
      { schoolId: samfya.id, studentIdNumber: "2650004", fullName: "KATONGO Elias", gender: "Male", dob: "2009-11-05", status: "active" }
    ]);
    const enr2026 = await insertReturning(
      db,
      studentEnrollments3,
      samStudents.map((s) => ({
        studentId: s.id,
        schoolId: samfya.id,
        academicYear: "2026",
        gradeLevel: "Form 3",
        className: "A",
        promotionStatus: "Pending",
        verificationStatus: "Verified"
      }))
    );
    const enr2025 = await insertReturning(
      db,
      studentEnrollments3,
      samStudents.map((s) => ({
        studentId: s.id,
        schoolId: samfya.id,
        academicYear: "2025",
        gradeLevel: "Form 2",
        className: "A",
        promotionStatus: "Promoted",
        verificationStatus: "Verified"
      }))
    );
    const samMarks = [];
    const scores2026 = [
      [58, 70, 66, 74],
      [44, 52, 48, 56],
      [62, 74, 71, 79],
      [35, 48, 41, 52]
    ];
    enr2026.forEach((enr, sIdx) => {
      samSubjects.forEach((sub, subIdx) => {
        const val = scores2026[sIdx][subIdx];
        for (const [term, tDelta] of [
          ["Term 1", 0],
          ["Term 2", 4]
        ]) {
          for (const [aType, aOff] of [
            ["Test 1", -2],
            ["Test 2", 1],
            ["End of Term Test", 0]
          ]) {
            samMarks.push({
              schoolId: samfya.id,
              enrollmentId: enr.id,
              studentId: enr.studentId,
              studentIdNumber: samStudents[sIdx].studentIdNumber,
              teacherId: samTeacher.id,
              subjectId: sub.id,
              className: "A",
              academicYear: "2026",
              term,
              assessmentType: aType,
              score: Math.max(15, Math.min(98, val + tDelta + aOff)),
              absent: 0,
              enteredBy: samTeacher.id
            });
          }
        }
      });
    });
    enr2025.forEach((enr, sIdx) => {
      samSubjects.forEach((sub, subIdx) => {
        const val = Math.max(25, scores2026[sIdx][subIdx] - 7);
        for (const [term, tDelta] of [
          ["Term 1", -3],
          ["Term 2", 0],
          ["Term 3", 3]
        ]) {
          for (const [aType, aOff] of [
            ["Test 1", -2],
            ["End of Term Test", 0]
          ]) {
            samMarks.push({
              schoolId: samfya.id,
              enrollmentId: enr.id,
              studentId: enr.studentId,
              studentIdNumber: samStudents[sIdx].studentIdNumber,
              teacherId: samTeacher.id,
              subjectId: sub.id,
              className: "A",
              academicYear: "2025",
              term,
              assessmentType: aType,
              score: Math.max(15, Math.min(96, val + tDelta + aOff)),
              absent: 0,
              enteredBy: samTeacher.id
            });
          }
        }
      });
    });
    if (samMarks.length > 0) {
      await db.insert(marks3).values(samMarks);
    }
  }
  const [mansaSec] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "Mansa Secondary School")).limit(1);
  if (mansaSec) {
    await ensureMultiTermMarksForSchool(mansaSec.id);
  }
  const [luapulaPeo] = await db.select().from(peoOfficers3).where((0, import_drizzle_orm5.eq)(peoOfficers3.email, "peo@luapula.edu.zm")).limit(1);
  if (luapulaPeo) {
    const [{ value: dirCount }] = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(peoDirectives3).where((0, import_drizzle_orm5.eq)(peoDirectives3.province, "Luapula"));
    if (Number(dirCount) === 0) {
      await db.insert(peoDirectives3).values([
        {
          peoOfficerId: luapulaPeo.id,
          province: "Luapula",
          targetDistrict: "Mansa",
          academicYear: "2026",
          term: "Term 1",
          category: "subject_remediation",
          title: "Provincial STEM & Mathematics Remedial Standard",
          priority: "critical",
          status: "issued",
          directiveText: "District DEBS office to audit Form 3 Mathematics pass rates across Mansa schools and institute weekly remedial clinics where pass rates trail 55%.",
          dueDate: "2026-05-15"
        },
        {
          peoOfficerId: luapulaPeo.id,
          province: "Luapula",
          targetDistrict: "Samfya",
          academicYear: "2026",
          term: "Term 1",
          category: "assessment_compliance",
          title: "Full Assessment Cycle Submission Audit",
          priority: "high",
          status: "acknowledged",
          directiveText: "Verify Test 1, Test 2, and End of Term Test entries are 100% consolidated before provincial grade-book closure.",
          responseText: "DEBS Samfya reviewing subject teacher compliance across rural campuses.",
          dueDate: "2026-05-20"
        }
      ]);
    }
  }
}
async function seedClientDemoSandbox() {
  const demoPassHash = await import_bcryptjs2.default.hash("demo123", 10);
  await insertIgnore(db, debsOfficers3, {
    fullName: "CHISHIMBA Evelyn (Demo DEBS)",
    email: "demo.debs@edulincore.com",
    phoneNumber: "0970000100",
    district: "Demo District",
    province: "Demo Province",
    officeTitle: "District Education Board Secretary (Demo)",
    passwordHash: demoPassHash,
    requiresReset: 0,
    isActive: 1,
    isDemo: 1
  });
  const [demoDebs] = await db.select({ id: debsOfficers3.id }).from(debsOfficers3).where((0, import_drizzle_orm5.eq)(debsOfficers3.email, "demo.debs@edulincore.com")).limit(1);
  const [combPlan] = await db.select().from(pricingPlans3).where((0, import_drizzle_orm5.eq)(pricingPlans3.planCode, "COMB-ANNUAL")).limit(1);
  const [priPlan] = await db.select().from(pricingPlans3).where((0, import_drizzle_orm5.eq)(pricingPlans3.planCode, "PRI-TERM")).limit(1);
  const [existingDemoComb] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "EduLinCore Demo Combined School")).limit(1);
  if (!existingDemoComb) {
    const [demoSchool] = await insertReturning(db, schools3, {
      pricingPlanId: combPlan?.id ?? null,
      schoolName: "EduLinCore Demo Combined School",
      schoolCode: "DEMO-SCH-01",
      schoolLevel: "combined",
      district: "Demo District",
      province: "Demo Province",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0,
      isDemo: 1
    });
    await db.insert(headteachers3).values({
      schoolId: demoSchool.id,
      fullName: "MWANSA Rodgers (Demo Head)",
      email: "demo.head@edulincore.com",
      phoneNumber: "0970000201",
      gender: "Male",
      passwordHash: demoPassHash,
      requiresReset: 0,
      mustChangePassword: 0
    });
    await db.insert(schoolIt3).values([
      {
        schoolId: demoSchool.id,
        fullName: "CHANDA Naomi (Demo IT)",
        email: "demo.it@edulincore.com",
        phoneNumber: "0970000202",
        gender: "Female",
        roleType: "primary",
        isActive: 1,
        passwordHash: demoPassHash,
        forcePasswordChange: 0,
        requiresReset: 0
      },
      {
        schoolId: demoSchool.id,
        fullName: "KUNDA Patrick (Demo Asst. IT)",
        email: "demo.assistant@edulincore.com",
        phoneNumber: "0970000203",
        gender: "Male",
        roleType: "assistant",
        isActive: 1,
        passwordHash: demoPassHash,
        forcePasswordChange: 0,
        requiresReset: 0
      }
    ]);
    const demoTeachers = await insertReturning(db, teachers3, [
      {
        schoolId: demoSchool.id,
        fullName: "MULENGA Joseph (Demo Teacher)",
        email: "demo.teacher@edulincore.com",
        phoneNumber: "0970000204",
        gender: "Male",
        level: "secondary",
        passwordHash: demoPassHash
      },
      {
        schoolId: demoSchool.id,
        fullName: "BANDA Martha (Demo Primary)",
        email: "demo.teacher.primary@edulincore.com",
        phoneNumber: "0970000205",
        gender: "Female",
        level: "primary",
        passwordHash: demoPassHash
      }
    ]);
    await db.insert(gradeLevels3).values([
      { schoolId: demoSchool.id, gradeName: "Grade 7" },
      { schoolId: demoSchool.id, gradeName: "Form 1" },
      { schoolId: demoSchool.id, gradeName: "Form 2" },
      { schoolId: demoSchool.id, gradeName: "Form 3" }
    ]);
    await db.insert(classNames3).values([
      { schoolId: demoSchool.id, className: "A" },
      { schoolId: demoSchool.id, className: "B" }
    ]);
    const demoSubs = await insertReturning(db, subjects3, [
      { schoolId: demoSchool.id, subjectName: "Mathematics", shortName: "MATH" },
      { schoolId: demoSchool.id, subjectName: "English Language", shortName: "ENG" },
      { schoolId: demoSchool.id, subjectName: "Biology", shortName: "BIO" },
      { schoolId: demoSchool.id, subjectName: "Chemistry", shortName: "CHEM" },
      { schoolId: demoSchool.id, subjectName: "Physics", shortName: "PHY" },
      { schoolId: demoSchool.id, subjectName: "Civic Education", shortName: "CIV" },
      { schoolId: demoSchool.id, subjectName: "Integrated Science", shortName: "SCI" }
    ]);
    const secSubList = demoSubs.slice(0, 6);
    const priSubList = [demoSubs[0], demoSubs[1], demoSubs[6]];
    await db.insert(teacherAssignments3).values([
      ...secSubList.map((sub) => ({
        schoolId: demoSchool.id,
        teacherId: demoTeachers[0].id,
        subjectId: sub.id,
        gradeLevel: "Form 3",
        className: "A"
      })),
      ...priSubList.map((sub) => ({
        schoolId: demoSchool.id,
        teacherId: demoTeachers[1].id,
        subjectId: sub.id,
        gradeLevel: "Grade 7",
        className: "A"
      }))
    ]);
    const demoSecStudents = await insertReturning(db, students3, [
      { schoolId: demoSchool.id, studentIdNumber: "2610001", fullName: "MWANZA Faith", gender: "Female", dob: "2009-02-14", status: "active" },
      { schoolId: demoSchool.id, studentIdNumber: "2610002", fullName: "BANDA Kelvin", gender: "Male", dob: "2009-06-21", status: "active" },
      { schoolId: demoSchool.id, studentIdNumber: "2610003", fullName: "PHIRI Esther", gender: "Female", dob: "2009-09-03", status: "active" },
      { schoolId: demoSchool.id, studentIdNumber: "2610004", fullName: "LUNGU Brian", gender: "Male", dob: "2009-04-18", status: "active" },
      { schoolId: demoSchool.id, studentIdNumber: "2610005", fullName: "CHANDA Grace", gender: "Female", dob: "2009-11-27", status: "active" },
      { schoolId: demoSchool.id, studentIdNumber: "2610006", fullName: "TEMBO David", gender: "Male", dob: "2009-01-12", status: "active" }
    ]);
    const demoPriStudents = await insertReturning(db, students3, [
      { schoolId: demoSchool.id, studentIdNumber: "2610007", fullName: "MUMBA Ruth", gender: "Female", dob: "2014-05-09", status: "active" },
      { schoolId: demoSchool.id, studentIdNumber: "2610008", fullName: "SIKAZWE John", gender: "Male", dob: "2014-08-17", status: "active" }
    ]);
    const [demoParent] = await insertReturning(db, parents3, {
      schoolId: demoSchool.id,
      fullName: "MWANZA Clara (Demo Parent)",
      email: "demo.parent@edulincore.com",
      phoneNumber: "0970000206",
      relationship: "Mother",
      passwordHash: demoPassHash
    });
    if (demoParent && demoSecStudents[0]) {
      await db.insert(parentStudents3).values({
        schoolId: demoSchool.id,
        parentId: demoParent.id,
        studentId: demoSecStudents[0].id
      });
    }
    const enrSec2026 = await insertReturning(
      db,
      studentEnrollments3,
      demoSecStudents.map((s) => ({
        studentId: s.id,
        schoolId: demoSchool.id,
        academicYear: "2026",
        gradeLevel: "Form 3",
        className: "A",
        promotionStatus: "Pending",
        verificationStatus: "Verified"
      }))
    );
    const enrSec2025 = await insertReturning(
      db,
      studentEnrollments3,
      demoSecStudents.map((s) => ({
        studentId: s.id,
        schoolId: demoSchool.id,
        academicYear: "2025",
        gradeLevel: "Form 2",
        className: "A",
        promotionStatus: "Promoted",
        verificationStatus: "Verified"
      }))
    );
    const enrPri2026 = await insertReturning(
      db,
      studentEnrollments3,
      demoPriStudents.map((s) => ({
        studentId: s.id,
        schoolId: demoSchool.id,
        academicYear: "2026",
        gradeLevel: "Grade 7",
        className: "A",
        promotionStatus: "Pending",
        verificationStatus: "Verified"
      }))
    );
    const demoMatrix = [
      [84, 79, 88, 76, 81, 86],
      // Faith
      [73, 68, 75, 65, 71, 74],
      // Kelvin
      [91, 87, 92, 83, 89, 90],
      // Esther
      [48, 53, 45, 42, 0, 56],
      // Brian (absent Physics)
      [67, 72, 70, 62, 66, 71],
      // Grace
      [55, 60, 58, 51, 54, 62]
      // David
    ];
    const demoMarkRows = [];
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
          className: "A",
          academicYear: "2026",
          term: "Term 1",
          assessmentType: "Test 1",
          score: isAbs ? 0 : Math.max(15, base - 3),
          absent: isAbs ? 1 : 0,
          enteredBy: demoTeachers[0].id
        });
        if (sIdx < 4) {
          demoMarkRows.push({
            schoolId: demoSchool.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: demoSecStudents[sIdx].studentIdNumber,
            teacherId: demoTeachers[0].id,
            subjectId: sub.id,
            className: "A",
            academicYear: "2026",
            term: "Term 1",
            assessmentType: "Test 2",
            score: isAbs ? 0 : Math.min(99, base + 2),
            absent: isAbs ? 1 : 0,
            enteredBy: demoTeachers[0].id
          });
        }
        demoMarkRows.push({
          schoolId: demoSchool.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: demoSecStudents[sIdx].studentIdNumber,
          teacherId: demoTeachers[0].id,
          subjectId: sub.id,
          className: "A",
          academicYear: "2026",
          term: "Term 1",
          assessmentType: "End of Term Test",
          score: isAbs ? 0 : base,
          absent: isAbs ? 1 : 0,
          enteredBy: demoTeachers[0].id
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
          className: "A",
          academicYear: "2025",
          term: "Term 3",
          assessmentType: "End of Term Test",
          score: isAbs ? 0 : base,
          absent: isAbs ? 1 : 0,
          enteredBy: demoTeachers[0].id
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
            className: "A",
            academicYear: "2026",
            term: "Term 1",
            assessmentType: "Test 1",
            score: Math.min(96, score - 2),
            absent: 0,
            enteredBy: demoTeachers[1].id
          },
          {
            schoolId: demoSchool.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: demoPriStudents[sIdx].studentIdNumber,
            teacherId: demoTeachers[1].id,
            subjectId: sub.id,
            className: "A",
            academicYear: "2026",
            term: "Term 1",
            assessmentType: "End of Term Test",
            score: Math.min(98, score),
            absent: 0,
            enteredBy: demoTeachers[1].id
          }
        );
      });
    });
    await db.insert(marks3).values(demoMarkRows);
  }
  const [existingDemoPri] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "EduLinCore Demo Primary School")).limit(1);
  if (!existingDemoPri) {
    const [priDemoSchool] = await insertReturning(db, schools3, {
      pricingPlanId: priPlan?.id ?? null,
      schoolName: "EduLinCore Demo Primary School",
      schoolCode: "DEMO-PRI-02",
      schoolLevel: "primary",
      district: "Demo District",
      province: "Demo Province",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0,
      isDemo: 1
    });
    await db.insert(headteachers3).values({
      schoolId: priDemoSchool.id,
      fullName: "SIMWINGA Esther (Demo Primary Head)",
      email: "demo.head.primary@edulincore.com",
      phoneNumber: "0970000301",
      gender: "Female",
      passwordHash: demoPassHash,
      requiresReset: 0,
      mustChangePassword: 0
    });
    await db.insert(schoolIt3).values({
      schoolId: priDemoSchool.id,
      fullName: "ZULU Aaron (Demo Senior School IT)",
      email: "demo.it.primary@edulincore.com",
      phoneNumber: "0970000302",
      gender: "Male",
      roleType: "primary",
      isActive: 1,
      passwordHash: demoPassHash,
      forcePasswordChange: 0,
      requiresReset: 0
    });
    const [priTeacher] = await insertReturning(db, teachers3, {
      schoolId: priDemoSchool.id,
      fullName: "MBEWE Joyce (Demo Primary Teacher)",
      email: "demo.teacher.pri2@edulincore.com",
      phoneNumber: "0970000303",
      gender: "Female",
      level: "primary",
      passwordHash: demoPassHash
    });
    await db.insert(gradeLevels3).values([
      { schoolId: priDemoSchool.id, gradeName: "Grade 6" },
      { schoolId: priDemoSchool.id, gradeName: "Grade 7" }
    ]);
    await db.insert(classNames3).values([{ schoolId: priDemoSchool.id, className: "A" }]);
    const priSubs = await insertReturning(db, subjects3, [
      { schoolId: priDemoSchool.id, subjectName: "Mathematics", shortName: "MATH" },
      { schoolId: priDemoSchool.id, subjectName: "English", shortName: "ENG" },
      { schoolId: priDemoSchool.id, subjectName: "Integrated Science", shortName: "SCI" }
    ]);
    await db.insert(teacherAssignments3).values(
      priSubs.map((sub) => ({
        schoolId: priDemoSchool.id,
        teacherId: priTeacher.id,
        subjectId: sub.id,
        gradeLevel: "Grade 7",
        className: "A"
      }))
    );
    const priStus = await insertReturning(db, students3, [
      { schoolId: priDemoSchool.id, studentIdNumber: "2620001", fullName: "NKONDE Charity", gender: "Female", dob: "2014-03-11", status: "active" },
      { schoolId: priDemoSchool.id, studentIdNumber: "2620002", fullName: "KANGWA Moses", gender: "Male", dob: "2014-07-04", status: "active" },
      { schoolId: priDemoSchool.id, studentIdNumber: "2620003", fullName: "KALUBA Brenda", gender: "Female", dob: "2014-09-19", status: "active" },
      { schoolId: priDemoSchool.id, studentIdNumber: "2620004", fullName: "CHIPILI Martin", gender: "Male", dob: "2014-01-25", status: "active" }
    ]);
    const priEnrs = await insertReturning(
      db,
      studentEnrollments3,
      priStus.map((s) => ({
        studentId: s.id,
        schoolId: priDemoSchool.id,
        academicYear: "2026",
        gradeLevel: "Grade 7",
        className: "A",
        promotionStatus: "Pending",
        verificationStatus: "Verified"
      }))
    );
    const priScores = [
      [38, 64, 59],
      [32, 52, 0],
      [44, 71, 68],
      [29, 49, 44]
    ];
    const priMarks = [];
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
          className: "A",
          academicYear: "2026",
          term: "Term 1",
          assessmentType: "End of Term Test",
          score: val,
          absent: isAbs ? 1 : 0,
          enteredBy: priTeacher.id
        });
      });
    });
    await db.insert(marks3).values(priMarks);
    if (demoDebs) {
      await db.insert(debsFollowups3).values({
        debsOfficerId: demoDebs.id,
        schoolId: priDemoSchool.id,
        district: "Demo District",
        academicYear: "2026",
        term: "Term 1",
        category: "poor_subject_performance",
        subjectOrGrade: "Mathematics (Grade 7)",
        priority: "high",
        status: "open",
        notes: "Demo sample alert: Grade 7 Mathematics pass rate requires remedial review."
      });
    }
  }
  const [demoComb] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "EduLinCore Demo Combined School")).limit(1);
  if (demoComb) {
    await ensureMultiTermMarksForSchool(demoComb.id);
  }
  await insertIgnore(db, debsOfficers3, {
    fullName: "MWAPE Kelvin (Demo North DEBS)",
    email: "demo.debs.north@edulincore.com",
    phoneNumber: "0970000105",
    district: "Northern Demo District",
    province: "Demo Province",
    officeTitle: "District Education Board Secretary (Demo)",
    passwordHash: demoPassHash,
    requiresReset: 0,
    isActive: 1,
    isDemo: 1
  });
  const [existingDemoNorth] = await db.select().from(schools3).where((0, import_drizzle_orm5.eq)(schools3.schoolName, "EduLinCore Demo Rural Secondary")).limit(1);
  if (!existingDemoNorth) {
    const [northSchool] = await insertReturning(db, schools3, {
      pricingPlanId: combPlan?.id ?? null,
      schoolName: "EduLinCore Demo Rural Secondary",
      schoolCode: "DEMO-RUR-03",
      schoolLevel: "secondary",
      district: "Northern Demo District",
      province: "Demo Province",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0,
      isDemo: 1
    });
    await db.insert(headteachers3).values({
      schoolId: northSchool.id,
      fullName: "LUNGU Grace (Demo Rural Head)",
      email: "demo.head.rural@edulincore.com",
      phoneNumber: "0970000401",
      gender: "Female",
      passwordHash: demoPassHash
    });
    await db.insert(schoolIt3).values({
      schoolId: northSchool.id,
      fullName: "PHIRI Isaac (Demo Rural Senior IT)",
      email: "demo.it.rural@edulincore.com",
      phoneNumber: "0970000402",
      gender: "Male",
      roleType: "primary",
      passwordHash: demoPassHash
    });
    const [northTeacher] = await insertReturning(db, teachers3, {
      schoolId: northSchool.id,
      fullName: "KABWE Martha (Demo Rural Teacher)",
      email: "demo.teacher.rural@edulincore.com",
      phoneNumber: "0970000403",
      gender: "Female",
      level: "secondary",
      passwordHash: demoPassHash
    });
    await db.insert(gradeLevels3).values([
      { schoolId: northSchool.id, gradeName: "Form 2" },
      { schoolId: northSchool.id, gradeName: "Form 3" }
    ]);
    await db.insert(classNames3).values([{ schoolId: northSchool.id, className: "A" }]);
    const northSubs = await insertReturning(db, subjects3, [
      { schoolId: northSchool.id, subjectName: "Mathematics", shortName: "MATH" },
      { schoolId: northSchool.id, subjectName: "English Language", shortName: "ENG" },
      { schoolId: northSchool.id, subjectName: "Biology", shortName: "BIO" },
      { schoolId: northSchool.id, subjectName: "Physics", shortName: "PHY" }
    ]);
    await db.insert(teacherAssignments3).values(
      northSubs.map((sub) => ({
        schoolId: northSchool.id,
        teacherId: northTeacher.id,
        subjectId: sub.id,
        gradeLevel: "Form 3",
        className: "A"
      }))
    );
    const northStus = await insertReturning(db, students3, [
      { schoolId: northSchool.id, studentIdNumber: "2630001", fullName: "MULENGA Ruth", gender: "Female", dob: "2009-01-19", status: "active" },
      { schoolId: northSchool.id, studentIdNumber: "2630002", fullName: "BWALYA Samson", gender: "Male", dob: "2009-05-12", status: "active" },
      { schoolId: northSchool.id, studentIdNumber: "2630003", fullName: "CHANDA Lydia", gender: "Female", dob: "2009-07-08", status: "active" },
      { schoolId: northSchool.id, studentIdNumber: "2630004", fullName: "MWILA Patrick", gender: "Male", dob: "2009-10-22", status: "active" }
    ]);
    const enr2026 = await insertReturning(
      db,
      studentEnrollments3,
      northStus.map((s) => ({
        studentId: s.id,
        schoolId: northSchool.id,
        academicYear: "2026",
        gradeLevel: "Form 3",
        className: "A",
        promotionStatus: "Pending",
        verificationStatus: "Verified"
      }))
    );
    const enr2025 = await insertReturning(
      db,
      studentEnrollments3,
      northStus.map((s) => ({
        studentId: s.id,
        schoolId: northSchool.id,
        academicYear: "2025",
        gradeLevel: "Form 2",
        className: "A",
        promotionStatus: "Promoted",
        verificationStatus: "Verified"
      }))
    );
    const baseMatrix = [
      [51, 65, 62, 54],
      [42, 55, 50, 0],
      [58, 72, 68, 61],
      [38, 49, 44, 36]
    ];
    const northMarks = [];
    enr2026.forEach((enr, sIdx) => {
      northSubs.forEach((sub, subIdx) => {
        const val = baseMatrix[sIdx][subIdx];
        const isAbs = val === 0;
        for (const [term, delta] of [
          ["Term 1", 0],
          ["Term 2", 3]
        ]) {
          for (const [aType, aOff] of [
            ["Test 1", -2],
            ["End of Term Test", 0]
          ]) {
            northMarks.push({
              schoolId: northSchool.id,
              enrollmentId: enr.id,
              studentId: enr.studentId,
              studentIdNumber: northStus[sIdx].studentIdNumber,
              teacherId: northTeacher.id,
              subjectId: sub.id,
              className: "A",
              academicYear: "2026",
              term,
              assessmentType: aType,
              score: isAbs ? 0 : Math.max(15, Math.min(98, val + delta + aOff)),
              absent: isAbs ? 1 : 0,
              enteredBy: northTeacher.id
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
          ["Term 1", -5],
          ["Term 2", -3],
          ["Term 3", -1]
        ]) {
          northMarks.push({
            schoolId: northSchool.id,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            studentIdNumber: northStus[sIdx].studentIdNumber,
            teacherId: northTeacher.id,
            subjectId: sub.id,
            className: "A",
            academicYear: "2025",
            term,
            assessmentType: "End of Term Test",
            score: isAbs ? 0 : Math.max(15, Math.min(96, val + delta)),
            absent: isAbs ? 1 : 0,
            enteredBy: northTeacher.id
          });
        }
      });
    });
    if (northMarks.length > 0) {
      await db.insert(marks3).values(northMarks);
    }
  }
  const [demoPeo] = await db.select().from(peoOfficers3).where((0, import_drizzle_orm5.eq)(peoOfficers3.email, "demo.peo@edulincore.com")).limit(1);
  if (demoPeo) {
    const [{ value: demoDirCount }] = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(peoDirectives3).where((0, import_drizzle_orm5.eq)(peoDirectives3.province, "Demo Province"));
    if (Number(demoDirCount) === 0) {
      await db.insert(peoDirectives3).values([
        {
          peoOfficerId: demoPeo.id,
          province: "Demo Province",
          targetDistrict: "Northern Demo District",
          academicYear: "2026",
          term: "Term 1",
          category: "gender_equity",
          title: "Provincial Boys STEM Attendance & Physics Remediation",
          priority: "high",
          status: "issued",
          directiveText: "Northern Demo District DEBS to monitor male learner Physics attendance and institute peer mentoring for borderline Form 3 candidates.",
          dueDate: "2026-05-30"
        },
        {
          peoOfficerId: demoPeo.id,
          province: "Demo Province",
          targetDistrict: "Demo District",
          academicYear: "2026",
          term: "Term 1",
          category: "subject_remediation",
          title: "Primary Mathematics Numeracy Intervention",
          priority: "critical",
          status: "acknowledged",
          directiveText: "Demo District DEBS to enforce weekly numeracy diagnostic checks for Grade 7 learners at EduLinCore Demo Primary School.",
          responseText: "District Education Standards Officer assigned to verify weekly remediation logs.",
          dueDate: "2026-05-18"
        }
      ]);
    }
  }
  const allSchoolsForIdSync = await db.select().from(schools3);
  const schoolCodeMap = new Map(
    allSchoolsForIdSync.map((s) => [s.id, extractSchoolNumericCode(s.schoolCode, s.id)])
  );
  const allStudentsForIdSync = await db.select().from(students3);
  const usedIdsBySchool = /* @__PURE__ */ new Map();
  for (const stu of allStudentsForIdSync) {
    const set = usedIdsBySchool.get(stu.schoolId) ?? /* @__PURE__ */ new Set();
    set.add(stu.studentIdNumber.trim().toUpperCase());
    usedIdsBySchool.set(stu.schoolId, set);
  }
  for (const stu of allStudentsForIdSync) {
    const legacyMatch = stu.studentIdNumber.trim().match(/^[A-Z]+-(\d{4})-(\d+)$/i);
    if (!legacyMatch) continue;
    const yr = legacyMatch[1];
    let serial2 = parseInt(legacyMatch[2], 10);
    const schoolNumCode = schoolCodeMap.get(stu.schoolId) ?? String(stu.schoolId);
    const usedSet = usedIdsBySchool.get(stu.schoolId) ?? /* @__PURE__ */ new Set();
    let candidate = formatGeneratedStudentId(yr, schoolNumCode, serial2);
    while (usedSet.has(candidate)) {
      serial2++;
      candidate = formatGeneratedStudentId(yr, schoolNumCode, serial2);
    }
    usedSet.add(candidate);
    usedIdsBySchool.set(stu.schoolId, usedSet);
    await db.update(students3).set({ studentIdNumber: candidate }).where((0, import_drizzle_orm5.eq)(students3.id, stu.id));
    await db.update(marks3).set({ studentIdNumber: candidate }).where((0, import_drizzle_orm5.eq)(marks3.studentId, stu.id));
  }
}
async function seedZambiaDistricts() {
  const [{ value: existingDistrictCount }] = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(zambiaDistricts3);
  if (Number(existingDistrictCount ?? 0) > 0) return;
  const seedRows = [];
  for (const group of ZAMBIA_PROVINCES_AND_DISTRICTS) {
    for (const districtName of group.districts) {
      seedRows.push({ province: group.province, districtName, isCustom: 0 });
    }
  }
  if (seedRows.length > 0) {
    await insertIgnore(db, zambiaDistricts3, seedRows);
  }
}
async function runSeed() {
  await ensureSchemaReady();
  await seedZambiaDistricts();
  const existingPlans = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(pricingPlans3);
  const existingSchools = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(schools3);
  const existingAdmins = await db.select({ value: (0, import_drizzle_orm5.count)() }).from(admins3);
  if (Number(existingPlans[0]?.value ?? 0) > 0 && Number(existingSchools[0]?.value ?? 0) > 0 && Number(existingAdmins[0]?.value ?? 0) > 0) {
    await seedDebsAndDistrictDepth();
    return;
  }
  const adminPassHash = await import_bcryptjs2.default.hash("admin123", 10);
  const staffPassHash = await import_bcryptjs2.default.hash("123456", 10);
  if (Number(existingAdmins[0]?.value ?? 0) === 0) {
    await insertIgnore(db, admins3, {
      fullName: "Mulundu Minarm",
      email: "admin@edulincore.com",
      phoneNumber: "0977323918",
      passwordHash: adminPassHash,
      roleLabel: "Super Administrator",
      requiresReset: 0,
      isDefaultSeeded: 1,
      setupCompleted: 0
    });
  }
  let planSecondaryId = 1;
  let planPrimaryId = 2;
  if (Number(existingPlans[0]?.value ?? 0) === 0) {
    const insertedPlans = await insertReturning(db, pricingPlans3, [
      {
        planName: "Primary School Termly",
        planCode: "PRI-TERM",
        price: 450,
        billingPeriod: "term",
        extraMonths: 0,
        description: "Full primary school marks, report cards, and class analytics.",
        isActive: 1,
        sortOrder: 1
      },
      {
        planName: "Secondary School Termly",
        planCode: "SEC-TERM",
        price: 850,
        billingPeriod: "term",
        extraMonths: 0,
        description: "Complete secondary grading, Best-6 aggregate, score sheets & analytics.",
        isActive: 1,
        sortOrder: 2
      },
      {
        planName: "Combined Institution Annual",
        planCode: "COMB-ANNUAL",
        price: 2800,
        billingPeriod: "annual",
        extraMonths: 1,
        description: "Unified primary + secondary campus license with priority support.",
        isActive: 1,
        sortOrder: 3
      }
    ]);
    planPrimaryId = insertedPlans[0]?.id ?? 1;
    planSecondaryId = insertedPlans[1]?.id ?? 2;
  } else {
    const allPlans = await db.select().from(pricingPlans3);
    planPrimaryId = allPlans[0]?.id ?? 1;
    planSecondaryId = allPlans[1]?.id ?? allPlans[0]?.id ?? 1;
  }
  if (Number(existingSchools[0]?.value ?? 0) > 0) {
    await seedDebsAndDistrictDepth();
    return;
  }
  const insertedSchools = await insertReturning(db, schools3, [
    {
      pricingPlanId: planSecondaryId,
      schoolName: "Mansa Secondary School",
      schoolCode: "MSS-001",
      schoolLevel: "secondary",
      district: "Mansa",
      province: "Luapula",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0
    },
    {
      pricingPlanId: planPrimaryId,
      schoolName: "Mansa Basic School",
      schoolCode: "MBS-002",
      schoolLevel: "primary",
      district: "Mansa",
      province: "Luapula",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0
    },
    {
      pricingPlanId: planSecondaryId,
      schoolName: "Batoka Day Secondary School",
      schoolCode: "BDS-003",
      schoolLevel: "secondary",
      district: "Choma",
      province: "Southern",
      classNamingSystem: "Alphabetical",
      classNamingType: "Letters",
      gradeSetupDone: 1,
      isDeleted: 0,
      isSuspended: 0
    }
  ]);
  const secSchool = insertedSchools[0];
  const priSchool = insertedSchools[1];
  await db.insert(headteachers3).values([
    {
      schoolId: secSchool.id,
      fullName: "MWANSA Bwalya",
      email: "head@mansa.edu.zm",
      phoneNumber: "0977100100",
      gender: "Male",
      passwordHash: staffPassHash,
      requiresReset: 0,
      mustChangePassword: 0
    },
    {
      schoolId: priSchool.id,
      fullName: "CHILUFYA Martha",
      email: "head.primary@mansa.edu.zm",
      phoneNumber: "0977100101",
      gender: "Female",
      passwordHash: staffPassHash,
      requiresReset: 0,
      mustChangePassword: 0
    }
  ]);
  await db.insert(schoolIt3).values([
    {
      schoolId: secSchool.id,
      fullName: "MULENGA Chanda",
      email: "it@mansa.edu.zm",
      phoneNumber: "0977200200",
      gender: "Male",
      passwordHash: staffPassHash,
      forcePasswordChange: 0,
      requiresReset: 0
    },
    {
      schoolId: priSchool.id,
      fullName: "BANDA Sylvia",
      email: "it.primary@mansa.edu.zm",
      phoneNumber: "0977200201",
      gender: "Female",
      passwordHash: staffPassHash,
      forcePasswordChange: 0,
      requiresReset: 0
    }
  ]);
  const secTeachers = await insertReturning(db, teachers3, [
    {
      schoolId: secSchool.id,
      fullName: "MUTALE Kelvin",
      email: "teacher@mansa.edu.zm",
      phoneNumber: "0977300300",
      gender: "Male",
      level: "secondary",
      passwordHash: staffPassHash
    },
    {
      schoolId: secSchool.id,
      fullName: "PHIRI Grace",
      email: "phiri@mansa.edu.zm",
      phoneNumber: "0977400400",
      gender: "Female",
      level: "secondary",
      passwordHash: staffPassHash
    },
    {
      schoolId: priSchool.id,
      fullName: "TEMBO Moses",
      email: "teacher.primary@mansa.edu.zm",
      phoneNumber: "0977500500",
      gender: "Male",
      level: "primary",
      passwordHash: staffPassHash
    }
  ]);
  await db.insert(gradeLevels3).values([
    { schoolId: secSchool.id, gradeName: "Form 1" },
    { schoolId: secSchool.id, gradeName: "Form 2" },
    { schoolId: secSchool.id, gradeName: "Form 3" },
    { schoolId: secSchool.id, gradeName: "Form 4" },
    { schoolId: secSchool.id, gradeName: "Form 5" },
    { schoolId: priSchool.id, gradeName: "Grade 5" },
    { schoolId: priSchool.id, gradeName: "Grade 6" },
    { schoolId: priSchool.id, gradeName: "Grade 7" }
  ]);
  await db.insert(classNames3).values([
    { schoolId: secSchool.id, className: "A" },
    { schoolId: secSchool.id, className: "B" },
    { schoolId: secSchool.id, className: "C" },
    { schoolId: priSchool.id, className: "A" },
    { schoolId: priSchool.id, className: "B" }
  ]);
  const secSubjects = await insertReturning(db, subjects3, [
    { schoolId: secSchool.id, subjectName: "Mathematics", shortName: "MATH" },
    { schoolId: secSchool.id, subjectName: "English Language", shortName: "ENG" },
    { schoolId: secSchool.id, subjectName: "Biology", shortName: "BIO" },
    { schoolId: secSchool.id, subjectName: "Chemistry", shortName: "CHEM" },
    { schoolId: secSchool.id, subjectName: "Physics", shortName: "PHY" },
    { schoolId: secSchool.id, subjectName: "Civic Education", shortName: "CIV" },
    { schoolId: secSchool.id, subjectName: "Geography", shortName: "GEO" }
  ]);
  const priSubjects = await insertReturning(db, subjects3, [
    { schoolId: priSchool.id, subjectName: "Mathematics", shortName: "MATH" },
    { schoolId: priSchool.id, subjectName: "English", shortName: "ENG" },
    { schoolId: priSchool.id, subjectName: "Integrated Science", shortName: "SCI" },
    { schoolId: priSchool.id, subjectName: "Social Studies", shortName: "SST" }
  ]);
  await db.insert(teacherAssignments3).values([
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[0].id,
      subjectId: secSubjects[0].id,
      gradeLevel: "Form 3",
      className: "A"
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[0].id,
      subjectId: secSubjects[4].id,
      gradeLevel: "Form 3",
      className: "A"
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[1].id,
      gradeLevel: "Form 3",
      className: "A"
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[2].id,
      gradeLevel: "Form 3",
      className: "A"
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[3].id,
      gradeLevel: "Form 3",
      className: "A"
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[0].id,
      subjectId: secSubjects[5].id,
      gradeLevel: "Form 3",
      className: "A"
    },
    {
      schoolId: secSchool.id,
      teacherId: secTeachers[1].id,
      subjectId: secSubjects[6].id,
      gradeLevel: "Form 3",
      className: "A"
    },
    {
      schoolId: priSchool.id,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[0].id,
      gradeLevel: "Grade 7",
      className: "A"
    },
    {
      schoolId: priSchool.id,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[1].id,
      gradeLevel: "Grade 7",
      className: "A"
    }
  ]);
  const secStudentSeed = [
    { idNum: "2610001", name: "CHANDA Natasha", gender: "Female", dob: "2009-04-14" },
    { idNum: "2610002", name: "KABWE Emmanuel", gender: "Male", dob: "2009-08-22" },
    { idNum: "2610003", name: "MUSONDA Gift", gender: "Male", dob: "2009-02-03" },
    { idNum: "2610004", name: "ZULU Thandiwe", gender: "Female", dob: "2009-11-19" },
    { idNum: "2610005", name: "SIKAZWE Brian", gender: "Male", dob: "2009-06-30" },
    { idNum: "2610006", name: "LUNGU Beatrice", gender: "Female", dob: "2009-09-08" }
  ];
  const insertedSecStudents = await insertReturning(
    db,
    students3,
    secStudentSeed.map((s) => ({
      schoolId: secSchool.id,
      studentIdNumber: s.idNum,
      fullName: s.name,
      gender: s.gender,
      dob: s.dob,
      status: "active"
    }))
  );
  const insertedSecEnrollments = await insertReturning(
    db,
    studentEnrollments3,
    insertedSecStudents.map((s) => ({
      studentId: s.id,
      schoolId: secSchool.id,
      academicYear: "2026",
      gradeLevel: "Form 3",
      className: "A",
      promotionStatus: "Pending",
      verificationStatus: "Verified"
    }))
  );
  const scoreMatrix = [
    [82, 78, 86, 74, 79, 88, 76],
    // Natasha
    [71, 68, 75, 64, 70, 72, 66],
    // Emmanuel
    [58, 62, 54, 49, 52, 65, 59],
    // Gift
    [88, 84, 91, 80, 85, 89, 83],
    // Thandiwe
    [43, 47, 38, 41, 0, 52, 46],
    // Brian (0 = absent in Physics)
    [66, 73, 69, 61, 64, 74, 70]
    // Beatrice
  ];
  const markRows = [];
  insertedSecEnrollments.forEach((enr, sIdx) => {
    secSubjects.forEach((sub, subIdx) => {
      const base = scoreMatrix[sIdx][subIdx];
      const teacherId = subIdx === 0 || subIdx === 4 || subIdx === 5 ? secTeachers[0].id : secTeachers[1].id;
      const isAbsent = base === 0;
      const t1 = isAbsent ? 0 : Math.min(100, Math.max(10, base - 3));
      const t2 = isAbsent ? 0 : Math.min(100, Math.max(10, base + 2));
      const eot = isAbsent ? 0 : base;
      for (const [aType, val] of [
        ["Test 1", t1],
        ["Test 2", t2],
        ["End of Term Test", eot]
      ]) {
        markRows.push({
          schoolId: secSchool.id,
          enrollmentId: enr.id,
          studentId: enr.studentId,
          studentIdNumber: insertedSecStudents[sIdx].studentIdNumber,
          teacherId,
          subjectId: sub.id,
          className: "A",
          academicYear: "2026",
          term: "Term 1",
          assessmentType: aType,
          score: val,
          absent: isAbsent ? 1 : 0,
          enteredBy: teacherId
        });
      }
    });
  });
  await db.insert(marks3).values(markRows);
  const priStudents = await insertReturning(db, students3, [
    {
      schoolId: priSchool.id,
      studentIdNumber: "2620001",
      fullName: "KASONGO Mercy",
      gender: "Female",
      dob: "2014-05-12",
      status: "active"
    },
    {
      schoolId: priSchool.id,
      studentIdNumber: "2620002",
      fullName: "MUMBA Isaac",
      gender: "Male",
      dob: "2014-03-21",
      status: "active"
    }
  ]);
  const priEnrollments = await insertReturning(
    db,
    studentEnrollments3,
    priStudents.map((s) => ({
      studentId: s.id,
      schoolId: priSchool.id,
      academicYear: "2026",
      gradeLevel: "Grade 7",
      className: "A",
      promotionStatus: "Pending",
      verificationStatus: "Verified"
    }))
  );
  await db.insert(marks3).values([
    {
      schoolId: priSchool.id,
      enrollmentId: priEnrollments[0].id,
      studentId: priStudents[0].id,
      studentIdNumber: priStudents[0].studentIdNumber,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[0].id,
      className: "A",
      academicYear: "2026",
      term: "Term 1",
      assessmentType: "Test 1",
      score: 84,
      absent: 0,
      enteredBy: secTeachers[2].id
    },
    {
      schoolId: priSchool.id,
      enrollmentId: priEnrollments[1].id,
      studentId: priStudents[1].id,
      studentIdNumber: priStudents[1].studentIdNumber,
      teacherId: secTeachers[2].id,
      subjectId: priSubjects[0].id,
      className: "A",
      academicYear: "2026",
      term: "Term 1",
      assessmentType: "Test 1",
      score: 72,
      absent: 0,
      enteredBy: secTeachers[2].id
    }
  ]);
  const [sampleParent] = await insertReturning(db, parents3, {
    schoolId: secSchool.id,
    fullName: "CHANDA Grace",
    email: "parent@mansa.edu.zm",
    phoneNumber: "0977700700",
    relationship: "Mother",
    passwordHash: staffPassHash
  });
  if (sampleParent && insertedSecStudents.length > 0) {
    await db.insert(parentStudents3).values([
      {
        schoolId: secSchool.id,
        parentId: sampleParent.id,
        studentId: insertedSecStudents[0].id
      }
    ]);
  }
  await seedDebsAndDistrictDepth();
}

// src/routes/adminRoutes.ts
var import_crypto3 = __toESM(require("crypto"), 1);
var import_bcryptjs3 = __toESM(require("bcryptjs"), 1);
var import_drizzle_orm10 = require("drizzle-orm");
var import_express = require("express");

// src/lib/portalToken.ts
var import_crypto = __toESM(require("crypto"), 1);
var import_drizzle_orm6 = require("drizzle-orm");
var SYSTEM_SESSION_KEY_UID = "__system_session_key__";
var TOKEN_PREFIX = "edl1.";
var DEFAULT_TTL_SECONDS = 12 * 60 * 60;
var cachedSigningKey = null;
var keyInitPromise = null;
async function getSigningKey() {
  if (cachedSigningKey) return cachedSigningKey;
  const envSecret = process.env.SESSION_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    cachedSigningKey = import_crypto.default.createHash("sha256").update(envSecret).digest();
    return cachedSigningKey;
  }
  if (!keyInitPromise) {
    keyInitPromise = (async () => {
      try {
        return await withDbRetry(async () => {
          const [existing] = await db.select({ displayName: users3.displayName }).from(users3).where((0, import_drizzle_orm6.eq)(users3.uid, SYSTEM_SESSION_KEY_UID)).limit(1);
          if (existing?.displayName && /^[a-f0-9]{64}$/i.test(existing.displayName)) {
            const buf2 = Buffer.from(existing.displayName, "hex");
            cachedSigningKey = buf2;
            return buf2;
          }
          const generatedHex = import_crypto.default.randomBytes(32).toString("hex");
          await insertIgnore(db, users3, {
            uid: SYSTEM_SESSION_KEY_UID,
            email: "system-key@edulincore.internal",
            displayName: generatedHex
          });
          const [confirmed] = await db.select({ displayName: users3.displayName }).from(users3).where((0, import_drizzle_orm6.eq)(users3.uid, SYSTEM_SESSION_KEY_UID)).limit(1);
          const finalHex = confirmed?.displayName && /^[a-f0-9]{64}$/i.test(confirmed.displayName) ? confirmed.displayName : generatedHex;
          const buf = Buffer.from(finalHex, "hex");
          cachedSigningKey = buf;
          return buf;
        });
      } catch {
        const fallback = import_crypto.default.randomBytes(32);
        cachedSigningKey = fallback;
        return fallback;
      } finally {
        keyInitPromise = null;
      }
    })();
  }
  return keyInitPromise;
}
function isPortalToken(token) {
  return token.startsWith(TOKEN_PREFIX);
}
async function signPortalToken(input) {
  if (!input.uid || input.uid === SYSTEM_SESSION_KEY_UID) {
    throw new Error("Invalid user identifier for token issuance.");
  }
  const nowSec = Math.floor(Date.now() / 1e3);
  const payload = {
    uid: input.uid,
    role: input.role,
    schoolId: input.schoolId,
    entityId: input.entityId,
    email: input.email,
    displayName: input.displayName ?? null,
    iat: nowSec,
    exp: nowSec + DEFAULT_TTL_SECONDS
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signingKey = await getSigningKey();
  const signature = import_crypto.default.createHmac("sha256", signingKey).update(encodedPayload).digest("base64url");
  return `${TOKEN_PREFIX}${encodedPayload}.${signature}`;
}
async function verifyPortalToken(token) {
  if (!token.startsWith(TOKEN_PREFIX)) {
    throw new Error("Invalid portal token prefix.");
  }
  const body = token.slice(TOKEN_PREFIX.length);
  const dotIdx = body.indexOf(".");
  if (dotIdx <= 0 || dotIdx === body.length - 1) {
    throw new Error("Malformed portal token.");
  }
  const encodedPayload = body.slice(0, dotIdx);
  const providedSig = body.slice(dotIdx + 1);
  if (!encodedPayload || !providedSig) {
    throw new Error("Malformed portal token segments.");
  }
  const signingKey = await getSigningKey();
  const expectedSig = import_crypto.default.createHmac("sha256", signingKey).update(encodedPayload).digest("base64url");
  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length || !import_crypto.default.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new Error("Invalid portal token signature.");
  }
  const decoded = JSON.parse(
    Buffer.from(encodedPayload, "base64url").toString("utf8")
  );
  if (!decoded || typeof decoded.uid !== "string" || !decoded.uid || decoded.uid === SYSTEM_SESSION_KEY_UID || typeof decoded.role !== "string" || typeof decoded.entityId !== "number" || typeof decoded.exp !== "number") {
    throw new Error("Invalid portal token payload.");
  }
  const nowSec = Math.floor(Date.now() / 1e3);
  if (decoded.exp <= nowSec) {
    throw new Error("Portal session token expired.");
  }
  return decoded;
}

// src/middleware/auth.ts
var import_crypto2 = __toESM(require("crypto"), 1);
var import_drizzle_orm8 = require("drizzle-orm");

// src/db/users.ts
var import_drizzle_orm7 = require("drizzle-orm");
async function getOrCreateUser(uid, email, displayName) {
  if (!uid || uid === SYSTEM_SESSION_KEY_UID) {
    throw new Error("Invalid user identifier.");
  }
  try {
    return await withDbRetry(async () => {
      const [existing] = await db.select().from(users3).where((0, import_drizzle_orm7.eq)(users3.uid, uid)).limit(1);
      const normalizedDisplay = displayName ?? null;
      if (existing) {
        const emailChanged = existing.email !== email;
        const nameChanged = Boolean(normalizedDisplay && existing.displayName !== normalizedDisplay);
        if (!emailChanged && !nameChanged) {
          return existing;
        }
      }
      return await upsertUserByUid(db, users3, uid, email, normalizedDisplay);
    });
  } catch (error) {
    console.error("Database query failed in getOrCreateUser:", error);
    throw new Error("Unable to synchronize user account.", { cause: error });
  }
}
async function updateUserPortalLink(uid, linkedRole, linkedSchoolId, linkedEntityId) {
  try {
    return await withDbRetry(async () => {
      const result = await updateReturning(
        db,
        users3,
        {
          linkedRole,
          linkedSchoolId,
          linkedEntityId
        },
        (0, import_drizzle_orm7.eq)(users3.uid, uid)
      );
      return result[0] ?? null;
    });
  } catch (error) {
    console.error("Database query failed in updateUserPortalLink:", error);
    throw new Error("Unable to update portal session.", { cause: error });
  }
}

// src/lib/firebase-admin.ts
var import_fs = __toESM(require("fs"), 1);
var import_path = __toESM(require("path"), 1);
var import_app = require("firebase-admin/app");
var import_auth = require("firebase-admin/auth");
function resolveFirebaseProjectId() {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim() || process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = import_path.default.resolve(process.cwd(), "firebase-applet-config.json");
    if (import_fs.default.existsSync(configPath)) {
      const raw = JSON.parse(import_fs.default.readFileSync(configPath, "utf8"));
      if (raw?.projectId?.trim()) {
        return raw.projectId.trim();
      }
    }
  } catch {
  }
  return "dub-cirrus-twgw1";
}
function getAdminAuth() {
  if (!(0, import_app.getApps)().length) {
    (0, import_app.initializeApp)({
      projectId: resolveFirebaseProjectId()
    });
  }
  return (0, import_auth.getAuth)();
}

// src/middleware/auth.ts
var TOKEN_CACHE_MAX = 5e3;
var tokenCache = /* @__PURE__ */ new Map();
async function verifyFirebaseTokenCached(token) {
  const digest = import_crypto2.default.createHash("sha256").update(token).digest("hex");
  const now = Date.now();
  const cached = tokenCache.get(digest);
  if (cached && cached.expiresAtMs > now) {
    return cached.decoded;
  }
  if (cached) {
    tokenCache.delete(digest);
  }
  const decoded = await getAdminAuth().verifyIdToken(token);
  const expMs = typeof decoded.exp === "number" ? decoded.exp * 1e3 - 5e3 : now + 24e4;
  const expiresAtMs = Math.min(now + 24e4, expMs);
  if (expiresAtMs > now) {
    if (tokenCache.size >= TOKEN_CACHE_MAX) {
      const oldestKey = tokenCache.keys().next().value;
      if (oldestKey) tokenCache.delete(oldestKey);
    }
    tokenCache.set(digest, { decoded, expiresAtMs });
  }
  return decoded;
}
async function checkLinkedEntityStatus(linkedRole, linkedEntityId) {
  if (linkedRole === "admin") {
    const [row] = await db.select({ id: admins3.id, requiresReset: admins3.requiresReset }).from(admins3).where((0, import_drizzle_orm8.eq)(admins3.id, linkedEntityId)).limit(1);
    return { exists: Boolean(row), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === "debs") {
    const [row] = await db.select({
      id: debsOfficers3.id,
      isActive: debsOfficers3.isActive,
      requiresReset: debsOfficers3.requiresReset
    }).from(debsOfficers3).where((0, import_drizzle_orm8.eq)(debsOfficers3.id, linkedEntityId)).limit(1);
    return { exists: Boolean(row && row.isActive === 1), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === "peo") {
    const [row] = await db.select({
      id: peoOfficers3.id,
      isActive: peoOfficers3.isActive,
      requiresReset: peoOfficers3.requiresReset
    }).from(peoOfficers3).where((0, import_drizzle_orm8.eq)(peoOfficers3.id, linkedEntityId)).limit(1);
    return { exists: Boolean(row && row.isActive === 1), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === "district_admin") {
    const [row] = await db.select({
      id: districtAdmins3.id,
      isActive: districtAdmins3.isActive,
      requiresReset: districtAdmins3.requiresReset
    }).from(districtAdmins3).where((0, import_drizzle_orm8.eq)(districtAdmins3.id, linkedEntityId)).limit(1);
    return { exists: Boolean(row && row.isActive === 1), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === "headteacher") {
    const [row] = await db.select({
      id: headteachers3.id,
      requiresReset: headteachers3.requiresReset,
      mustChangePassword: headteachers3.mustChangePassword
    }).from(headteachers3).where((0, import_drizzle_orm8.eq)(headteachers3.id, linkedEntityId)).limit(1);
    return {
      exists: Boolean(row),
      mustReset: Boolean(row && (row.requiresReset === 1 || row.mustChangePassword === 1))
    };
  }
  if (linkedRole === "school_it") {
    const [row] = await db.select({
      id: schoolIt3.id,
      isActive: schoolIt3.isActive,
      requiresReset: schoolIt3.requiresReset,
      forcePasswordChange: schoolIt3.forcePasswordChange
    }).from(schoolIt3).where((0, import_drizzle_orm8.eq)(schoolIt3.id, linkedEntityId)).limit(1);
    return {
      exists: Boolean(row && row.isActive === 1),
      mustReset: Boolean(row && (row.requiresReset === 1 || row.forcePasswordChange === 1))
    };
  }
  if (linkedRole === "teacher") {
    const [row] = await db.select({ id: teachers3.id, requiresReset: teachers3.requiresReset }).from(teachers3).where((0, import_drizzle_orm8.eq)(teachers3.id, linkedEntityId)).limit(1);
    return { exists: Boolean(row), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === "parent") {
    const [row] = await db.select({ id: parents3.id, requiresReset: parents3.requiresReset }).from(parents3).where((0, import_drizzle_orm8.eq)(parents3.id, linkedEntityId)).limit(1);
    return { exists: Boolean(row), mustReset: row?.requiresReset === 1 };
  }
  if (linkedRole === "student") {
    const [row] = await db.select({ id: students3.id, status: students3.status }).from(students3).where((0, import_drizzle_orm8.eq)(students3.id, linkedEntityId)).limit(1);
    return { exists: Boolean(row && row.status !== "removed"), mustReset: false };
  }
  return { exists: false, mustReset: false };
}
var optionalAuth = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }
  const token = authHeader.split("Bearer ")[1];
  try {
    if (isPortalToken(token)) {
      const payload = await verifyPortalToken(token);
      req.dbUser = await getOrCreateUser(payload.uid, payload.email, payload.displayName);
    } else {
      const decodedToken = await verifyFirebaseTokenCached(token);
      req.user = decodedToken;
      req.dbUser = await getOrCreateUser(
        decodedToken.uid,
        decodedToken.email || `${decodedToken.uid}@edulincore.local`,
        decodedToken.name || null
      );
    }
  } catch {
  }
  return next();
};
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized: Missing token" });
  }
  const token = authHeader.split("Bearer ")[1];
  let uid;
  let email;
  let displayName = null;
  let portalPayload = null;
  try {
    if (isPortalToken(token)) {
      portalPayload = await verifyPortalToken(token);
      uid = portalPayload.uid;
      email = portalPayload.email;
      displayName = portalPayload.displayName;
    } else {
      const decodedToken = await verifyFirebaseTokenCached(token);
      req.user = decodedToken;
      uid = decodedToken.uid;
      email = decodedToken.email || `${decodedToken.uid}@edulincore.local`;
      displayName = decodedToken.name || null;
    }
  } catch (error) {
    console.error("Error verifying authentication token:", error);
    return res.status(401).json({ error: "Unauthorized: Invalid token" });
  }
  try {
    const dbUser = await getOrCreateUser(uid, email, displayName);
    if (portalPayload && (dbUser.linkedRole !== portalPayload.role || dbUser.linkedEntityId !== portalPayload.entityId || dbUser.linkedSchoolId !== portalPayload.schoolId)) {
      return res.status(401).json({ error: "Unauthorized: Session expired or signed out." });
    }
    req.dbUser = dbUser;
    if (!req.originalUrl.startsWith("/api/auth/") && dbUser.linkedRole && dbUser.linkedEntityId) {
      const checkSchool = dbUser.linkedRole !== "admin" && dbUser.linkedRole !== "debs" && dbUser.linkedRole !== "peo" && dbUser.linkedRole !== "district_admin" && dbUser.linkedSchoolId;
      const [schoolRows, entityStatus] = await withDbRetry(
        () => Promise.all([
          checkSchool ? db.select({
            id: schools3.id,
            isDeleted: schools3.isDeleted,
            isSuspended: schools3.isSuspended,
            suspensionReason: schools3.suspensionReason
          }).from(schools3).where((0, import_drizzle_orm8.eq)(schools3.id, dbUser.linkedSchoolId)).limit(1) : Promise.resolve(null),
          checkLinkedEntityStatus(dbUser.linkedRole, dbUser.linkedEntityId)
        ])
      );
      if (schoolRows !== null) {
        const school = schoolRows[0];
        if (!school || school.isDeleted === 1) {
          await updateUserPortalLink(dbUser.uid, null, null, null);
          return res.status(403).json({
            error: "This institution has been removed from EduLinCore. Access revoked.",
            code: "SCHOOL_REMOVED"
          });
        }
        if (school.isSuspended === 1) {
          const reason = school.suspensionReason?.trim() || "Administrative suspension";
          return res.status(403).json({
            error: `Your account has been suspended due to ${reason}, therefore you cannot continue. Please contact the support team.`,
            code: "SCHOOL_SUSPENDED",
            suspensionReason: reason
          });
        }
      }
      if (!entityStatus.exists) {
        await updateUserPortalLink(dbUser.uid, null, null, null);
        return res.status(403).json({
          error: "Your account was removed or deactivated by an administrator.",
          code: "ACCOUNT_REVOKED"
        });
      }
      if (entityStatus.mustReset) {
        return res.status(403).json({
          error: "An administrator requires you to set a new password before continuing.",
          code: "PASSWORD_RESET_REQUIRED"
        });
      }
    }
    next();
  } catch (error) {
    console.error("Auth context error (transient/DB):", error);
    return res.status(503).json({
      error: "Service temporarily busy. Please try again in a moment.",
      code: "SERVICE_BUSY"
    });
  }
};

// src/services/analyticsService.ts
var import_drizzle_orm9 = require("drizzle-orm");

// src/lib/grading.ts
var ASSESSMENT_TYPES = ["Test 1", "Test 2", "End of Term Test"];
var TERMS = ["Term 1", "Term 2", "Term 3"];
function isPrimaryGrade(gradeLevel) {
  const value = gradeLevel.trim();
  if (!value || value === "77") return false;
  if (/^ece$/i.test(value) || /^nursery/i.test(value) || /^reception/i.test(value)) return true;
  if (/^form\s*[1-6]$/i.test(value)) return false;
  const match = value.match(/^(?:Grade|G)\s*([1-7])$/i);
  if (match) return true;
  if (/^\d+$/.test(value)) {
    const num = parseInt(value, 10);
    return num >= 1 && num <= 7;
  }
  return false;
}
function rankZambianGrade(gradeLevel) {
  const v = gradeLevel.trim().toLowerCase();
  if (!v) return 9999;
  if (v === "ece" || v.includes("nursery") || v.includes("reception")) return 0;
  const gradeMatch = v.match(/^(?:grade|g)\s*(\d+)$/i);
  if (gradeMatch) {
    const n = Number(gradeMatch[1]);
    if (n >= 1 && n <= 7) return 10 + n;
    return 40 + n;
  }
  const formMatch = v.match(/^form\s*(\d+)$/i);
  if (formMatch) {
    return 20 + Number(formMatch[1]);
  }
  if (/^\d+$/.test(v)) {
    const n = Number(v);
    return n <= 7 ? 10 + n : 40 + n;
  }
  return 500;
}
function compareZambianGrades(a, b) {
  const diff = rankZambianGrade(a) - rankZambianGrade(b);
  return diff !== 0 ? diff : a.localeCompare(b);
}
function isAbsentMark(score, absent) {
  if (absent === 1) return true;
  if (score === null || score === void 0) return false;
  return Number(score) <= 0;
}
function calculateSubjectAverage(marksMap, activeAssessments) {
  const presentScores = [];
  for (const assessment of activeAssessments) {
    const entry = marksMap[assessment];
    if (!entry) continue;
    if (entry.absent === 1 || entry.score === null || entry.score === void 0) continue;
    const numeric = Number(entry.score);
    if (!Number.isFinite(numeric) || numeric <= 0) continue;
    presentScores.push(numeric);
  }
  if (presentScores.length === 0) return "X";
  const count6 = activeAssessments.length;
  if (count6 <= 0) return "X";
  const sum = presentScores.reduce((acc, v) => acc + v, 0);
  return Math.round(sum / count6);
}
function formatAssessmentMark(entry) {
  if (!entry) return "-";
  if (entry.absent === 1 || entry.score === null || entry.score === void 0 || Number(entry.score) <= 0) {
    return "X";
  }
  return String(Math.round(Number(entry.score) * 10) / 10);
}
function getGradeAndPoint(average, isPrimary) {
  if (average === "X") {
    return { grade: "ABSENT", point: "X", numericPoint: null, passed: false };
  }
  if (isPrimary) {
    if (average >= 75) return { grade: "EXCELLENT", point: "Div 1", numericPoint: 1, passed: true };
    if (average >= 60) return { grade: "VERY GOOD", point: "Div 2", numericPoint: 2, passed: true };
    if (average >= 50) return { grade: "GOOD", point: "Div 3", numericPoint: 3, passed: true };
    if (average >= 40) return { grade: "AVERAGE", point: "Div 4", numericPoint: 4, passed: true };
    return { grade: "FAIL", point: "Fail", numericPoint: 5, passed: false };
  }
  if (average >= 75) return { grade: "DISTINCTION", point: "1", numericPoint: 1, passed: true };
  if (average >= 70) return { grade: "DISTINCTION", point: "2", numericPoint: 2, passed: true };
  if (average >= 65) return { grade: "MERIT", point: "3", numericPoint: 3, passed: true };
  if (average >= 60) return { grade: "MERIT", point: "4", numericPoint: 4, passed: true };
  if (average >= 55) return { grade: "CREDIT", point: "5", numericPoint: 5, passed: true };
  if (average >= 50) return { grade: "CREDIT", point: "6", numericPoint: 6, passed: true };
  if (average >= 45) return { grade: "SATISFACTORY", point: "7", numericPoint: 7, passed: true };
  if (average >= 40) return { grade: "SATISFACTORY", point: "8", numericPoint: 8, passed: true };
  return { grade: "UNSATISFACTORY", point: "9", numericPoint: 9, passed: false };
}
function getItAnalysisScheme(gradeLevel) {
  if (isPrimaryGrade(gradeLevel)) {
    const ranges2 = {
      Div1: [75, 100],
      Div2: [60, 74],
      Div3: [50, 59],
      Div4: [40, 49],
      Fail: [0, 39]
    };
    return {
      labels: Object.keys(ranges2),
      ranges: ranges2,
      passLabel1: "1-3",
      passLabel2: "1-4",
      limit1: 3,
      limit2: 4
    };
  }
  const ranges = {
    "1 Dist": [75, 100],
    "2 Dist": [70, 74],
    "3 Merit": [65, 69],
    "4 Merit": [60, 64],
    "5 Cred": [55, 59],
    "6 Cred": [50, 54],
    "7 Sat": [45, 49],
    "8 Sat": [40, 44],
    "9 Unsat": [0, 39]
  };
  return {
    labels: Object.keys(ranges),
    ranges,
    passLabel1: "1-6",
    passLabel2: "1-8",
    limit1: 6,
    limit2: 8
  };
}
function isCombinedSchoolLevel(schoolLevel) {
  const v = (schoolLevel ?? "").trim().toLowerCase();
  return v === "both" || v === "combined";
}
function getSectionForGrade(gradeLevel) {
  return isPrimaryGrade(gradeLevel) ? "primary" : "secondary";
}
function validateTeacherGradeSection(teacherLevel, gradeLevel) {
  const normalizedTeacherLevel = (teacherLevel ?? "").trim().toLowerCase();
  if (normalizedTeacherLevel !== "primary" && normalizedTeacherLevel !== "secondary") {
    return null;
  }
  const gradeSection = getSectionForGrade(gradeLevel);
  if (normalizedTeacherLevel === "primary" && gradeSection === "secondary") {
    return `Primary section teachers can only be assigned Primary grades (ECE \u2013 Grade 7). "${gradeLevel}" belongs to the Secondary section.`;
  }
  if (normalizedTeacherLevel === "secondary" && gradeSection === "primary") {
    return `Secondary section teachers can only be assigned Secondary classes (Form 1\u20136 / Grade 8\u201312). "${gradeLevel}" belongs to the Primary section.`;
  }
  return null;
}
function getTeacherAnalysisScheme(gradeLevel) {
  if (isPrimaryGrade(gradeLevel)) {
    const ranges2 = {
      "Div 1": [75, 100],
      "Div 2": [60, 74],
      "Div 3": [50, 59],
      "Div 4": [40, 49],
      Fail: [0, 39]
    };
    return {
      labels: Object.keys(ranges2),
      ranges: ranges2,
      passLabel1: "Qual (Div 1-3)",
      passLabel2: "Pass (Div 1-4)",
      limit1: 3,
      limit2: 4
    };
  }
  const ranges = {
    "1": [75, 100],
    "2": [70, 74],
    "3": [65, 69],
    "4": [60, 64],
    "5": [55, 59],
    "6": [50, 54],
    "7": [45, 49],
    "8": [40, 44],
    "9": [0, 39]
  };
  return {
    labels: Object.keys(ranges),
    ranges,
    passLabel1: "Qual (1-6)",
    passLabel2: "Pass (1-8)",
    limit1: 6,
    limit2: 8
  };
}
function generatePerformanceRemark(studentName, gender, overallAverage, isPrimary = false) {
  const isFemale = gender.toLowerCase().startsWith("f");
  const subjective = isFemale ? "She" : "He";
  const possessive = isFemale ? "her" : "his";
  const capPossessive = isFemale ? "Her" : "His";
  if (overallAverage === null) {
    return `${studentName} has no valid assessment mark recorded for this report. The pupil should be assessed and the relevant marks entered.`;
  }
  if (isPrimary) {
    if (overallAverage >= 80) {
      return `${studentName} has demonstrated exceptional academic capability this term. ${capPossessive} outstanding performance reflects strong discipline, focus and understanding of concepts. Keep up this excellent standard.`;
    }
    if (overallAverage >= 70) {
      return `${studentName} has produced very good and commendable work throughout the term. ${subjective} shows a clear understanding of the subject matter and is making steady academic progress.`;
    }
    if (overallAverage >= 60) {
      return `${studentName} has achieved a good and solid performance this term. ${subjective} should continue working consistently and participate actively in lessons to improve further.`;
    }
    if (overallAverage >= 50) {
      return `${studentName} has recorded a satisfactory performance. More focused study, regular revision and consistent classroom participation should help improve the results next term.`;
    }
    if (overallAverage >= 40) {
      return `${studentName}'s performance is fair but remains close to the borderline level. More effort, regular attendance and thorough revision are strongly encouraged.`;
    }
    return `${studentName} has recorded an unsatisfactory result this term. ${capPossessive} performance is below the required standard and requires immediate academic support and increased revision.`;
  }
  if (overallAverage >= 75) {
    return `An excellent performance from ${studentName}. ${subjective} has demonstrated strong analytical ability and consistently completed academic tasks to a very high standard.`;
  }
  if (overallAverage >= 70) {
    return `${studentName} has produced a very good and commendable performance. ${subjective} has demonstrated dedication to school work and should continue strengthening weaker areas.`;
  }
  if (overallAverage >= 65) {
    return `${studentName} has recorded a good and steady academic performance. Continued revision, group study and focused preparation should help maximize ${possessive} potential.`;
  }
  if (overallAverage >= 60) {
    return `${studentName} has maintained a solid and respectable standard across the assessed subjects. ${subjective} should continue working consistently to raise ${possessive} aggregate.`;
  }
  if (overallAverage >= 55) {
    return `${studentName} is performing reasonably well but should work on consistency and strengthen understanding of difficult concepts.`;
  }
  if (overallAverage >= 50) {
    return `${studentName} has achieved an acceptable baseline result. ${subjective} should develop stronger study habits and remain focused on academic work.`;
  }
  if (overallAverage >= 45) {
    return `${studentName}'s performance is below ${possessive} potential. A structured revision programme and closer academic attention are recommended.`;
  }
  if (overallAverage >= 40) {
    return `${studentName} has obtained a weak borderline pass. ${capPossessive} result indicates insufficient preparation and gaps in subject understanding. Immediate improvement is required.`;
  }
  return `${studentName} has performed at an unsatisfactory level. The result does not meet the required passing standard and intensive academic support is recommended.`;
}

// src/services/analyticsService.ts
function normalizeSubjectName(name) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}
async function computeSchoolPeriodMetrics(params) {
  const { schoolId, academicYear, term, assessmentType, gradeLevelFilter } = params;
  const [school] = await db.select().from(schools3).where((0, import_drizzle_orm9.and)((0, import_drizzle_orm9.eq)(schools3.id, schoolId), (0, import_drizzle_orm9.eq)(schools3.isDeleted, 0))).limit(1);
  if (!school) return null;
  const [enrRows, schoolSubjects, assignRows, termMarkRows, schoolTeachers] = await Promise.all([
    db.select({
      enrollmentId: studentEnrollments3.id,
      studentId: students3.id,
      gradeLevel: studentEnrollments3.gradeLevel,
      className: studentEnrollments3.className,
      gender: students3.gender
    }).from(studentEnrollments3).innerJoin(students3, (0, import_drizzle_orm9.eq)(studentEnrollments3.studentId, students3.id)).where(
      (0, import_drizzle_orm9.and)(
        (0, import_drizzle_orm9.eq)(studentEnrollments3.schoolId, schoolId),
        (0, import_drizzle_orm9.eq)(studentEnrollments3.academicYear, academicYear)
      )
    ),
    db.select().from(subjects3).where((0, import_drizzle_orm9.eq)(subjects3.schoolId, schoolId)).orderBy((0, import_drizzle_orm9.asc)(subjects3.subjectName)),
    db.select().from(teacherAssignments3).where((0, import_drizzle_orm9.eq)(teacherAssignments3.schoolId, schoolId)),
    db.select().from(marks3).where(
      (0, import_drizzle_orm9.and)(
        (0, import_drizzle_orm9.eq)(marks3.schoolId, schoolId),
        (0, import_drizzle_orm9.eq)(marks3.academicYear, academicYear),
        (0, import_drizzle_orm9.eq)(marks3.term, term)
      )
    ),
    db.select({ id: teachers3.id }).from(teachers3).where((0, import_drizzle_orm9.eq)(teachers3.schoolId, schoolId))
  ]);
  const filteredEnr = gradeLevelFilter ? enrRows.filter((e) => e.gradeLevel === gradeLevelFilter) : enrRows;
  const enrById = new Map(filteredEnr.map((e) => [e.enrollmentId, e]));
  const subById = new Map(schoolSubjects.map((s) => [s.id, s]));
  const enrolledM = filteredEnr.filter((e) => !e.gender.toLowerCase().startsWith("f")).length;
  const enrolledF = filteredEnr.filter((e) => e.gender.toLowerCase().startsWith("f")).length;
  const enrolledTotal = filteredEnr.length;
  const gradeNames = Array.from(new Set(filteredEnr.map((e) => e.gradeLevel))).sort(
    compareZambianGrades
  );
  const gradeSummaries = [];
  const subjectSummaries = [];
  let totalSatEntries = 0;
  let totalAbsEntries = 0;
  let totalAbsM = 0;
  let totalAbsF = 0;
  let totalQualityPass = 0;
  let totalOverallPass = 0;
  let totalMaleSat = 0;
  let totalMalePassed = 0;
  let totalMaleQuality = 0;
  let totalMaleScoreSum = 0;
  let totalFemaleSat = 0;
  let totalFemalePassed = 0;
  let totalFemaleQuality = 0;
  let totalFemaleScoreSum = 0;
  let totalScoreSum = 0;
  const enrByGrade = /* @__PURE__ */ new Map();
  for (const enr of filteredEnr) {
    const list = enrByGrade.get(enr.gradeLevel);
    if (list) list.push(enr);
    else enrByGrade.set(enr.gradeLevel, [enr]);
  }
  const marksByGradeAndSub = /* @__PURE__ */ new Map();
  for (const mk of termMarkRows) {
    const enr = enrById.get(mk.enrollmentId);
    if (!enr) continue;
    let subMap = marksByGradeAndSub.get(enr.gradeLevel);
    if (!subMap) {
      subMap = /* @__PURE__ */ new Map();
      marksByGradeAndSub.set(enr.gradeLevel, subMap);
    }
    const list = subMap.get(mk.subjectId);
    if (list) list.push(mk);
    else subMap.set(mk.subjectId, [mk]);
  }
  for (const gName of gradeNames) {
    const gEnr = enrByGrade.get(gName) ?? [];
    const subMarkMap = marksByGradeAndSub.get(gName) ?? /* @__PURE__ */ new Map();
    const gMarks = Array.from(subMarkMap.values()).flat();
    const gIsPrimary = isPrimaryGrade(gName);
    const scheme = getItAnalysisScheme(gName);
    const gEnrolledM = gEnr.filter((e) => !e.gender.toLowerCase().startsWith("f")).length;
    const gEnrolledF = gEnr.filter((e) => e.gender.toLowerCase().startsWith("f")).length;
    const activeAssessments = ASSESSMENT_TYPES.filter(
      (a) => gMarks.some((m) => m.assessmentType === a)
    );
    const effectiveAssessments = activeAssessments.length > 0 ? [...activeAssessments] : ["End of Term Test"];
    const gSubIds = /* @__PURE__ */ new Set([
      ...subMarkMap.keys(),
      ...assignRows.filter((a) => a.gradeLevel === gName).map((a) => a.subjectId)
    ]);
    let gSat = 0;
    let gAbs = 0;
    let gMaleSat = 0;
    let gMalePassed = 0;
    let gFemaleSat = 0;
    let gFemalePassed = 0;
    let gQuality = 0;
    let gOverall = 0;
    let gScoreSum = 0;
    const gSubjectRanks = [];
    for (const subId of Array.from(gSubIds)) {
      const sub = subById.get(subId);
      if (!sub) continue;
      const subMarks = subMarkMap.get(subId) ?? [];
      if (subMarks.length === 0) continue;
      let mSat = 0;
      let fSat = 0;
      let mAbs = 0;
      let fAbs = 0;
      let pass1Count = 0;
      let pass2Count = 0;
      let malePassedSub = 0;
      let femalePassedSub = 0;
      let maleQualitySub = 0;
      let femaleQualitySub = 0;
      let subScoreSum = 0;
      const mGradeCounts = {};
      const fGradeCounts = {};
      for (const lbl of scheme.labels) {
        mGradeCounts[lbl] = 0;
        fGradeCounts[lbl] = 0;
      }
      const recordBucketScore = (gen, rawScore) => {
        const roundedScore = Math.max(0, Math.min(100, Math.round(rawScore)));
        for (let idx = 0; idx < scheme.labels.length; idx++) {
          const lbl = scheme.labels[idx];
          const [minS, maxS] = scheme.ranges[lbl];
          if (roundedScore >= minS && roundedScore <= maxS) {
            if (gen === "f") fGradeCounts[lbl]++;
            else mGradeCounts[lbl]++;
            if (idx < scheme.limit1) {
              pass1Count++;
              if (gen === "f") femaleQualitySub++;
              else maleQualitySub++;
            }
            if (idx < scheme.limit2) {
              pass2Count++;
              if (gen === "f") femalePassedSub++;
              else malePassedSub++;
            }
            break;
          }
        }
      };
      if (assessmentType === "Consolidated") {
        const stuMarksMap = /* @__PURE__ */ new Map();
        for (const mk of subMarks) {
          const arr = stuMarksMap.get(mk.enrollmentId);
          if (arr) arr.push(mk);
          else stuMarksMap.set(mk.enrollmentId, [mk]);
        }
        for (const [enrId, stuSubMarks] of stuMarksMap.entries()) {
          const enr = enrById.get(enrId);
          if (!enr) continue;
          const gen = enr.gender.toLowerCase().startsWith("f") ? "f" : "m";
          const map = {};
          for (const mk of stuSubMarks) {
            map[mk.assessmentType] = {
              score: mk.score,
              absent: mk.absent,
              assessmentType: mk.assessmentType
            };
          }
          const avg = calculateSubjectAverage(map, effectiveAssessments);
          if (avg === "X") {
            if (gen === "f") fAbs++;
            else mAbs++;
            continue;
          }
          if (gen === "f") {
            fSat++;
            totalFemaleScoreSum += avg;
          } else {
            mSat++;
            totalMaleScoreSum += avg;
          }
          subScoreSum += avg;
          recordBucketScore(gen, avg);
        }
      } else {
        const testMarks = subMarks.filter((m) => m.assessmentType === assessmentType);
        if (testMarks.length === 0) continue;
        for (const mk of testMarks) {
          const enr = enrById.get(mk.enrollmentId);
          if (!enr) continue;
          const gen = enr.gender.toLowerCase().startsWith("f") ? "f" : "m";
          if (mk.score === null || isAbsentMark(mk.score, mk.absent)) {
            if (gen === "f") fAbs++;
            else mAbs++;
            continue;
          }
          const score = Number(mk.score);
          if (gen === "f") {
            fSat++;
            totalFemaleScoreSum += score;
          } else {
            mSat++;
            totalMaleScoreSum += score;
          }
          subScoreSum += score;
          recordBucketScore(gen, score);
        }
      }
      const subSat = mSat + fSat;
      const subAbs = mAbs + fAbs;
      if (subSat + subAbs === 0) continue;
      const pass1Rate = subSat > 0 ? Math.round(pass1Count / subSat * 1e3) / 10 : 0;
      const pass2Rate = subSat > 0 ? Math.round(pass2Count / subSat * 1e3) / 10 : 0;
      const meanScore = subSat > 0 ? Math.round(subScoreSum / subSat * 10) / 10 : 0;
      const absentRate = subSat + subAbs > 0 ? Math.round(subAbs / (subSat + subAbs) * 1e3) / 10 : 0;
      subjectSummaries.push({
        subjectId: sub.id,
        subjectName: sub.subjectName,
        shortName: sub.shortName,
        normalizedName: normalizeSubjectName(sub.subjectName),
        gradeLevel: gName,
        isPrimary: gIsPrimary,
        mEnt: gEnrolledM,
        fEnt: gEnrolledF,
        mSat,
        fSat,
        mAbs,
        fAbs,
        absentRate,
        pass1Count,
        pass2Count,
        pass1Rate,
        pass2Rate,
        failCount: Math.max(0, subSat - pass2Count),
        meanScore,
        malePassedCount: malePassedSub,
        femalePassedCount: femalePassedSub,
        maleQualityCount: maleQualitySub,
        femaleQualityCount: femaleQualitySub,
        mGradeCounts,
        fGradeCounts
      });
      gSubjectRanks.push({
        subjectName: sub.subjectName,
        passRate: pass2Rate,
        meanScore
      });
      gSat += subSat;
      gAbs += subAbs;
      gMaleSat += mSat;
      gMalePassed += malePassedSub;
      gFemaleSat += fSat;
      gFemalePassed += femalePassedSub;
      gQuality += pass1Count;
      gOverall += pass2Count;
      gScoreSum += subScoreSum;
      totalMaleQuality += maleQualitySub;
      totalFemaleQuality += femaleQualitySub;
      totalAbsM += mAbs;
      totalAbsF += fAbs;
    }
    gSubjectRanks.sort((a, b) => b.passRate - a.passRate || b.meanScore - a.meanScore);
    gradeSummaries.push({
      gradeLevel: gName,
      isPrimary: gIsPrimary,
      enrolledM: gEnrolledM,
      enrolledF: gEnrolledF,
      enrolledTotal: gEnr.length,
      satEntries: gSat,
      absentEntries: gAbs,
      absentRate: gSat + gAbs > 0 ? Math.round(gAbs / (gSat + gAbs) * 1e3) / 10 : 0,
      maleSat: gMaleSat,
      malePassed: gMalePassed,
      malePassRate: gMaleSat > 0 ? Math.round(gMalePassed / gMaleSat * 1e3) / 10 : 0,
      femaleSat: gFemaleSat,
      femalePassed: gFemalePassed,
      femalePassRate: gFemaleSat > 0 ? Math.round(gFemalePassed / gFemaleSat * 1e3) / 10 : 0,
      qualityPassCount: gQuality,
      overallPassCount: gOverall,
      qualityPassRate: gSat > 0 ? Math.round(gQuality / gSat * 1e3) / 10 : 0,
      overallPassRate: gSat > 0 ? Math.round(gOverall / gSat * 1e3) / 10 : 0,
      meanScore: gSat > 0 ? Math.round(gScoreSum / gSat * 10) / 10 : 0,
      subjectsAssessedCount: gSubjectRanks.length,
      topSubject: gSubjectRanks[0] ?? null,
      weakestSubject: gSubjectRanks.length > 0 ? gSubjectRanks[gSubjectRanks.length - 1] : null
    });
    totalSatEntries += gSat;
    totalAbsEntries += gAbs;
    totalQualityPass += gQuality;
    totalOverallPass += gOverall;
    totalMaleSat += gMaleSat;
    totalMalePassed += gMalePassed;
    totalFemaleSat += gFemaleSat;
    totalFemalePassed += gFemalePassed;
    totalScoreSum += gScoreSum;
  }
  const assessmentCoverage = ASSESSMENT_TYPES.map((aType) => {
    const aMarks = termMarkRows.filter(
      (m) => m.assessmentType === aType && enrById.has(m.enrollmentId)
    );
    let expectedMarks = 0;
    let expectedSubjects = 0;
    const coveredSubjectPairs = /* @__PURE__ */ new Set();
    const missingAreas = [];
    if (assignRows.length > 0) {
      const relevantAssigns = gradeLevelFilter ? assignRows.filter((a) => a.gradeLevel === gradeLevelFilter) : assignRows;
      for (const a of relevantAssigns) {
        const classStudents = filteredEnr.filter(
          (e) => e.gradeLevel === a.gradeLevel && e.className === a.className
        );
        if (classStudents.length === 0) continue;
        expectedSubjects++;
        expectedMarks += classStudents.length;
        const classEnrIds = new Set(classStudents.map((e) => e.enrollmentId));
        const recordedForAssign = aMarks.filter(
          (m) => m.subjectId === a.subjectId && classEnrIds.has(m.enrollmentId)
        ).length;
        const key = `${a.gradeLevel}|${a.className}|${a.subjectId}`;
        if (recordedForAssign > 0) {
          coveredSubjectPairs.add(key);
        } else {
          const sName = subById.get(a.subjectId)?.shortName || subById.get(a.subjectId)?.subjectName || "Subject";
          missingAreas.push(`${a.gradeLevel} ${a.className}: ${sName}`);
        }
      }
    } else if (filteredEnr.length > 0 && schoolSubjects.length > 0) {
      expectedSubjects = schoolSubjects.length * gradeNames.length;
      expectedMarks = filteredEnr.length * schoolSubjects.length;
      for (const m of aMarks) {
        const enr = enrById.get(m.enrollmentId);
        if (enr) coveredSubjectPairs.add(`${enr.gradeLevel}|${m.subjectId}`);
      }
    }
    const recordedMarks = aMarks.length;
    const completionRate = expectedMarks > 0 ? Math.min(100, Math.round(recordedMarks / expectedMarks * 1e3) / 10) : recordedMarks > 0 ? 100 : 0;
    let status = "Not Administered";
    if (recordedMarks === 0) {
      status = "Not Administered";
    } else if (expectedSubjects > 0 && missingAreas.length === 0 && completionRate >= 85) {
      status = "Administered";
    } else if (expectedSubjects === 0 && recordedMarks > 0) {
      status = "Administered";
    } else {
      status = "Partial";
    }
    return {
      assessmentType: aType,
      status,
      recordedMarks,
      expectedMarks,
      completionRate,
      subjectsCovered: coveredSubjectPairs.size,
      expectedSubjects,
      missingAreas: missingAreas.slice(0, 8)
    };
  });
  const administeredCount = assessmentCoverage.filter((c) => c.status === "Administered").length;
  const partialCount = assessmentCoverage.filter((c) => c.status === "Partial").length;
  const overallAssessmentStatus = administeredCount === ASSESSMENT_TYPES.length ? "Administered" : administeredCount > 0 || partialCount > 0 ? "Partial" : "Not Administered";
  const poorSubjectsCount = subjectSummaries.filter((s) => s.pass2Rate < 50).length;
  return {
    school: {
      id: school.id,
      schoolName: school.schoolName,
      schoolCode: school.schoolCode,
      schoolLevel: school.schoolLevel,
      district: school.district,
      province: school.province,
      isSuspended: school.isSuspended,
      complianceStatus: school.complianceStatus,
      gradeSetupDone: school.gradeSetupDone
    },
    academicYear,
    term,
    assessmentType,
    enrolledM,
    enrolledF,
    enrolledTotal,
    teachersCount: schoolTeachers.length,
    subjectsConfiguredCount: schoolSubjects.length,
    satEntries: totalSatEntries,
    absentEntries: totalAbsEntries,
    absentM: totalAbsM,
    absentF: totalAbsF,
    absentRate: totalSatEntries + totalAbsEntries > 0 ? Math.round(totalAbsEntries / (totalSatEntries + totalAbsEntries) * 1e3) / 10 : 0,
    maleSat: totalMaleSat,
    malePassed: totalMalePassed,
    maleQuality: totalMaleQuality,
    maleScoreSum: totalMaleScoreSum,
    femaleSat: totalFemaleSat,
    femalePassed: totalFemalePassed,
    femaleQuality: totalFemaleQuality,
    femaleScoreSum: totalFemaleScoreSum,
    malePassRate: totalMaleSat > 0 ? Math.round(totalMalePassed / totalMaleSat * 1e3) / 10 : 0,
    femalePassRate: totalFemaleSat > 0 ? Math.round(totalFemalePassed / totalFemaleSat * 1e3) / 10 : 0,
    qualityPassRate: totalSatEntries > 0 ? Math.round(totalQualityPass / totalSatEntries * 1e3) / 10 : 0,
    overallPassRate: totalSatEntries > 0 ? Math.round(totalOverallPass / totalSatEntries * 1e3) / 10 : 0,
    meanScore: totalSatEntries > 0 ? Math.round(totalScoreSum / totalSatEntries * 10) / 10 : 0,
    gradeSummaries,
    subjectSummaries,
    assessmentCoverage,
    overallAssessmentStatus,
    poorSubjectsCount
  };
}
async function getSchoolAcademicPeriods(schoolId) {
  const [enrRows, markRows, gRows, cRows] = await Promise.all([
    db.select({
      academicYear: studentEnrollments3.academicYear,
      gradeLevel: studentEnrollments3.gradeLevel,
      className: studentEnrollments3.className
    }).from(studentEnrollments3).where((0, import_drizzle_orm9.eq)(studentEnrollments3.schoolId, schoolId)),
    db.select({
      academicYear: marks3.academicYear,
      term: marks3.term,
      assessmentType: marks3.assessmentType
    }).from(marks3).where((0, import_drizzle_orm9.eq)(marks3.schoolId, schoolId)),
    db.select().from(gradeLevels3).where((0, import_drizzle_orm9.eq)(gradeLevels3.schoolId, schoolId)),
    db.select().from(classNames3).where((0, import_drizzle_orm9.eq)(classNames3.schoolId, schoolId))
  ]);
  const years = Array.from(
    /* @__PURE__ */ new Set([...enrRows.map((e) => e.academicYear), ...markRows.map((m) => m.academicYear)])
  ).sort((a, b) => b.localeCompare(a));
  const periodKeys = Array.from(
    new Set(markRows.map((m) => `${m.academicYear}|${m.term}`))
  ).sort((a, b) => {
    const [yA, tA] = a.split("|");
    const [yB, tB] = b.split("|");
    if (yA !== yB) return yA.localeCompare(yB);
    return tA.localeCompare(tB);
  });
  const grades = Array.from(
    /* @__PURE__ */ new Set([...enrRows.map((e) => e.gradeLevel), ...gRows.map((g) => g.gradeName)])
  ).sort(compareZambianGrades);
  const classesByGrade = {};
  for (const e of enrRows) {
    if (!classesByGrade[e.gradeLevel]) classesByGrade[e.gradeLevel] = [];
    if (!classesByGrade[e.gradeLevel].includes(e.className)) {
      classesByGrade[e.gradeLevel].push(e.className);
    }
  }
  for (const k of Object.keys(classesByGrade)) classesByGrade[k].sort();
  return {
    years: years.length ? years : ["2026"],
    grades,
    classesByGrade,
    allClassNames: cRows.map((c) => c.className),
    periods: periodKeys.map((k) => {
      const [academicYear, term] = k.split("|");
      return { academicYear, term };
    })
  };
}
var r1 = (v) => Math.round(v * 10) / 10;
function summarizeEvaluatedBucket(entries) {
  let satEntries = 0;
  let absentEntries = 0;
  let overallPass = 0;
  let qualityPass = 0;
  let scoreSum = 0;
  let boysSat = 0;
  let boysPassed = 0;
  let boysQuality = 0;
  let boysScoreSum = 0;
  let boysAbsent = 0;
  let girlsSat = 0;
  let girlsPassed = 0;
  let girlsQuality = 0;
  let girlsScoreSum = 0;
  let girlsAbsent = 0;
  for (const e of entries) {
    if (e.absent || e.score === null) {
      absentEntries++;
      if (e.gender === "Female") girlsAbsent++;
      else boysAbsent++;
      continue;
    }
    satEntries++;
    scoreSum += e.score;
    if (e.passed) overallPass++;
    if (e.quality) qualityPass++;
    if (e.gender === "Female") {
      girlsSat++;
      girlsScoreSum += e.score;
      if (e.passed) girlsPassed++;
      if (e.quality) girlsQuality++;
    } else {
      boysSat++;
      boysScoreSum += e.score;
      if (e.passed) boysPassed++;
      if (e.quality) boysQuality++;
    }
  }
  const totalBoysEntries = boysSat + boysAbsent;
  const totalGirlsEntries = girlsSat + girlsAbsent;
  const boysPassRate = boysSat > 0 ? r1(boysPassed / boysSat * 100) : 0;
  const girlsPassRate = girlsSat > 0 ? r1(girlsPassed / girlsSat * 100) : 0;
  return {
    satEntries,
    absentEntries,
    absentRate: satEntries + absentEntries > 0 ? r1(absentEntries / (satEntries + absentEntries) * 100) : 0,
    overallPassRate: satEntries > 0 ? r1(overallPass / satEntries * 100) : 0,
    qualityPassRate: satEntries > 0 ? r1(qualityPass / satEntries * 100) : 0,
    meanScore: satEntries > 0 ? r1(scoreSum / satEntries) : 0,
    boysSat,
    girlsSat,
    boysPassRate,
    girlsPassRate,
    boysQualityRate: boysSat > 0 ? r1(boysQuality / boysSat * 100) : 0,
    girlsQualityRate: girlsSat > 0 ? r1(girlsQuality / girlsSat * 100) : 0,
    boysMeanScore: boysSat > 0 ? r1(boysScoreSum / boysSat) : 0,
    girlsMeanScore: girlsSat > 0 ? r1(girlsScoreSum / girlsSat) : 0,
    boysAbsentRate: totalBoysEntries > 0 ? r1(boysAbsent / totalBoysEntries * 100) : 0,
    girlsAbsentRate: totalGirlsEntries > 0 ? r1(girlsAbsent / totalGirlsEntries * 100) : 0,
    genderGap: r1(girlsPassRate - boysPassRate)
  };
}
async function buildResultComparisonAnalysis(params) {
  const {
    scopeLabel,
    schoolIds,
    selectedSchoolId = null,
    teacherId = null,
    studentId = null,
    academicYear: requestedYear,
    gradeLevel: requestedGrade,
    assessmentType: rawAssessment = "Consolidated",
    schoolOptions
  } = params;
  const assessmentType = rawAssessment === "Consolidated" || ASSESSMENT_TYPES.includes(rawAssessment) ? rawAssessment : "Consolidated";
  const targetSchoolIds = selectedSchoolId && schoolIds.includes(selectedSchoolId) ? [selectedSchoolId] : schoolIds;
  if (targetSchoolIds.length === 0) {
    return {
      scopeLabel,
      assessmentType,
      availableYears: ["2026"],
      availableGrades: [],
      selectedTermYear: requestedYear || "2026",
      selectedGrade: requestedGrade || "",
      schools: schoolOptions,
      selectedSchoolId,
      yearComparison: [],
      periodDelta: null,
      yearNarrative: "No schools or marks are currently assigned to this scope.",
      yearGuidance: ["Enroll learners and record term marks to generate Year-over-Year analytics."],
      gradeTermGender: [],
      termGenderNarrative: "No grade-level term data is available yet.",
      termGenderGuidance: ["Once marks are captured across Term 1\u20133, gender-disaggregated term trends will display here."],
      learnerSummary: null
    };
  }
  const [enrRows, markRows, stuRows, subRows, assignRows] = await Promise.all([
    db.select().from(studentEnrollments3).where((0, import_drizzle_orm9.inArray)(studentEnrollments3.schoolId, targetSchoolIds)),
    db.select().from(marks3).where((0, import_drizzle_orm9.inArray)(marks3.schoolId, targetSchoolIds)),
    db.select().from(students3).where((0, import_drizzle_orm9.inArray)(students3.schoolId, targetSchoolIds)),
    db.select().from(subjects3).where((0, import_drizzle_orm9.inArray)(subjects3.schoolId, targetSchoolIds)),
    teacherId ? db.select().from(teacherAssignments3).where(
      (0, import_drizzle_orm9.and)(
        (0, import_drizzle_orm9.inArray)(teacherAssignments3.schoolId, targetSchoolIds),
        (0, import_drizzle_orm9.eq)(teacherAssignments3.teacherId, teacherId)
      )
    ) : Promise.resolve([])
  ]);
  const studentMap = new Map(stuRows.map((s) => [s.id, s]));
  const subjectMap = new Map(subRows.map((s) => [s.id, s]));
  const enrMap = new Map(enrRows.map((e) => [e.id, e]));
  const allowedTeacherScopes = teacherId ? new Set(assignRows.map((a) => `${a.schoolId}|${a.gradeLevel}|${a.className}|${a.subjectId}`)) : null;
  const scopedEnrollments = enrRows.filter((e) => {
    if (allowedTeacherScopes) {
      return assignRows.some(
        (a) => a.schoolId === e.schoolId && a.gradeLevel === e.gradeLevel && a.className === e.className
      );
    }
    return true;
  });
  const availableYears = Array.from(
    /* @__PURE__ */ new Set([
      ...scopedEnrollments.map((e) => e.academicYear),
      ...markRows.map((m) => m.academicYear)
    ])
  ).filter(Boolean).sort((a, b) => b.localeCompare(a));
  const availableGrades = Array.from(
    new Set(scopedEnrollments.map((e) => e.gradeLevel))
  ).filter(Boolean).sort(compareZambianGrades);
  const effectiveYears = availableYears.length > 0 ? availableYears : ["2026"];
  const selectedTermYear = requestedYear && effectiveYears.includes(requestedYear) ? requestedYear : effectiveYears[0];
  const selectedGrade = requestedGrade && availableGrades.includes(requestedGrade) ? requestedGrade : availableGrades[0] || "";
  const activeAssessmentsByClassSubject = /* @__PURE__ */ new Map();
  for (const m of markRows) {
    const enr = enrMap.get(m.enrollmentId);
    if (!enr) continue;
    const key = `${m.schoolId}|${m.academicYear}|${m.term}|${enr.gradeLevel}|${m.className}|${m.subjectId}`;
    const list = activeAssessmentsByClassSubject.get(key) ?? [];
    if (!list.includes(m.assessmentType)) list.push(m.assessmentType);
    activeAssessmentsByClassSubject.set(key, list);
  }
  const groupedMarks = /* @__PURE__ */ new Map();
  for (const m of markRows) {
    const enr = enrMap.get(m.enrollmentId);
    if (!enr) continue;
    if (allowedTeacherScopes) {
      const scopeKey = `${m.schoolId}|${enr.gradeLevel}|${m.className}|${m.subjectId}`;
      if (!allowedTeacherScopes.has(scopeKey)) continue;
    }
    const key = `${m.enrollmentId}|${m.subjectId}|${m.academicYear}|${m.term}`;
    let bucket = groupedMarks.get(key);
    if (!bucket) {
      bucket = {
        schoolId: m.schoolId,
        enrollmentId: m.enrollmentId,
        studentId: m.studentId,
        subjectId: m.subjectId,
        academicYear: m.academicYear,
        term: m.term,
        gradeLevel: enr.gradeLevel,
        className: m.className,
        byAssessment: {}
      };
      groupedMarks.set(key, bucket);
    }
    bucket.byAssessment[m.assessmentType] = {
      score: m.score,
      absent: m.absent,
      assessmentType: m.assessmentType
    };
  }
  const evaluatedAll = [];
  const learnerAllEntries = [];
  for (const bucket of groupedMarks.values()) {
    const stu = studentMap.get(bucket.studentId);
    if (!stu) continue;
    const sub = subjectMap.get(bucket.subjectId);
    const isPrim = isPrimaryGrade(bucket.gradeLevel);
    const gender = stu.gender.toLowerCase().startsWith("f") ? "Female" : "Male";
    let finalScore = "X";
    if (assessmentType === "Consolidated") {
      const classSubKey = `${bucket.schoolId}|${bucket.academicYear}|${bucket.term}|${bucket.gradeLevel}|${bucket.className}|${bucket.subjectId}`;
      const activeList = activeAssessmentsByClassSubject.get(classSubKey) ?? [];
      finalScore = calculateSubjectAverage(bucket.byAssessment, activeList);
    } else {
      const raw = bucket.byAssessment[assessmentType];
      if (raw && !isAbsentMark(raw.score, raw.absent) && raw.score !== null) {
        finalScore = Math.round(Number(raw.score));
      } else if (!raw) {
        continue;
      }
    }
    const gp = getGradeAndPoint(finalScore, isPrim);
    const entry = {
      academicYear: bucket.academicYear,
      term: bucket.term,
      gradeLevel: bucket.gradeLevel,
      subjectId: bucket.subjectId,
      subjectName: sub?.subjectName || "Subject",
      studentId: bucket.studentId,
      gender,
      absent: finalScore === "X",
      score: finalScore === "X" ? null : finalScore,
      passed: gp.passed,
      quality: gp.numericPoint !== null && gp.numericPoint <= (isPrim ? 3 : 6)
    };
    evaluatedAll.push(entry);
    if (studentId && bucket.studentId === studentId) {
      learnerAllEntries.push(entry);
    }
  }
  const chronoYears = [...effectiveYears].sort((a, b) => a.localeCompare(b));
  const yearComparison = [];
  for (const yr of chronoYears) {
    const yrEnrollments = scopedEnrollments.filter((e) => e.academicYear === yr);
    const uniqueStuIds = new Set(yrEnrollments.map((e) => e.studentId));
    let enrolledM = 0;
    let enrolledF = 0;
    for (const sId of uniqueStuIds) {
      const stu = studentMap.get(sId);
      if (!stu) continue;
      if (stu.gender.toLowerCase().startsWith("f")) enrolledF++;
      else enrolledM++;
    }
    const yrEntries = evaluatedAll.filter((e) => e.academicYear === yr);
    const stats = summarizeEvaluatedBucket(yrEntries);
    if (yrEntries.length > 0 || yrEnrollments.length > 0) {
      yearComparison.push({
        academicYear: yr,
        enrolledM,
        enrolledF,
        enrolledTotal: enrolledM + enrolledF,
        satEntries: stats.satEntries,
        absentEntries: stats.absentEntries,
        absentRate: stats.absentRate,
        overallPassRate: stats.overallPassRate,
        qualityPassRate: stats.qualityPassRate,
        meanScore: stats.meanScore,
        boysSat: stats.boysSat,
        girlsSat: stats.girlsSat,
        boysPassRate: stats.boysPassRate,
        girlsPassRate: stats.girlsPassRate,
        boysQualityRate: stats.boysQualityRate,
        girlsQualityRate: stats.girlsQualityRate,
        boysMeanScore: stats.boysMeanScore,
        girlsMeanScore: stats.girlsMeanScore,
        boysAbsentRate: stats.boysAbsentRate,
        girlsAbsentRate: stats.girlsAbsentRate,
        genderGap: stats.genderGap
      });
    }
  }
  let periodDelta = null;
  let yearNarrative = "";
  const yearGuidance = [];
  const withDataYears = yearComparison.filter((y) => y.satEntries > 0);
  if (withDataYears.length >= 2) {
    const prev = withDataYears[withDataYears.length - 2];
    const curr = withDataYears[withDataYears.length - 1];
    const passDelta = r1(curr.overallPassRate - prev.overallPassRate);
    const qualityDelta = r1(curr.qualityPassRate - prev.qualityPassRate);
    const meanDelta = r1(curr.meanScore - prev.meanScore);
    const absentDelta = r1(curr.absentRate - prev.absentRate);
    const boysPassDelta = r1(curr.boysPassRate - prev.boysPassRate);
    const girlsPassDelta = r1(curr.girlsPassRate - prev.girlsPassRate);
    periodDelta = {
      fromYear: prev.academicYear,
      toYear: curr.academicYear,
      passDelta,
      qualityDelta,
      meanDelta,
      absentDelta,
      boysPassDelta,
      girlsPassDelta
    };
    const direction = passDelta >= 2 ? "improved strongly" : passDelta > 0 ? "improved modestly" : passDelta <= -2 ? "declined noticeably" : passDelta < 0 ? "dipped slightly" : "remained steady";
    const spanLabel = `${prev.academicYear}\u2013${curr.academicYear}`;
    yearNarrative = `Period ${spanLabel} performance has ${direction}: overall pass rate moved from ${prev.overallPassRate}% to ${curr.overallPassRate}% (${passDelta >= 0 ? "+" : ""}${passDelta} pp), quality pass rate moved from ${prev.qualityPassRate}% to ${curr.qualityPassRate}% (${qualityDelta >= 0 ? "+" : ""}${qualityDelta} pp), and mean score moved from ${prev.meanScore}% to ${curr.meanScore}%.`;
    if (passDelta < 0 || qualityDelta < 0) {
      yearGuidance.push(
        `Reverse the ${spanLabel} pass-rate decline by scheduling targeted revision clinics and mid-term diagnostic checks before final assessments.`
      );
    } else {
      yearGuidance.push(
        `Sustain the ${spanLabel} upward momentum by institutionalizing peer department reviews and early continuous-assessment monitoring.`
      );
    }
    if (Math.abs(curr.genderGap) >= 5) {
      const laggingGender = curr.genderGap < 0 ? "Girls" : "Boys";
      yearGuidance.push(
        `${laggingGender} trailed by ${Math.abs(curr.genderGap)} percentage points in ${curr.academicYear} (Boys ${curr.boysPassRate}% vs Girls ${curr.girlsPassRate}%) \u2014 prioritize gender-responsive mentoring and attendance tracking.`
      );
    }
    if (curr.absentRate >= 5) {
      yearGuidance.push(
        `Exam absenteeism reached ${curr.absentRate}% in ${curr.academicYear} (Boys ${curr.boysAbsentRate}% vs Girls ${curr.girlsAbsentRate}%). Enforce pre-exam attendance follow-ups.`
      );
    }
    const latestYearEntries = evaluatedAll.filter(
      (e) => e.academicYear === curr.academicYear && !e.absent
    );
    const bySub = /* @__PURE__ */ new Map();
    for (const e of latestYearEntries) {
      const cur = bySub.get(e.subjectName) ?? { sat: 0, passed: 0 };
      cur.sat++;
      if (e.passed) cur.passed++;
      bySub.set(e.subjectName, cur);
    }
    const weakest = Array.from(bySub.entries()).map(([name, v]) => ({ name, rate: v.sat > 0 ? r1(v.passed / v.sat * 100) : 0 })).sort((a, b) => a.rate - b.rate)[0];
    if (weakest && weakest.rate < 65) {
      yearGuidance.push(
        `${weakest.name} is the lowest-performing subject in ${curr.academicYear} at ${weakest.rate}% pass rate \u2014 allocate remedial contact hours and teaching aids.`
      );
    }
  } else if (withDataYears.length === 1) {
    const only = withDataYears[0];
    yearNarrative = `Academic Year ${only.academicYear} baseline recorded ${only.overallPassRate}% overall pass rate, ${only.qualityPassRate}% quality pass rate, and ${only.meanScore}% mean score across ${only.satEntries} subject entries (Boys ${only.boysPassRate}% vs Girls ${only.girlsPassRate}%).`;
    yearGuidance.push(
      `Maintain ${only.academicYear} baseline records and capture subsequent academic years to unlock multi-year delta tracking.`
    );
    if (only.absentRate > 0) {
      yearGuidance.push(
        `Monitor absenteeism (${only.absentRate}% overall; Boys ${only.boysAbsentRate}%, Girls ${only.girlsAbsentRate}%) ahead of end-of-term examinations.`
      );
    }
  } else {
    yearNarrative = "No marked examination entries exist yet for Year-over-Year comparison.";
    yearGuidance.push("Capture Test 1, Test 2, or End of Term marks to activate Year-over-Year decision insights.");
  }
  const gradeTermEntries = evaluatedAll.filter(
    (e) => e.academicYear === selectedTermYear && (!selectedGrade || e.gradeLevel === selectedGrade)
  );
  const gradeTermGender = TERMS.map((termName) => {
    const entries = gradeTermEntries.filter((e) => e.term === termName);
    const stats = summarizeEvaluatedBucket(entries);
    return {
      term: termName,
      satEntries: stats.satEntries,
      absentEntries: stats.absentEntries,
      absentRate: stats.absentRate,
      overallPassRate: stats.overallPassRate,
      qualityPassRate: stats.qualityPassRate,
      meanScore: stats.meanScore,
      boysSat: stats.boysSat,
      girlsSat: stats.girlsSat,
      boysPassRate: stats.boysPassRate,
      girlsPassRate: stats.girlsPassRate,
      boysQualityRate: stats.boysQualityRate,
      girlsQualityRate: stats.girlsQualityRate,
      boysMeanScore: stats.boysMeanScore,
      girlsMeanScore: stats.girlsMeanScore,
      boysAbsentRate: stats.boysAbsentRate,
      girlsAbsentRate: stats.girlsAbsentRate,
      genderGap: stats.genderGap
    };
  });
  const activeTerms = gradeTermGender.filter((t) => t.satEntries > 0);
  const gradeDisplay = selectedGrade || "All Grades";
  let termGenderNarrative = "";
  const termGenderGuidance = [];
  if (activeTerms.length >= 2) {
    const first = activeTerms[0];
    const last = activeTerms[activeTerms.length - 1];
    const boysDelta = r1(last.boysPassRate - first.boysPassRate);
    const girlsDelta = r1(last.girlsPassRate - first.girlsPassRate);
    const overallDelta = r1(last.overallPassRate - first.overallPassRate);
    const trendWord = overallDelta >= 2 ? "progressed upward" : overallDelta <= -2 ? "slipped" : "held steady";
    termGenderNarrative = `In ${selectedTermYear} (${gradeDisplay}), performance ${trendWord} from ${first.term} (${first.overallPassRate}% overall: Boys ${first.boysPassRate}%, Girls ${first.girlsPassRate}%) to ${last.term} (${last.overallPassRate}% overall: Boys ${last.boysPassRate}%, Girls ${last.girlsPassRate}%). Across this span, Boys shifted ${boysDelta >= 0 ? "+" : ""}${boysDelta} pp and Girls shifted ${girlsDelta >= 0 ? "+" : ""}${girlsDelta} pp.`;
    if (Math.abs(last.genderGap) >= 5) {
      const trailing = last.genderGap < 0 ? "Girls" : "Boys";
      termGenderGuidance.push(
        `In ${last.term}, ${trailing} lagged by ${Math.abs(last.genderGap)} pp in ${gradeDisplay}. Deploy targeted study support for ${trailing.toLowerCase()} learners.`
      );
    } else {
      termGenderGuidance.push(
        `Gender parity in ${gradeDisplay} (${last.term}) is balanced within ${Math.abs(last.genderGap)} pp (Boys ${last.boysPassRate}% vs Girls ${last.girlsPassRate}%).`
      );
    }
    const peakAbsentTerm = [...activeTerms].sort((a, b) => b.absentRate - a.absentRate)[0];
    if (peakAbsentTerm && peakAbsentTerm.absentRate >= 3) {
      termGenderGuidance.push(
        `Highest absenteeism in ${gradeDisplay} occurred in ${peakAbsentTerm.term} (${peakAbsentTerm.absentRate}% \u2014 Boys ${peakAbsentTerm.boysAbsentRate}%, Girls ${peakAbsentTerm.girlsAbsentRate}%). Coordinate parent check-ins prior to exams.`
      );
    }
  } else if (activeTerms.length === 1) {
    const only = activeTerms[0];
    termGenderNarrative = `In ${selectedTermYear} (${gradeDisplay}), ${only.term} shows ${only.overallPassRate}% overall pass rate \u2014 Boys ${only.boysPassRate}% (mean ${only.boysMeanScore}%) vs Girls ${only.girlsPassRate}% (mean ${only.girlsMeanScore}%).`;
    termGenderGuidance.push(
      `Record ${selectedTermYear} marks for Term 2 and Term 3 in ${gradeDisplay} to evaluate full within-grade term-by-gender progression.`
    );
    if (Math.abs(only.genderGap) >= 5) {
      const trailing = only.genderGap < 0 ? "Girls" : "Boys";
      termGenderGuidance.push(
        `${trailing} trail by ${Math.abs(only.genderGap)} pp in ${only.term}; schedule targeted remedial coaching.`
      );
    }
  } else {
    termGenderNarrative = `No assessment marks recorded for ${gradeDisplay} in ${selectedTermYear}.`;
    termGenderGuidance.push(`Select another grade or academic year, or enter marks for ${gradeDisplay} in ${selectedTermYear}.`);
  }
  let learnerSummary = null;
  if (studentId) {
    const stu = studentMap.get(studentId);
    if (stu) {
      const stuEnrByYear = new Map(
        enrRows.filter((e) => e.studentId === studentId).map((e) => [e.academicYear, e])
      );
      const yearPoints = chronoYears.map((yr) => {
        const entries = learnerAllEntries.filter((e) => e.academicYear === yr && !e.absent && e.score !== null);
        const gradeLevel = stuEnrByYear.get(yr)?.gradeLevel || entries[0]?.gradeLevel || "";
        const passed = entries.filter((e) => e.passed).length;
        const meanScore = entries.length > 0 ? r1(entries.reduce((s, e) => s + (e.score ?? 0), 0) / entries.length) : 0;
        const passRate = entries.length > 0 ? r1(passed / entries.length * 100) : 0;
        return {
          academicYear: yr,
          gradeLevel,
          meanScore,
          passRate,
          subjectsSat: entries.length,
          subjectsPassed: passed
        };
      }).filter((y) => y.subjectsSat > 0 || stuEnrByYear.has(y.academicYear));
      const termPoints = TERMS.map((termName) => {
        const entries = learnerAllEntries.filter(
          (e) => e.academicYear === selectedTermYear && e.term === termName && (!selectedGrade || e.gradeLevel === selectedGrade) && !e.absent && e.score !== null
        );
        const passed = entries.filter((e) => e.passed).length;
        const meanScore = entries.length > 0 ? r1(entries.reduce((s, e) => s + (e.score ?? 0), 0) / entries.length) : 0;
        const passRate = entries.length > 0 ? r1(passed / entries.length * 100) : 0;
        return {
          term: termName,
          gradeLevel: selectedGrade || stuEnrByYear.get(selectedTermYear)?.gradeLevel || "",
          meanScore,
          passRate,
          subjectsSat: entries.length,
          subjectsPassed: passed
        };
      });
      const activeYearPoints = yearPoints.filter((y) => y.subjectsSat > 0);
      const studentDisplayName = stu.fullName.trim().replace(/\s+/g, " ").toUpperCase();
      let personalNarrative = `${studentDisplayName} has not yet sat enough assessments for a multi-year personal comparison.`;
      if (activeYearPoints.length >= 2) {
        const prev = activeYearPoints[activeYearPoints.length - 2];
        const curr = activeYearPoints[activeYearPoints.length - 1];
        const diff = r1(curr.meanScore - prev.meanScore);
        personalNarrative = `From ${prev.academicYear} (${prev.gradeLevel}: ${prev.meanScore}% mean, ${prev.passRate}% pass) to ${curr.academicYear} (${curr.gradeLevel}: ${curr.meanScore}% mean, ${curr.passRate}% pass), ${studentDisplayName}'s personal average ${diff >= 1.5 ? "improved" : diff <= -1.5 ? "declined" : "stayed consistent"} (${diff >= 0 ? "+" : ""}${diff} percentage points).`;
      } else if (activeYearPoints.length === 1) {
        const only = activeYearPoints[0];
        personalNarrative = `In ${only.academicYear} (${only.gradeLevel}), ${studentDisplayName} achieved a ${only.meanScore}% mean score and passed ${only.subjectsPassed} of ${only.subjectsSat} subjects (${only.passRate}%).`;
      }
      learnerSummary = {
        studentName: studentDisplayName,
        studentIdNumber: stu.studentIdNumber,
        gender: stu.gender,
        yearPoints,
        termPoints,
        personalNarrative
      };
    }
  }
  return {
    scopeLabel,
    assessmentType,
    availableYears: effectiveYears,
    availableGrades,
    selectedTermYear,
    selectedGrade,
    schools: schoolOptions,
    selectedSchoolId,
    yearComparison,
    periodDelta,
    yearNarrative,
    yearGuidance,
    gradeTermGender,
    termGenderNarrative,
    termGenderGuidance,
    learnerSummary
  };
}

// src/routes/helpers.ts
function sendServerError(res, label, err) {
  console.error(label, err);
  const dbCode = err?.code ?? err?.cause?.code;
  if (dbCode === "23505" || dbCode === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "A record with this value already exists." });
  }
  if (dbCode === "23503" || dbCode === "ER_ROW_IS_REFERENCED_2" || dbCode === "ER_NO_REFERENCED_ROW_2" || dbCode === "ER_ROW_IS_REFERENCED" || dbCode === "ER_NO_REFERENCED_ROW") {
    return res.status(409).json({
      error: "This record cannot be modified or removed because other records depend on it."
    });
  }
  if (dbCode === "22P02" || dbCode === "ER_TRUNCATED_WRONG_VALUE" || dbCode === "ER_TRUNCATED_WRONG_VALUE_FOR_FIELD" || dbCode === "ER_BAD_NULL_ERROR") {
    return res.status(400).json({ error: "Invalid identifier or input format provided." });
  }
  if (dbCode === "ECONNREFUSED" || dbCode === "ENOTFOUND" || dbCode === "ETIMEDOUT" || dbCode === "28P01" || dbCode === "3D000" || dbCode === "ER_ACCESS_DENIED_ERROR" || dbCode === "ER_DBACCESS_DENIED_ERROR" || dbCode === "ER_BAD_DB_ERROR" || dbCode === "PROTOCOL_CONNECTION_LOST") {
    return res.status(503).json({
      error: "Cloud database is temporarily unavailable. Check DATABASE_URL in environment settings."
    });
  }
  return res.status(500).json({ error: "An unexpected server error occurred. Please try again." });
}
function requireRole(req, res, role) {
  if (!req.dbUser || req.dbUser.linkedRole !== role) {
    res.status(403).json({ error: `Forbidden: Requires ${role} portal access.` });
    return false;
  }
  return true;
}
function parsePositiveInt(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}
function roundToOneDecimal(value) {
  return Math.round(value * 10) / 10;
}
function toUpperName(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ").toUpperCase();
}

// src/routes/adminRoutes.ts
var WEAK_SECRET_CODES = /* @__PURE__ */ new Set([
  "0000",
  "1111",
  "2222",
  "3333",
  "4444",
  "5555",
  "6666",
  "7777",
  "8888",
  "9999",
  "1234",
  "4321",
  "2345",
  "3456",
  "4567",
  "5678",
  "6789",
  "9876",
  "0123"
]);
function generateMemorableSecretCode() {
  for (let i = 0; i < 30; i++) {
    const pattern = import_crypto3.default.randomInt(0, 4);
    const a = import_crypto3.default.randomInt(1, 10);
    let b = import_crypto3.default.randomInt(0, 10);
    if (b === a) b = (a + 3) % 10;
    let code = "";
    if (pattern === 0) {
      code = `${a}${b}${a}${b}`;
    } else if (pattern === 1) {
      code = `${a}${a}${b}${b}`;
    } else if (pattern === 2) {
      code = `${a}${b}${b}${a}`;
    } else {
      const c = b === 0 ? (a + 4) % 9 + 1 : b;
      code = `${a}0${c}0`;
    }
    if (!WEAK_SECRET_CODES.has(code) && /^\d{4}$/.test(code)) {
      return code;
    }
  }
  return `${import_crypto3.default.randomInt(2, 9)}${import_crypto3.default.randomInt(1, 9)}`.repeat(2);
}
async function verifyAdminSecretWithLockout(adminRow, providedCode) {
  if (adminRow.secretLockedUntil && adminRow.secretLockedUntil > /* @__PURE__ */ new Date()) {
    const minsLeft = Math.max(
      1,
      Math.ceil((adminRow.secretLockedUntil.getTime() - Date.now()) / 6e4)
    );
    return {
      ok: false,
      status: 429,
      error: `Too many incorrect secret code attempts. Try again in ${minsLeft} minute(s).`
    };
  }
  if (!adminRow.secretCodeHash) {
    return {
      ok: false,
      status: 400,
      error: "No secret proof code is configured yet. Complete setup first."
    };
  }
  const matches = await import_bcryptjs3.default.compare(providedCode, adminRow.secretCodeHash);
  if (!matches) {
    const nextAttempts = (adminRow.secretVerifyAttempts ?? 0) + 1;
    if (nextAttempts >= 5) {
      await db.update(admins3).set({
        secretVerifyAttempts: 0,
        secretLockedUntil: new Date(Date.now() + 15 * 60 * 1e3)
      }).where((0, import_drizzle_orm10.eq)(admins3.id, adminRow.id));
      return {
        ok: false,
        status: 429,
        error: "Too many failed secret code attempts. Verification locked for 15 minutes."
      };
    }
    await db.update(admins3).set({ secretVerifyAttempts: nextAttempts }).where((0, import_drizzle_orm10.eq)(admins3.id, adminRow.id));
    return {
      ok: false,
      status: 401,
      error: `Incorrect secret proof code. ${5 - nextAttempts} attempt(s) left before lockout.`
    };
  }
  await db.update(admins3).set({ secretVerifyAttempts: 0, secretLockedUntil: null }).where((0, import_drizzle_orm10.eq)(admins3.id, adminRow.id));
  return { ok: true };
}
async function wipeDemoPlatformDefaults() {
  const demoSchoolsList = await db.select({ id: schools3.id }).from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDemo, 1));
  const demoSchoolIds = demoSchoolsList.map((s) => s.id);
  if (demoSchoolIds.length > 0) {
    await db.delete(trustedDevices3).where((0, import_drizzle_orm10.inArray)(trustedDevices3.schoolId, demoSchoolIds));
    await db.update(users3).set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null }).where((0, import_drizzle_orm10.inArray)(users3.linkedSchoolId, demoSchoolIds));
  }
  const deletedSchools = await deleteReturning(db, schools3, (0, import_drizzle_orm10.eq)(schools3.isDemo, 1));
  const deletedDebs = await deleteReturning(db, debsOfficers3, (0, import_drizzle_orm10.eq)(debsOfficers3.isDemo, 1));
  const deletedPeo = await deleteReturning(db, peoOfficers3, (0, import_drizzle_orm10.eq)(peoOfficers3.isDemo, 1));
  const deletedDistrictAdmins = await deleteReturning(db, districtAdmins3, (0, import_drizzle_orm10.eq)(districtAdmins3.isDemo, 1));
  const deletedRequests = await deleteReturning(db, demoVersionRequests3, void 0);
  return {
    demoSchoolsRemoved: deletedSchools.length,
    demoDebsRemoved: deletedDebs.length,
    demoPeoRemoved: deletedPeo.length,
    demoDistrictAdminsRemoved: deletedDistrictAdmins.length,
    demoRequestsRemoved: deletedRequests.length
  };
}
var adminRouter = (0, import_express.Router)();
async function getAdminActorName(req) {
  const entityId = req.dbUser?.linkedEntityId ?? null;
  if (entityId) {
    const [row] = await db.select({ id: admins3.id, fullName: admins3.fullName }).from(admins3).where((0, import_drizzle_orm10.eq)(admins3.id, entityId)).limit(1);
    if (row) return { id: row.id, name: toUpperName(row.fullName) };
  }
  return { id: entityId, name: toUpperName(req.dbUser?.displayName || req.dbUser?.email || "Super Admin") };
}
async function logAdminAction(req, action, targetType, targetId, targetName, details) {
  const actor = await getAdminActorName(req);
  await db.insert(adminAuditLogs3).values({
    adminId: actor.id,
    adminName: actor.name,
    actorRole: "admin",
    action,
    targetType,
    targetId,
    targetName,
    details: details ?? null
  });
}
async function revokeSchoolSessions(schoolId) {
  await db.update(users3).set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null }).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(users3.linkedSchoolId, schoolId), (0, import_drizzle_orm10.ne)(users3.linkedRole, "admin")));
}
async function revokeEntitySessions(role, entityId) {
  await db.update(users3).set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null }).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(users3.linkedRole, role), (0, import_drizzle_orm10.eq)(users3.linkedEntityId, entityId)));
}
async function evaluateSchoolsCompliance(targetSchoolId) {
  const schoolQuery = targetSchoolId ? db.select().from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0), (0, import_drizzle_orm10.eq)(schools3.id, targetSchoolId))) : db.select().from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0)).orderBy((0, import_drizzle_orm10.asc)(schools3.schoolName));
  const [
    schoolRows,
    allPayments,
    allSubs,
    allHt,
    allIt,
    allTeachers,
    allStudents,
    allParents,
    allSubjects,
    allMarks
  ] = await Promise.all([
    schoolQuery,
    db.select().from(schoolPayments3),
    db.select().from(schoolPaymentSubmissions3),
    db.select().from(headteachers3),
    db.select().from(schoolIt3),
    db.select().from(teachers3),
    db.select().from(students3),
    db.select().from(parents3),
    db.select().from(subjects3),
    db.select({ id: marks3.id, schoolId: marks3.schoolId }).from(marks3)
  ]);
  return schoolRows.map((s) => {
    const sp = allPayments.filter((p) => p.schoolId === s.id);
    const outstandingBalance = 0;
    const pendingSubmissions = 0;
    const hts = allHt.filter((h) => h.schoolId === s.id);
    const its = allIt.filter((i) => i.schoolId === s.id);
    const ts = allTeachers.filter((t) => t.schoolId === s.id);
    const stus = allStudents.filter((st) => st.schoolId === s.id);
    const pars = allParents.filter((pr) => pr.schoolId === s.id);
    const subs = allSubjects.filter((sb) => sb.schoolId === s.id);
    const mks = allMarks.filter((mk) => mk.schoolId === s.id);
    const pendingResetsCount = hts.filter((h) => h.requiresReset === 1 || h.mustChangePassword === 1).length + its.filter((i) => i.requiresReset === 1 || i.forcePasswordChange === 1).length + ts.filter((t) => t.requiresReset === 1).length + pars.filter((p) => p.requiresReset === 1).length;
    const issues = [];
    if (hts.length === 0) {
      issues.push({
        severity: "critical",
        area: "Leadership",
        message: "No Headteacher account provisioned"
      });
    }
    if (its.length === 0) {
      issues.push({
        severity: "critical",
        area: "IT Administration",
        message: "No School IT Officer account provisioned"
      });
    }
    if (s.gradeSetupDone !== 1 || subs.length === 0) {
      issues.push({
        severity: stus.length > 0 ? "critical" : "warning",
        area: "Academic Setup",
        message: "Grade structure or curriculum subjects incomplete"
      });
    }
    if (pendingResetsCount > 0) {
      issues.push({
        severity: "warning",
        area: "Security",
        message: `${pendingResetsCount} staff/parent account(s) pending password reset`
      });
    }
    const hasCritical = issues.some((i) => i.severity === "critical");
    const recommendedStatus = hasCritical ? "non_compliant" : issues.length > 0 ? "warning" : "compliant";
    return {
      schoolId: s.id,
      schoolName: s.schoolName,
      schoolCode: s.schoolCode,
      schoolLevel: s.schoolLevel,
      district: s.district,
      isSuspended: s.isSuspended,
      suspensionReason: s.suspensionReason,
      complianceStatus: s.complianceStatus,
      complianceNotes: s.complianceNotes,
      lastCheckedAt: s.lastCheckedAt,
      recommendedStatus,
      outstandingBalance,
      pendingSubmissions,
      headteachersCount: hts.length,
      schoolItCount: its.length,
      teachersCount: ts.length,
      studentsCount: stus.length,
      subjectsCount: subs.length,
      marksCount: mks.length,
      pendingResetsCount,
      gradeSetupDone: s.gradeSetupDone === 1,
      issues
    };
  });
}
adminRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const [
      allSchools,
      allPayments,
      allSubmissions,
      recentLogs,
      [{ value: adminsCount }],
      [{ value: districtAdminsCount }],
      [{ value: peoCount }],
      [{ value: debsCount }]
    ] = await Promise.all([
      db.select().from(schools3).orderBy((0, import_drizzle_orm10.asc)(schools3.schoolName)),
      db.select().from(schoolPayments3),
      db.select().from(schoolPaymentSubmissions3).orderBy((0, import_drizzle_orm10.desc)(schoolPaymentSubmissions3.submittedAt)),
      db.select().from(adminAuditLogs3).orderBy((0, import_drizzle_orm10.desc)(adminAuditLogs3.createdAt)).limit(15),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(admins3),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(districtAdmins3),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(peoOfficers3),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(debsOfficers3)
    ]);
    const liveSchools = allSchools.filter((s) => s.isDeleted === 0);
    const liveSchoolIds = liveSchools.map((s) => s.id);
    const liveSchoolIdSet = new Set(liveSchoolIds);
    const [
      [{ value: teachersCount }],
      [{ value: studentsCount }],
      [{ value: parentsCount }],
      [{ value: headteachersCount }],
      [{ value: schoolItCount }],
      [{ value: htResets }],
      [{ value: itResets }],
      [{ value: tResets }],
      [{ value: pResets }]
    ] = liveSchoolIds.length ? await Promise.all([
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(teachers3).where((0, import_drizzle_orm10.inArray)(teachers3.schoolId, liveSchoolIds)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(students3).where((0, import_drizzle_orm10.inArray)(students3.schoolId, liveSchoolIds)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(parents3).where((0, import_drizzle_orm10.inArray)(parents3.schoolId, liveSchoolIds)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(headteachers3).where((0, import_drizzle_orm10.inArray)(headteachers3.schoolId, liveSchoolIds)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(schoolIt3).where((0, import_drizzle_orm10.inArray)(schoolIt3.schoolId, liveSchoolIds)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(headteachers3).where(
        (0, import_drizzle_orm10.and)(
          (0, import_drizzle_orm10.inArray)(headteachers3.schoolId, liveSchoolIds),
          (0, import_drizzle_orm10.or)((0, import_drizzle_orm10.eq)(headteachers3.requiresReset, 1), (0, import_drizzle_orm10.eq)(headteachers3.mustChangePassword, 1))
        )
      ),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(schoolIt3).where(
        (0, import_drizzle_orm10.and)(
          (0, import_drizzle_orm10.inArray)(schoolIt3.schoolId, liveSchoolIds),
          (0, import_drizzle_orm10.or)((0, import_drizzle_orm10.eq)(schoolIt3.requiresReset, 1), (0, import_drizzle_orm10.eq)(schoolIt3.forcePasswordChange, 1))
        )
      ),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(teachers3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.inArray)(teachers3.schoolId, liveSchoolIds), (0, import_drizzle_orm10.eq)(teachers3.requiresReset, 1))),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(parents3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.inArray)(parents3.schoolId, liveSchoolIds), (0, import_drizzle_orm10.eq)(parents3.requiresReset, 1)))
    ]) : [
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }]
    ];
    const activeSchools = liveSchools.filter((s) => s.isSuspended === 0).length;
    const suspendedSchools = liveSchools.filter((s) => s.isSuspended === 1).length;
    const removedSchools = allSchools.filter((s) => s.isDeleted === 1).length;
    const nonCompliantSchools = liveSchools.filter(
      (s) => s.complianceStatus === "non_compliant"
    ).length;
    const warningSchools = liveSchools.filter((s) => s.complianceStatus === "warning").length;
    res.json({
      stats: {
        activeSchools,
        suspendedSchools,
        removedSchools,
        nonCompliantSchools,
        warningSchools,
        totalSchools: liveSchools.length,
        totalDue: 0,
        totalPaid: 0,
        outstandingBalance: 0,
        pendingSubmissionsCount: 0,
        teachersCount: Number(teachersCount),
        studentsCount: Number(studentsCount),
        parentsCount: Number(parentsCount),
        headteachersCount: Number(headteachersCount),
        schoolItCount: Number(schoolItCount),
        adminsCount: Number(adminsCount),
        districtAdminsCount: Number(districtAdminsCount),
        peoCount: Number(peoCount),
        debsCount: Number(debsCount),
        pendingResets: Number(htResets) + Number(itResets) + Number(tResets) + Number(pResets)
      },
      submissions: [],
      recentLogs
    });
  } catch (err) {
    sendServerError(res, "Admin dashboard failed:", err);
  }
});
adminRouter.get("/schools", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const [plans, allSchools, paymentRows, submissionRows, allHt, allIt, allTeachers, allStudents] = await Promise.all([
      db.select().from(pricingPlans3).orderBy((0, import_drizzle_orm10.asc)(pricingPlans3.sortOrder)),
      db.select().from(schools3).orderBy((0, import_drizzle_orm10.asc)(schools3.schoolName)),
      db.select().from(schoolPayments3).orderBy((0, import_drizzle_orm10.desc)(schoolPayments3.id)),
      db.select().from(schoolPaymentSubmissions3),
      db.select({ id: headteachers3.id, schoolId: headteachers3.schoolId }).from(headteachers3),
      db.select({ id: schoolIt3.id, schoolId: schoolIt3.schoolId }).from(schoolIt3),
      db.select({ id: teachers3.id, schoolId: teachers3.schoolId }).from(teachers3),
      db.select({ id: students3.id, schoolId: students3.schoolId }).from(students3)
    ]);
    const planMap = new Map(plans.map((p) => [p.id, p]));
    const enrichSchool = (s) => {
      const sp = paymentRows.filter((p) => p.schoolId === s.id);
      const subs = submissionRows.filter(
        (sub) => sub.schoolId === s.id && sub.verificationStatus === "pending"
      );
      return {
        ...s,
        pricingPlan: s.pricingPlanId ? planMap.get(s.pricingPlanId) ?? null : null,
        amountDue: sp.reduce((sum, p) => sum + Number(p.amountDue || 0), 0),
        amountPaid: sp.reduce((sum, p) => sum + Number(p.amountPaid || 0), 0),
        paymentCount: sp.length,
        pendingSubmissions: subs.length,
        headteachersCount: allHt.filter((h) => h.schoolId === s.id).length,
        schoolItCount: allIt.filter((i) => i.schoolId === s.id).length,
        teachersCount: allTeachers.filter((t) => t.schoolId === s.id).length,
        studentsCount: allStudents.filter((st) => st.schoolId === s.id).length
      };
    };
    const enrichedActive = allSchools.filter((s) => s.isDeleted === 0).map(enrichSchool);
    const archivedSchools = allSchools.filter((s) => s.isDeleted === 1).map(enrichSchool);
    res.json({
      schools: enrichedActive,
      archivedSchools,
      pricingPlans: plans,
      payments: paymentRows
    });
  } catch (err) {
    sendServerError(res, "Admin schools fetch failed:", err);
  }
});
adminRouter.post("/schools", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolName = String(req.body?.schoolName ?? "").trim();
    const schoolCode = String(req.body?.schoolCode ?? "").trim().toUpperCase();
    const schoolLevel = String(req.body?.schoolLevel ?? "secondary").trim();
    const pricingPlanId = parsePositiveInt(req.body?.pricingPlanId) ?? null;
    const district = String(req.body?.district ?? "").trim();
    const province = String(req.body?.province ?? "").trim();
    const complianceStatus = String(req.body?.complianceStatus ?? "compliant").trim();
    const complianceNotes = String(req.body?.complianceNotes ?? "").trim() || null;
    if (!schoolName || !schoolCode || !province || !district) {
      return res.status(400).json({
        error: "Province, district, school name, and school center code are required."
      });
    }
    if (!["primary", "secondary", "both", "combined"].includes(schoolLevel)) {
      return res.status(400).json({ error: "Invalid school level." });
    }
    const [dupCode] = await db.select({ id: schools3.id, schoolName: schools3.schoolName, district: schools3.district }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0), import_drizzle_orm10.sql`LOWER(${schools3.schoolCode}) = LOWER(${schoolCode})`)).limit(1);
    if (dupCode) {
      return res.status(409).json({
        error: `School Center Code "${schoolCode}" is already registered to ${dupCode.schoolName} (${dupCode.district || "Unknown District"}).`
      });
    }
    await insertIgnore(db, zambiaDistricts3, { province, districtName: district, isCustom: 1 });
    const [created] = await insertReturning(db, schools3, {
      schoolName,
      schoolCode,
      schoolLevel,
      pricingPlanId,
      district,
      province,
      complianceStatus: ["compliant", "warning", "non_compliant"].includes(complianceStatus) ? complianceStatus : "compliant",
      complianceNotes
    });
    await logAdminAction(
      req,
      "Create School",
      "school",
      created.id,
      created.schoolName,
      `Code: ${schoolCode}, Level: ${schoolLevel}, Province: ${province}, District: ${district}`
    );
    res.status(201).json({ school: created });
  } catch (err) {
    sendServerError(res, "Create school failed:", err);
  }
});
adminRouter.put("/schools/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const schoolName = String(req.body?.schoolName ?? "").trim();
    const schoolCode = String(req.body?.schoolCode ?? "").trim().toUpperCase();
    const schoolLevel = String(req.body?.schoolLevel ?? "secondary").trim();
    const pricingPlanId = Number(req.body?.pricingPlanId || 0);
    const district = String(req.body?.district ?? "").trim();
    const province = String(req.body?.province ?? "").trim();
    const complianceStatus = String(req.body?.complianceStatus ?? "").trim();
    const complianceNotes = String(req.body?.complianceNotes ?? "").trim() || null;
    if (!schoolName || !schoolCode || !province || !district) {
      return res.status(400).json({
        error: "Province, district, school name, and school center code are required."
      });
    }
    const [existing] = await db.select().from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.id, id), (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))).limit(1);
    if (!existing) {
      return res.status(404).json({ error: "School not found." });
    }
    const [dupCode] = await db.select({ id: schools3.id, schoolName: schools3.schoolName, district: schools3.district }).from(schools3).where(
      (0, import_drizzle_orm10.and)(
        (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0),
        (0, import_drizzle_orm10.ne)(schools3.id, id),
        import_drizzle_orm10.sql`LOWER(${schools3.schoolCode}) = LOWER(${schoolCode})`
      )
    ).limit(1);
    if (dupCode) {
      return res.status(409).json({
        error: `School Center Code "${schoolCode}" is already assigned to ${dupCode.schoolName} (${dupCode.district || "Unknown District"}).`
      });
    }
    await insertIgnore(db, zambiaDistricts3, { province, districtName: district, isCustom: 1 });
    const [updated] = await updateReturning(
      db,
      schools3,
      {
        schoolName,
        schoolCode,
        schoolLevel,
        pricingPlanId: pricingPlanId || existing.pricingPlanId || null,
        district,
        province,
        complianceStatus: ["compliant", "warning", "non_compliant"].includes(complianceStatus) ? complianceStatus : existing.complianceStatus,
        complianceNotes
      },
      (0, import_drizzle_orm10.eq)(schools3.id, id)
    );
    await logAdminAction(
      req,
      "Update School",
      "school",
      updated.id,
      updated.schoolName,
      `Code: ${schoolCode}, Level: ${updated.schoolLevel}, Location: ${district}, ${province}`
    );
    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, "Update school failed:", err);
  }
});
adminRouter.post("/schools/:id/suspend", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const reason = String(req.body?.reason ?? "").trim() || "Non-compliance / Administrative suspension";
    const [updated] = await updateReturning(
      db,
      schools3,
      {
        isSuspended: 1,
        suspensionReason: reason,
        suspendedAt: /* @__PURE__ */ new Date(),
        complianceStatus: "non_compliant",
        complianceNotes: reason
      },
      (0, import_drizzle_orm10.eq)(schools3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "School not found." });
    await revokeSchoolSessions(id);
    await logAdminAction(req, "Suspend School", "school", id, updated.schoolName, reason);
    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, "Suspend school failed:", err);
  }
});
adminRouter.post("/schools/:id/activate", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const [updated] = await updateReturning(
      db,
      schools3,
      {
        isSuspended: 0,
        suspensionReason: null,
        suspendedAt: null,
        complianceStatus: "compliant",
        complianceNotes: "Cleared by Super Admin"
      },
      (0, import_drizzle_orm10.eq)(schools3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "School not found." });
    await logAdminAction(
      req,
      "Activate School",
      "school",
      id,
      updated.schoolName,
      "Suspension lifted & marked compliant"
    );
    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, "Activate school failed:", err);
  }
});
adminRouter.post("/schools/:id/restore", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const [updated] = await updateReturning(
      db,
      schools3,
      {
        isDeleted: 0,
        isSuspended: 0,
        suspensionReason: null,
        suspendedAt: null
      },
      (0, import_drizzle_orm10.eq)(schools3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "School not found." });
    await logAdminAction(
      req,
      "Restore School",
      "school",
      id,
      updated.schoolName,
      "Restored from archive to active registry"
    );
    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, "Restore school failed:", err);
  }
});
adminRouter.delete("/schools/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const mode = String(req.query.mode ?? req.body?.mode ?? "remove").trim();
    const [existing] = await db.select().from(schools3).where((0, import_drizzle_orm10.eq)(schools3.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "School not found." });
    await revokeSchoolSessions(id);
    if (mode === "permanent") {
      await db.delete(schools3).where((0, import_drizzle_orm10.eq)(schools3.id, id));
      await logAdminAction(
        req,
        "Permanently Delete School",
        "school",
        id,
        existing.schoolName,
        "Hard-deleted school and cascaded all records"
      );
      return res.json({ success: true, mode: "permanent" });
    }
    await db.update(schools3).set({
      isDeleted: 1,
      isSuspended: 0,
      complianceStatus: "non_compliant",
      complianceNotes: existing.complianceNotes || "Removed from active registry"
    }).where((0, import_drizzle_orm10.eq)(schools3.id, id));
    await logAdminAction(
      req,
      "Remove School",
      "school",
      id,
      existing.schoolName,
      "Moved to removed/archived institutions and revoked access"
    );
    res.json({ success: true, mode: "remove" });
  } catch (err) {
    sendServerError(res, "Remove/Delete school failed:", err);
  }
});
adminRouter.get("/compliance", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const checks = await evaluateSchoolsCompliance();
    res.json({ checks });
  } catch (err) {
    sendServerError(res, "Compliance audit fetch failed:", err);
  }
});
adminRouter.post("/compliance/run", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    let targetSchoolId;
    if (req.body?.schoolId !== void 0 && req.body?.schoolId !== null && req.body?.schoolId !== "") {
      const parsedId = parsePositiveInt(req.body.schoolId);
      if (!parsedId) {
        return res.status(400).json({ error: "Invalid school ID provided." });
      }
      targetSchoolId = parsedId;
    }
    const autoSuspendNonCompliant = Boolean(req.body?.autoSuspendNonCompliant);
    const checks = await evaluateSchoolsCompliance(targetSchoolId);
    const now = /* @__PURE__ */ new Date();
    let suspendedCount = 0;
    for (const c of checks) {
      const notes = c.issues.length > 0 ? c.issues.map((i) => `${i.area}: ${i.message}`).join("; ") : "All compliance checks passed";
      const shouldSuspend = autoSuspendNonCompliant && c.recommendedStatus === "non_compliant" && c.isSuspended === 0;
      await db.update(schools3).set({
        complianceStatus: c.recommendedStatus,
        complianceNotes: notes,
        lastCheckedAt: now,
        ...shouldSuspend ? {
          isSuspended: 1,
          suspensionReason: `Automated compliance suspension: ${notes}`,
          suspendedAt: now
        } : {}
      }).where((0, import_drizzle_orm10.eq)(schools3.id, c.schoolId));
      if (shouldSuspend) {
        await revokeSchoolSessions(c.schoolId);
        suspendedCount++;
      }
    }
    await logAdminAction(
      req,
      autoSuspendNonCompliant ? "Run Compliance Check & Enforce" : "Run Compliance Check",
      "compliance",
      targetSchoolId ?? null,
      targetSchoolId ? checks[0]?.schoolName ?? "Single School" : "All Active Schools",
      `Checked ${checks.length} institution(s). Auto-suspended: ${suspendedCount}.`
    );
    const updatedChecks = await evaluateSchoolsCompliance(targetSchoolId);
    res.json({ checks: updatedChecks, suspendedCount });
  } catch (err) {
    sendServerError(res, "Run compliance check failed:", err);
  }
});
adminRouter.post("/compliance/enforce", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolIds = Array.isArray(req.body?.schoolIds) ? req.body.schoolIds.map((x) => Number(x)).filter((n) => n > 0) : [];
    const command = String(req.body?.command ?? "").trim();
    const reason = String(req.body?.reason ?? "").trim() || "Non-compliant institution enforcement";
    if (schoolIds.length === 0 || !["suspend", "remove", "delete", "clear"].includes(command)) {
      return res.status(400).json({ error: "Valid schoolIds and enforcement command required." });
    }
    const targets = await db.select().from(schools3).where((0, import_drizzle_orm10.inArray)(schools3.id, schoolIds));
    for (const s of targets) {
      if (command === "suspend") {
        await db.update(schools3).set({
          isSuspended: 1,
          suspensionReason: reason,
          suspendedAt: /* @__PURE__ */ new Date(),
          complianceStatus: "non_compliant",
          complianceNotes: reason
        }).where((0, import_drizzle_orm10.eq)(schools3.id, s.id));
        await revokeSchoolSessions(s.id);
      } else if (command === "remove") {
        await revokeSchoolSessions(s.id);
        await db.update(schools3).set({
          isDeleted: 1,
          isSuspended: 0,
          complianceStatus: "non_compliant",
          complianceNotes: reason
        }).where((0, import_drizzle_orm10.eq)(schools3.id, s.id));
      } else if (command === "delete") {
        await revokeSchoolSessions(s.id);
        await db.delete(schools3).where((0, import_drizzle_orm10.eq)(schools3.id, s.id));
      } else if (command === "clear") {
        await db.update(schools3).set({
          isSuspended: 0,
          suspensionReason: null,
          suspendedAt: null,
          complianceStatus: "compliant",
          complianceNotes: "Cleared by Super Admin"
        }).where((0, import_drizzle_orm10.eq)(schools3.id, s.id));
      }
      await logAdminAction(
        req,
        `Compliance Enforce (${command.toUpperCase()})`,
        "school",
        s.id,
        s.schoolName,
        reason
      );
    }
    res.json({ success: true, affected: targets.length });
  } catch (err) {
    sendServerError(res, "Compliance enforcement failed:", err);
  }
});
adminRouter.post("/pricing-plans", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const planName = String(req.body?.planName ?? "").trim();
    const planCode = String(req.body?.planCode ?? "").trim().toUpperCase();
    const price = Number(req.body?.price ?? 0);
    const billingPeriod = String(req.body?.billingPeriod ?? "term").trim();
    const description = String(req.body?.description ?? "").trim() || null;
    if (!planName || !planCode || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ error: "Plan name, code, and valid price are required." });
    }
    const [created] = await insertReturning(db, pricingPlans3, {
      planName,
      planCode,
      price,
      billingPeriod,
      description
    });
    await logAdminAction(req, "Create Pricing Plan", "plan", created.id, created.planName, `ZMW ${price}`);
    res.status(201).json({ plan: created });
  } catch (err) {
    sendServerError(res, "Create pricing plan failed:", err);
  }
});
adminRouter.put("/pricing-plans/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid pricing plan ID." });
    const planName = String(req.body?.planName ?? "").trim();
    const planCode = String(req.body?.planCode ?? "").trim().toUpperCase();
    const price = Number(req.body?.price ?? 0);
    const billingPeriod = String(req.body?.billingPeriod ?? "term").trim();
    const description = String(req.body?.description ?? "").trim() || null;
    const isActive = req.body?.isActive !== void 0 ? req.body.isActive ? 1 : 0 : 1;
    if (!planName || !planCode || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ error: "Plan name, code, and valid price are required." });
    }
    const [updated] = await updateReturning(
      db,
      pricingPlans3,
      { planName, planCode, price, billingPeriod, description, isActive },
      (0, import_drizzle_orm10.eq)(pricingPlans3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "Pricing plan not found." });
    await logAdminAction(
      req,
      "Update Pricing Plan",
      "plan",
      updated.id,
      updated.planName,
      `ZMW ${price} / ${billingPeriod}, Active: ${isActive === 1 ? "Yes" : "No"}`
    );
    res.json({ plan: updated });
  } catch (err) {
    sendServerError(res, "Update pricing plan failed:", err);
  }
});
adminRouter.delete("/pricing-plans/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid pricing plan ID." });
    const [{ value: inUse }] = await db.select({ value: (0, import_drizzle_orm10.count)() }).from(schools3).where((0, import_drizzle_orm10.eq)(schools3.pricingPlanId, id));
    if (Number(inUse) > 0) {
      return res.status(400).json({ error: "Cannot delete plan assigned to existing schools. Deactivate it instead." });
    }
    const [deleted] = await deleteReturning(db, pricingPlans3, (0, import_drizzle_orm10.eq)(pricingPlans3.id, id));
    if (!deleted) return res.status(404).json({ error: "Pricing plan not found." });
    await logAdminAction(req, "Delete Pricing Plan", "plan", id, deleted.planName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete pricing plan failed:", err);
  }
});
adminRouter.post("/payments", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const billingPeriod = String(req.body?.billingPeriod ?? "").trim();
    const academicYear = String(req.body?.academicYear ?? "").trim();
    const termName = String(req.body?.termName ?? "").trim() || null;
    const amountDue = Number(req.body?.amountDue ?? 0);
    const amountPaid = Number(req.body?.amountPaid ?? 0);
    const paymentStatus = String(req.body?.paymentStatus ?? "pending").trim();
    const paymentMethod = String(req.body?.paymentMethod ?? "").trim() || null;
    const paymentReference = String(req.body?.paymentReference ?? "").trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? "").trim() || null;
    const notes = String(req.body?.notes ?? "").trim() || null;
    if (!Number.isFinite(amountDue) || amountDue < 0 || !Number.isFinite(amountPaid) || amountPaid < 0) {
      return res.status(400).json({ error: "Valid non-negative invoice amounts are required." });
    }
    if (!["pending", "partial", "paid"].includes(paymentStatus)) {
      return res.status(400).json({ error: "Invalid payment status." });
    }
    if (!Number.isFinite(amountDue) || amountDue < 0 || !Number.isFinite(amountPaid) || amountPaid < 0) {
      return res.status(400).json({ error: "Valid non-negative invoice amounts are required." });
    }
    if (!["pending", "partial", "paid"].includes(paymentStatus)) {
      return res.status(400).json({ error: "Invalid payment status." });
    }
    if (!schoolId || !billingPeriod || !academicYear || !Number.isFinite(amountDue) || amountDue < 0 || !Number.isFinite(amountPaid) || amountPaid < 0) {
      return res.status(400).json({
        error: "Valid school, billing period, academic year, and non-negative amounts are required."
      });
    }
    if (!["pending", "partial", "paid"].includes(paymentStatus)) {
      return res.status(400).json({ error: "Invalid payment status." });
    }
    const [targetSchool] = await db.select({ id: schools3.id }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.id, schoolId), (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))).limit(1);
    if (!targetSchool) {
      return res.status(404).json({ error: "Selected school was not found." });
    }
    const [created] = await insertReturning(db, schoolPayments3, {
      schoolId,
      billingPeriod,
      academicYear,
      termName,
      amountDue,
      amountPaid,
      paymentStatus,
      paymentDate,
      paymentMethod,
      paymentReference,
      notes
    });
    await logAdminAction(
      req,
      "Create School Invoice",
      "payment",
      created.id,
      `${billingPeriod} (${academicYear})`,
      `School #${schoolId} \xB7 Due: ZMW ${amountDue}, Paid: ZMW ${amountPaid}`
    );
    res.status(201).json({ payment: created });
  } catch (err) {
    sendServerError(res, "Record payment failed:", err);
  }
});
adminRouter.put("/payments/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid invoice ID." });
    const amountDue = Number(req.body?.amountDue ?? 0);
    const amountPaid = Number(req.body?.amountPaid ?? 0);
    const paymentStatus = String(req.body?.paymentStatus ?? "pending").trim();
    const paymentMethod = String(req.body?.paymentMethod ?? "").trim() || null;
    const paymentReference = String(req.body?.paymentReference ?? "").trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? "").trim() || null;
    const notes = String(req.body?.notes ?? "").trim() || null;
    const [updated] = await updateReturning(
      db,
      schoolPayments3,
      {
        amountDue,
        amountPaid,
        paymentStatus,
        paymentMethod,
        paymentReference,
        paymentDate,
        notes,
        updatedAt: /* @__PURE__ */ new Date()
      },
      (0, import_drizzle_orm10.eq)(schoolPayments3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "Invoice record not found." });
    await logAdminAction(
      req,
      "Update Invoice",
      "payment",
      id,
      `${updated.billingPeriod} (${updated.academicYear})`,
      `Status: ${paymentStatus}, Paid: ZMW ${amountPaid}/${amountDue}`
    );
    res.json({ payment: updated });
  } catch (err) {
    sendServerError(res, "Update invoice failed:", err);
  }
});
adminRouter.delete("/payments/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid invoice ID." });
    const [deleted] = await deleteReturning(db, schoolPayments3, (0, import_drizzle_orm10.eq)(schoolPayments3.id, id));
    if (!deleted) return res.status(404).json({ error: "Invoice record not found." });
    await logAdminAction(
      req,
      "Delete Invoice",
      "payment",
      id,
      `${deleted.billingPeriod} (${deleted.academicYear})`,
      null
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete invoice failed:", err);
  }
});
adminRouter.post("/payment-submissions/:id/verify", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid submission ID." });
    const status = String(req.body?.status ?? "").trim();
    const notes = String(req.body?.notes ?? "").trim() || null;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid verification status." });
    }
    const [sub] = await db.select().from(schoolPaymentSubmissions3).where((0, import_drizzle_orm10.eq)(schoolPaymentSubmissions3.id, id)).limit(1);
    if (!sub) return res.status(404).json({ error: "Submission not found." });
    await db.update(schoolPaymentSubmissions3).set({ verificationStatus: status, verificationNotes: notes }).where((0, import_drizzle_orm10.eq)(schoolPaymentSubmissions3.id, id));
    if (status === "approved" && sub.schoolPaymentId) {
      const [invoice] = await db.select().from(schoolPayments3).where((0, import_drizzle_orm10.eq)(schoolPayments3.id, sub.schoolPaymentId)).limit(1);
      if (invoice) {
        const newPaid = Number(invoice.amountPaid || 0) + Number(sub.amount || 0);
        const newStatus = newPaid >= Number(invoice.amountDue || 0) ? "paid" : "partial";
        await db.update(schoolPayments3).set({
          amountPaid: newPaid,
          paymentStatus: newStatus,
          paymentDate: sub.paymentDate || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
          paymentReference: sub.transactionReference,
          updatedAt: /* @__PURE__ */ new Date()
        }).where((0, import_drizzle_orm10.eq)(schoolPayments3.id, invoice.id));
      }
    }
    await logAdminAction(
      req,
      `Verify Payment (${status.toUpperCase()})`,
      "payment",
      id,
      sub.transactionReference,
      `Amount: ZMW ${sub.amount}`
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Verify submission failed:", err);
  }
});
adminRouter.get("/headteachers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolRows = await db.select().from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0)).orderBy((0, import_drizzle_orm10.asc)(schools3.schoolName));
    const schoolMap = new Map(schoolRows.map((s) => [s.id, s.schoolName]));
    const liveIds = schoolRows.map((s) => s.id);
    const rows = liveIds.length ? await db.select().from(headteachers3).where((0, import_drizzle_orm10.inArray)(headteachers3.schoolId, liveIds)).orderBy((0, import_drizzle_orm10.asc)(headteachers3.fullName)) : [];
    res.json({
      headteachers: rows.map((h) => ({
        id: h.id,
        schoolId: h.schoolId,
        schoolName: schoolMap.get(h.schoolId) ?? "Unknown",
        fullName: toUpperName(h.fullName),
        email: h.email,
        phoneNumber: h.phoneNumber,
        gender: h.gender,
        requiresReset: h.requiresReset,
        mustChangePassword: h.mustChangePassword,
        createdAt: h.createdAt
      })),
      schools: schoolRows
    });
  } catch (err) {
    sendServerError(res, "Admin headteachers fetch failed:", err);
  }
});
adminRouter.post("/headteachers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolId = Number(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const rawPassword = req.body?.password !== void 0 ? String(req.body.password).trim() : "";
    const password = rawPassword || "123456";
    const requiresReset = req.body?.requiresReset ? 1 : 0;
    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res.status(400).json({ error: "School, full name, phone number, and password (min 6 chars) required." });
    }
    const [targetSchool] = await db.select({ id: schools3.id }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.id, schoolId), (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))).limit(1);
    if (!targetSchool) return res.status(404).json({ error: "Selected school was not found." });
    const [dup] = await db.select({ id: headteachers3.id }).from(headteachers3).where(
      (0, import_drizzle_orm10.and)(
        (0, import_drizzle_orm10.eq)(headteachers3.schoolId, schoolId),
        email ? (0, import_drizzle_orm10.or)((0, import_drizzle_orm10.eq)(headteachers3.phoneNumber, phoneNumber), ciLike(headteachers3.email, email)) : (0, import_drizzle_orm10.eq)(headteachers3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "A headteacher with this phone number or email already exists at this school." });
    }
    const hash = await import_bcryptjs3.default.hash(password, 10);
    const [created] = await insertReturning(db, headteachers3, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      passwordHash: hash,
      requiresReset,
      mustChangePassword: requiresReset
    });
    await logAdminAction(
      req,
      "Create Headteacher",
      "headteacher",
      created.id,
      created.fullName,
      `School #${schoolId} \xB7 ${phoneNumber}`
    );
    res.status(201).json({ headteacher: created });
  } catch (err) {
    sendServerError(res, "Create headteacher failed:", err);
  }
});
adminRouter.put("/headteachers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid headteacher ID." });
    const schoolId = Number(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const password = String(req.body?.password ?? "").trim();
    const requiresReset = req.body?.requiresReset !== void 0 ? req.body.requiresReset ? 1 : 0 : void 0;
    if (!schoolId || !fullName || !phoneNumber) {
      return res.status(400).json({ error: "School, full name, and phone number are required." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const [existing] = await db.select().from(headteachers3).where((0, import_drizzle_orm10.eq)(headteachers3.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "Headteacher not found." });
    const [targetSchool] = await db.select({ id: schools3.id }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.id, schoolId), (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))).limit(1);
    if (!targetSchool) return res.status(404).json({ error: "Selected school was not found." });
    const [dup] = await db.select({ id: headteachers3.id }).from(headteachers3).where(
      (0, import_drizzle_orm10.and)(
        (0, import_drizzle_orm10.eq)(headteachers3.schoolId, schoolId),
        (0, import_drizzle_orm10.ne)(headteachers3.id, id),
        email ? (0, import_drizzle_orm10.or)((0, import_drizzle_orm10.eq)(headteachers3.phoneNumber, phoneNumber), ciLike(headteachers3.email, email)) : (0, import_drizzle_orm10.eq)(headteachers3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "Another headteacher with this phone number or email already exists at this school." });
    }
    const updateSet = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender
    };
    if (password) {
      updateSet.passwordHash = await import_bcryptjs3.default.hash(password, 10);
    }
    if (requiresReset !== void 0) {
      updateSet.requiresReset = requiresReset;
      updateSet.mustChangePassword = requiresReset;
    }
    const [updated] = await updateReturning(db, headteachers3, updateSet, (0, import_drizzle_orm10.eq)(headteachers3.id, id));
    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions("headteacher", id);
    }
    await logAdminAction(
      req,
      "Update Headteacher",
      "headteacher",
      id,
      updated.fullName,
      `School #${schoolId} \xB7 ${phoneNumber}`
    );
    res.json({ headteacher: updated });
  } catch (err) {
    sendServerError(res, "Update headteacher failed:", err);
  }
});
adminRouter.post("/headteachers/:id/reset-password", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid headteacher ID." });
    const hash = await import_bcryptjs3.default.hash("123456", 10);
    const [updated] = await updateReturning(
      db,
      headteachers3,
      { passwordHash: hash, requiresReset: 1, mustChangePassword: 1 },
      (0, import_drizzle_orm10.eq)(headteachers3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "Headteacher not found." });
    await logAdminAction(req, "Reset Headteacher Password", "headteacher", id, updated.fullName, null);
    res.json({ success: true, message: "Password reset to temporary code 123456." });
  } catch (err) {
    sendServerError(res, "Reset headteacher password failed:", err);
  }
});
adminRouter.delete("/headteachers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid headteacher ID." });
    await revokeEntitySessions("headteacher", id);
    const [deleted] = await deleteReturning(db, headteachers3, (0, import_drizzle_orm10.eq)(headteachers3.id, id));
    if (!deleted) return res.status(404).json({ error: "Headteacher not found." });
    await logAdminAction(req, "Delete Headteacher", "headteacher", id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete headteacher failed:", err);
  }
});
adminRouter.get("/school-it", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolRows = await db.select().from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0)).orderBy((0, import_drizzle_orm10.asc)(schools3.schoolName));
    const schoolMap = new Map(schoolRows.map((s) => [s.id, s.schoolName]));
    const liveIds = schoolRows.map((s) => s.id);
    const rows = liveIds.length ? await db.select().from(schoolIt3).where((0, import_drizzle_orm10.inArray)(schoolIt3.schoolId, liveIds)).orderBy((0, import_drizzle_orm10.asc)(schoolIt3.fullName)) : [];
    res.json({
      officers: rows.map((o) => ({
        id: o.id,
        schoolId: o.schoolId,
        schoolName: schoolMap.get(o.schoolId) ?? "Unknown",
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        gender: o.gender,
        roleType: o.roleType || "primary",
        roleLabel: o.roleType === "assistant" ? "Assistant IT" : "Senior School IT",
        forcePasswordChange: o.forcePasswordChange,
        requiresReset: o.requiresReset,
        createdAt: o.createdAt
      })),
      schools: schoolRows
    });
  } catch (err) {
    sendServerError(res, "Admin school-it fetch failed:", err);
  }
});
adminRouter.post("/school-it", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolId = Number(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const roleType = String(req.body?.roleType ?? "primary").trim() === "assistant" ? "assistant" : "primary";
    const password = String(req.body?.password ?? "").trim();
    const forcePasswordChange = req.body?.forcePasswordChange ? 1 : 0;
    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res.status(400).json({ error: "School, name, phone, and password (min 6 chars) are required." });
    }
    const [targetSchool] = await db.select({ id: schools3.id }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.id, schoolId), (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))).limit(1);
    if (!targetSchool) return res.status(404).json({ error: "Selected school was not found." });
    const [dup] = await db.select({ id: schoolIt3.id }).from(schoolIt3).where(
      (0, import_drizzle_orm10.and)(
        (0, import_drizzle_orm10.eq)(schoolIt3.schoolId, schoolId),
        email ? (0, import_drizzle_orm10.or)((0, import_drizzle_orm10.eq)(schoolIt3.phoneNumber, phoneNumber), ciLike(schoolIt3.email, email)) : (0, import_drizzle_orm10.eq)(schoolIt3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "A School IT Officer with this phone number or email already exists at this school." });
    }
    const hash = await import_bcryptjs3.default.hash(password, 10);
    const [created] = await insertReturning(db, schoolIt3, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      roleType,
      passwordHash: hash,
      forcePasswordChange,
      requiresReset: forcePasswordChange
    });
    await logAdminAction(
      req,
      "Create School IT Officer",
      "school_it",
      created.id,
      created.fullName,
      `School #${schoolId} \xB7 ${phoneNumber}`
    );
    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, "Create School IT failed:", err);
  }
});
adminRouter.put("/school-it/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid School IT Officer ID." });
    const schoolId = Number(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const roleType = req.body?.roleType !== void 0 ? String(req.body.roleType).trim() === "assistant" ? "assistant" : "primary" : void 0;
    const password = String(req.body?.password ?? "").trim();
    const forcePasswordChange = req.body?.forcePasswordChange !== void 0 ? req.body.forcePasswordChange ? 1 : 0 : void 0;
    if (!schoolId || !fullName || !phoneNumber) {
      return res.status(400).json({ error: "School, full name, and phone number are required." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const [existing] = await db.select().from(schoolIt3).where((0, import_drizzle_orm10.eq)(schoolIt3.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "School IT Officer not found." });
    const [targetSchool] = await db.select({ id: schools3.id }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.id, schoolId), (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))).limit(1);
    if (!targetSchool) return res.status(404).json({ error: "Selected school was not found." });
    const [dup] = await db.select({ id: schoolIt3.id }).from(schoolIt3).where(
      (0, import_drizzle_orm10.and)(
        (0, import_drizzle_orm10.eq)(schoolIt3.schoolId, schoolId),
        (0, import_drizzle_orm10.ne)(schoolIt3.id, id),
        email ? (0, import_drizzle_orm10.or)((0, import_drizzle_orm10.eq)(schoolIt3.phoneNumber, phoneNumber), ciLike(schoolIt3.email, email)) : (0, import_drizzle_orm10.eq)(schoolIt3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "Another School IT Officer with this phone number or email already exists at this school." });
    }
    const updateSet = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender
    };
    if (roleType !== void 0) {
      updateSet.roleType = roleType;
    }
    if (password) {
      updateSet.passwordHash = await import_bcryptjs3.default.hash(password, 10);
    }
    if (forcePasswordChange !== void 0) {
      updateSet.forcePasswordChange = forcePasswordChange;
      updateSet.requiresReset = forcePasswordChange;
    }
    const [updated] = await updateReturning(db, schoolIt3, updateSet, (0, import_drizzle_orm10.eq)(schoolIt3.id, id));
    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions("school_it", id);
    }
    await logAdminAction(
      req,
      "Update School IT Officer",
      "school_it",
      id,
      updated.fullName,
      `School #${schoolId} \xB7 ${phoneNumber}`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, "Update School IT failed:", err);
  }
});
adminRouter.post("/school-it/:id/reset-password", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid School IT Officer ID." });
    const hash = await import_bcryptjs3.default.hash("123456", 10);
    const [updated] = await updateReturning(
      db,
      schoolIt3,
      { passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 },
      (0, import_drizzle_orm10.eq)(schoolIt3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "School IT Officer not found." });
    await logAdminAction(req, "Reset School IT Password", "school_it", id, updated.fullName, null);
    res.json({ success: true, message: "Password reset to temporary code 123456." });
  } catch (err) {
    sendServerError(res, "Reset School IT password failed:", err);
  }
});
adminRouter.delete("/school-it/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid School IT Officer ID." });
    await revokeEntitySessions("school_it", id);
    const [deleted] = await deleteReturning(db, schoolIt3, (0, import_drizzle_orm10.eq)(schoolIt3.id, id));
    if (!deleted) return res.status(404).json({ error: "School IT Officer not found." });
    await logAdminAction(req, "Delete School IT Officer", "school_it", id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete School IT failed:", err);
  }
});
adminRouter.get("/directory", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const schoolRows = await db.select().from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0));
    const schoolMap = new Map(schoolRows.map((s) => [s.id, s.schoolName]));
    const liveIds = schoolRows.map((s) => s.id);
    const [allTeachers, allStudents, allParents, allAdmins, allHt, allIt, logs] = await Promise.all([
      liveIds.length ? db.select().from(teachers3).where((0, import_drizzle_orm10.inArray)(teachers3.schoolId, liveIds)).orderBy((0, import_drizzle_orm10.asc)(teachers3.fullName)) : Promise.resolve([]),
      liveIds.length ? db.select().from(students3).where((0, import_drizzle_orm10.inArray)(students3.schoolId, liveIds)).orderBy((0, import_drizzle_orm10.asc)(students3.fullName)) : Promise.resolve([]),
      liveIds.length ? db.select().from(parents3).where((0, import_drizzle_orm10.inArray)(parents3.schoolId, liveIds)).orderBy((0, import_drizzle_orm10.asc)(parents3.fullName)) : Promise.resolve([]),
      db.select().from(admins3).orderBy((0, import_drizzle_orm10.asc)(admins3.fullName)),
      liveIds.length ? db.select().from(headteachers3).where((0, import_drizzle_orm10.inArray)(headteachers3.schoolId, liveIds)).orderBy((0, import_drizzle_orm10.asc)(headteachers3.fullName)) : Promise.resolve([]),
      liveIds.length ? db.select().from(schoolIt3).where((0, import_drizzle_orm10.inArray)(schoolIt3.schoolId, liveIds)).orderBy((0, import_drizzle_orm10.asc)(schoolIt3.fullName)) : Promise.resolve([]),
      db.select().from(adminAuditLogs3).orderBy((0, import_drizzle_orm10.desc)(adminAuditLogs3.createdAt)).limit(100)
    ]);
    const pendingResets = [
      ...allHt.filter((h) => h.requiresReset === 1 || h.mustChangePassword === 1).map((h) => ({
        role: "headteacher",
        id: h.id,
        fullName: toUpperName(h.fullName),
        identity: h.email || h.phoneNumber,
        schoolName: schoolMap.get(h.schoolId) ?? "Unknown"
      })),
      ...allIt.filter((o) => o.requiresReset === 1 || o.forcePasswordChange === 1).map((o) => ({
        role: "school_it",
        id: o.id,
        fullName: toUpperName(o.fullName),
        identity: o.email || o.phoneNumber,
        schoolName: schoolMap.get(o.schoolId) ?? "Unknown"
      })),
      ...allTeachers.filter((t) => t.requiresReset === 1).map((t) => ({
        role: "teacher",
        id: t.id,
        fullName: toUpperName(t.fullName),
        identity: t.email || t.phoneNumber,
        schoolName: schoolMap.get(t.schoolId) ?? "Unknown"
      })),
      ...allParents.filter((p) => p.requiresReset === 1).map((p) => ({
        role: "parent",
        id: p.id,
        fullName: p.fullName,
        identity: p.email || p.phoneNumber,
        schoolName: schoolMap.get(p.schoolId) ?? "Unknown"
      }))
    ];
    res.json({
      teachers: allTeachers.map((t) => ({
        id: t.id,
        schoolId: t.schoolId,
        fullName: toUpperName(t.fullName),
        email: t.email,
        phoneNumber: t.phoneNumber,
        gender: t.gender,
        level: t.level,
        requiresReset: t.requiresReset,
        schoolName: schoolMap.get(t.schoolId) ?? "Unknown"
      })),
      students: allStudents.map((s) => ({
        id: s.id,
        schoolId: s.schoolId,
        studentIdNumber: s.studentIdNumber,
        fullName: toUpperName(s.fullName),
        gender: s.gender,
        status: s.status,
        schoolName: schoolMap.get(s.schoolId) ?? "Unknown"
      })),
      parents: allParents.map((p) => ({
        id: p.id,
        schoolId: p.schoolId,
        fullName: p.fullName,
        phoneNumber: p.phoneNumber,
        email: p.email,
        relationship: p.relationship,
        requiresReset: p.requiresReset,
        schoolName: schoolMap.get(p.schoolId) ?? "Unknown"
      })),
      admins: allAdmins.map((a) => ({
        id: a.id,
        fullName: toUpperName(a.fullName),
        email: a.email,
        phoneNumber: a.phoneNumber,
        roleLabel: a.roleLabel,
        requiresReset: a.requiresReset,
        setupCompleted: a.setupCompleted,
        isDefaultSeeded: a.isDefaultSeeded,
        hasSecretCode: Boolean(a.secretCodeHash),
        createdAt: a.createdAt
      })),
      pendingResets,
      auditLogs: logs
    });
  } catch (err) {
    sendServerError(res, "Admin directory fetch failed:", err);
  }
});
adminRouter.post("/administrators", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const roleLabel = String(req.body?.roleLabel ?? "Super Admin").trim();
    const password = String(req.body?.password ?? "").trim();
    if (!fullName || !email || password.length < 6) {
      return res.status(400).json({ error: "Name, email, and password (min 6 chars) required." });
    }
    const [existingAdmin] = await db.select({ id: admins3.id }).from(admins3).where(ciLike(admins3.email, email)).limit(1);
    if (existingAdmin) {
      return res.status(409).json({ error: "A Super Admin with this email already exists." });
    }
    const passwordHash = await import_bcryptjs3.default.hash(password, 10);
    const [created] = await insertReturning(db, admins3, {
      fullName,
      email,
      phoneNumber,
      roleLabel,
      passwordHash
    });
    await logAdminAction(req, "Create Super Admin", "admin", created.id, created.fullName, email);
    res.status(201).json({
      admin: {
        id: created.id,
        fullName: created.fullName,
        email: created.email,
        roleLabel: created.roleLabel
      }
    });
  } catch (err) {
    sendServerError(res, "Create admin failed:", err);
  }
});
adminRouter.put("/administrators/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid Super Admin ID." });
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const roleLabel = String(req.body?.roleLabel ?? "Super Admin").trim();
    const password = String(req.body?.password ?? "").trim();
    if (!fullName || !email) {
      return res.status(400).json({ error: "Full name and email are required." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const [dupAdmin] = await db.select({ id: admins3.id }).from(admins3).where((0, import_drizzle_orm10.and)(ciLike(admins3.email, email), (0, import_drizzle_orm10.ne)(admins3.id, id))).limit(1);
    if (dupAdmin) {
      return res.status(409).json({ error: "Another administrator with this email already exists." });
    }
    const updateSet = {
      fullName,
      email,
      phoneNumber,
      roleLabel
    };
    if (password) {
      updateSet.passwordHash = await import_bcryptjs3.default.hash(password, 10);
    }
    const [updated] = await updateReturning(db, admins3, updateSet, (0, import_drizzle_orm10.eq)(admins3.id, id));
    if (!updated) return res.status(404).json({ error: "Administrator not found." });
    await logAdminAction(req, "Update Administrator", "admin", id, updated.fullName, email);
    res.json({
      admin: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        phoneNumber: updated.phoneNumber,
        roleLabel: updated.roleLabel
      }
    });
  } catch (err) {
    sendServerError(res, "Update admin failed:", err);
  }
});
adminRouter.delete("/administrators/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid administrator ID." });
    if (req.dbUser?.linkedEntityId === id) {
      return res.status(400).json({ error: "You cannot delete your own active administrator account." });
    }
    const [{ value: totalAdmins }] = await db.select({ value: (0, import_drizzle_orm10.count)() }).from(admins3);
    if (Number(totalAdmins) <= 1) {
      return res.status(400).json({ error: "At least one system administrator must remain." });
    }
    await revokeEntitySessions("admin", id);
    const [deleted] = await deleteReturning(db, admins3, (0, import_drizzle_orm10.eq)(admins3.id, id));
    if (!deleted) return res.status(404).json({ error: "Administrator not found." });
    await logAdminAction(req, "Delete Administrator", "admin", id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete admin failed:", err);
  }
});
adminRouter.post("/users/:role/:id/reset-password", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid user ID." });
    const hash = await import_bcryptjs3.default.hash("123456", 10);
    let targetName = `User #${id}`;
    if (role === "headteacher") {
      const [u] = await updateReturning(
        db,
        headteachers3,
        { passwordHash: hash, requiresReset: 1, mustChangePassword: 1 },
        (0, import_drizzle_orm10.eq)(headteachers3.id, id)
      );
      if (!u) return res.status(404).json({ error: "Headteacher not found." });
      targetName = u.fullName;
    } else if (role === "school_it") {
      const [u] = await updateReturning(
        db,
        schoolIt3,
        { passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 },
        (0, import_drizzle_orm10.eq)(schoolIt3.id, id)
      );
      if (!u) return res.status(404).json({ error: "School IT Officer not found." });
      targetName = u.fullName;
    } else if (role === "teacher") {
      const [u] = await updateReturning(
        db,
        teachers3,
        { passwordHash: hash, requiresReset: 1 },
        (0, import_drizzle_orm10.eq)(teachers3.id, id)
      );
      if (!u) return res.status(404).json({ error: "Teacher not found." });
      targetName = u.fullName;
    } else if (role === "parent") {
      const [u] = await updateReturning(
        db,
        parents3,
        { passwordHash: hash, requiresReset: 1 },
        (0, import_drizzle_orm10.eq)(parents3.id, id)
      );
      if (!u) return res.status(404).json({ error: "Parent not found." });
      targetName = u.fullName;
    } else {
      return res.status(400).json({ error: "Unsupported role for password reset." });
    }
    await logAdminAction(
      req,
      "Admin Password Reset",
      role,
      id,
      targetName,
      "Temporary password set to 123456"
    );
    res.json({ success: true, message: `${targetName} password reset to 123456.` });
  } catch (err) {
    sendServerError(res, "Admin password reset failed:", err);
  }
});
adminRouter.delete("/users/:role/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid user ID." });
    let targetName = `User #${id}`;
    await revokeEntitySessions(role, id);
    if (role === "teacher") {
      const [u] = await deleteReturning(db, teachers3, (0, import_drizzle_orm10.eq)(teachers3.id, id));
      if (!u) return res.status(404).json({ error: "Teacher not found." });
      targetName = u.fullName;
    } else if (role === "parent") {
      const [u] = await deleteReturning(db, parents3, (0, import_drizzle_orm10.eq)(parents3.id, id));
      if (!u) return res.status(404).json({ error: "Parent not found." });
      targetName = u.fullName;
    } else if (role === "student") {
      const [u] = await deleteReturning(db, students3, (0, import_drizzle_orm10.eq)(students3.id, id));
      if (!u) return res.status(404).json({ error: "Student not found." });
      targetName = u.fullName;
    } else {
      return res.status(400).json({ error: "Unsupported user role for removal." });
    }
    await logAdminAction(req, "Remove Account", role, id, targetName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Admin delete user failed:", err);
  }
});
adminRouter.get("/debs-officers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const [officers, allSchools] = await Promise.all([
      db.select().from(debsOfficers3).orderBy((0, import_drizzle_orm10.asc)(debsOfficers3.district), (0, import_drizzle_orm10.asc)(debsOfficers3.fullName)),
      db.select({ district: schools3.district }).from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))
    ]);
    const districts = Array.from(
      new Set(allSchools.map((s) => s.district).filter((d) => Boolean(d && d.trim())))
    ).sort();
    res.json({
      officers: officers.map((o) => ({
        id: o.id,
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        district: o.district,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive,
        createdAt: o.createdAt
      })),
      districts
    });
  } catch (err) {
    sendServerError(res, "Admin DEBS officers fetch failed:", err);
  }
});
adminRouter.post("/debs-officers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const district = String(req.body?.district ?? "").trim();
    const province = String(req.body?.province ?? "").trim() || null;
    const officeTitle = String(req.body?.officeTitle ?? "District Education Board Secretary").trim();
    const password = String(req.body?.password ?? "").trim();
    const requiresReset = req.body?.requiresReset ? 1 : 0;
    if (!fullName || !email || !district || password.length < 6) {
      return res.status(400).json({ error: "Name, email, assigned district, and password (min 6 chars) are required." });
    }
    if (district.toLowerCase() === "all districts") {
      return res.status(400).json({ error: "Each DEBS officer must be assigned to a specific district." });
    }
    const [dupDebs] = await db.select({ id: debsOfficers3.id }).from(debsOfficers3).where(ciLike(debsOfficers3.email, email)).limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: "A DEBS officer with this email already exists." });
    }
    const passwordHash = await import_bcryptjs3.default.hash(password, 10);
    const [created] = await insertReturning(db, debsOfficers3, {
      fullName,
      email,
      phoneNumber,
      district,
      province,
      officeTitle,
      passwordHash,
      requiresReset,
      isActive: 1
    });
    await logAdminAction(
      req,
      "Create DEBS Officer",
      "debs",
      created.id,
      created.fullName,
      `${district} District \xB7 ${email}`
    );
    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, "Create DEBS officer failed:", err);
  }
});
adminRouter.put("/debs-officers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid DEBS officer ID." });
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const district = String(req.body?.district ?? "").trim();
    const province = String(req.body?.province ?? "").trim() || null;
    const officeTitle = String(req.body?.officeTitle ?? "District Education Board Secretary").trim();
    const password = String(req.body?.password ?? "").trim();
    const isActive = req.body?.isActive !== void 0 ? req.body.isActive ? 1 : 0 : void 0;
    const requiresReset = req.body?.requiresReset !== void 0 ? req.body.requiresReset ? 1 : 0 : void 0;
    if (!fullName || !email || !district) {
      return res.status(400).json({ error: "Full name, email, and district are required." });
    }
    if (district.toLowerCase() === "all districts") {
      return res.status(400).json({ error: "Each DEBS officer must be assigned to a specific district." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const [dupDebs] = await db.select({ id: debsOfficers3.id }).from(debsOfficers3).where((0, import_drizzle_orm10.and)(ciLike(debsOfficers3.email, email), (0, import_drizzle_orm10.ne)(debsOfficers3.id, id))).limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: "Another DEBS officer with this email already exists." });
    }
    const updateSet = {
      fullName,
      email,
      phoneNumber,
      district,
      province,
      officeTitle
    };
    if (password) updateSet.passwordHash = await import_bcryptjs3.default.hash(password, 10);
    if (isActive !== void 0) updateSet.isActive = isActive;
    if (requiresReset !== void 0) updateSet.requiresReset = requiresReset;
    const [updated] = await updateReturning(db, debsOfficers3, updateSet, (0, import_drizzle_orm10.eq)(debsOfficers3.id, id));
    if (!updated) return res.status(404).json({ error: "DEBS officer not found." });
    if (isActive === 0) {
      await revokeEntitySessions("debs", id);
    }
    await logAdminAction(
      req,
      "Update DEBS Officer",
      "debs",
      id,
      updated.fullName,
      `${district} District`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, "Update DEBS officer failed:", err);
  }
});
adminRouter.post("/debs-officers/:id/reset-password", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid DEBS officer ID." });
    const hash = await import_bcryptjs3.default.hash("123456", 10);
    const [updated] = await updateReturning(
      db,
      debsOfficers3,
      { passwordHash: hash, requiresReset: 1 },
      (0, import_drizzle_orm10.eq)(debsOfficers3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "DEBS officer not found." });
    await logAdminAction(req, "Reset DEBS Password", "debs", id, updated.fullName, null);
    res.json({ success: true, message: "DEBS password reset to temporary code 123456." });
  } catch (err) {
    sendServerError(res, "Reset DEBS password failed:", err);
  }
});
adminRouter.delete("/debs-officers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid DEBS officer ID." });
    await revokeEntitySessions("debs", id);
    const [deleted] = await deleteReturning(db, debsOfficers3, (0, import_drizzle_orm10.eq)(debsOfficers3.id, id));
    if (!deleted) return res.status(404).json({ error: "DEBS officer not found." });
    await logAdminAction(req, "Delete DEBS Officer", "debs", id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete DEBS officer failed:", err);
  }
});
adminRouter.get("/peo-officers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const [officers, schoolRows] = await Promise.all([
      db.select().from(peoOfficers3).orderBy((0, import_drizzle_orm10.asc)(peoOfficers3.province), (0, import_drizzle_orm10.asc)(peoOfficers3.fullName)),
      db.select({ province: schools3.province }).from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))
    ]);
    const provinces = Array.from(
      /* @__PURE__ */ new Set([
        ...schoolRows.map((s) => s.province).filter((p) => Boolean(p && p.trim())),
        ...officers.map((o) => o.province).filter((p) => Boolean(p && p.trim()))
      ])
    ).sort();
    res.json({
      officers: officers.map((o) => ({
        id: o.id,
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive,
        isDemo: o.isDemo,
        createdAt: o.createdAt
      })),
      provinces
    });
  } catch (err) {
    sendServerError(res, "Admin PEO officers fetch failed:", err);
  }
});
adminRouter.post("/peo-officers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const province = String(req.body?.province ?? "").trim();
    const officeTitle = String(req.body?.officeTitle ?? "Provincial Education Officer (PEO)").trim();
    const password = String(req.body?.password ?? "").trim();
    const requiresReset = req.body?.requiresReset ? 1 : 0;
    if (!fullName || !email || !province || password.length < 6) {
      return res.status(400).json({ error: "Name, email, assigned province, and password (min 6 chars) are required." });
    }
    if (province.toLowerCase() === "all provinces") {
      return res.status(400).json({ error: "Each PEO officer must be assigned to a specific province." });
    }
    const [dupPeo] = await db.select({ id: peoOfficers3.id }).from(peoOfficers3).where(ciLike(peoOfficers3.email, email)).limit(1);
    if (dupPeo) {
      return res.status(409).json({ error: "A PEO officer with this email already exists." });
    }
    const passwordHash = await import_bcryptjs3.default.hash(password, 10);
    const [created] = await insertReturning(db, peoOfficers3, {
      fullName,
      email,
      phoneNumber,
      province,
      officeTitle,
      passwordHash,
      requiresReset,
      isActive: 1
    });
    await logAdminAction(
      req,
      "Create PEO Officer",
      "peo",
      created.id,
      created.fullName,
      `${province} Province \xB7 ${email}`
    );
    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, "Create PEO officer failed:", err);
  }
});
adminRouter.put("/peo-officers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid PEO officer ID." });
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const province = String(req.body?.province ?? "").trim();
    const officeTitle = String(req.body?.officeTitle ?? "Provincial Education Officer (PEO)").trim();
    const password = String(req.body?.password ?? "").trim();
    const isActive = req.body?.isActive !== void 0 ? req.body.isActive ? 1 : 0 : void 0;
    const requiresReset = req.body?.requiresReset !== void 0 ? req.body.requiresReset ? 1 : 0 : void 0;
    if (!fullName || !email || !province) {
      return res.status(400).json({ error: "Full name, email, and province are required." });
    }
    if (province.toLowerCase() === "all provinces") {
      return res.status(400).json({ error: "Each PEO officer must be assigned to a specific province." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const [dupPeo] = await db.select({ id: peoOfficers3.id }).from(peoOfficers3).where((0, import_drizzle_orm10.and)(ciLike(peoOfficers3.email, email), (0, import_drizzle_orm10.ne)(peoOfficers3.id, id))).limit(1);
    if (dupPeo) {
      return res.status(409).json({ error: "Another PEO officer with this email already exists." });
    }
    const updateSet = {
      fullName,
      email,
      phoneNumber,
      province,
      officeTitle
    };
    if (password) updateSet.passwordHash = await import_bcryptjs3.default.hash(password, 10);
    if (isActive !== void 0) updateSet.isActive = isActive;
    if (requiresReset !== void 0) updateSet.requiresReset = requiresReset;
    const [updated] = await updateReturning(db, peoOfficers3, updateSet, (0, import_drizzle_orm10.eq)(peoOfficers3.id, id));
    if (!updated) return res.status(404).json({ error: "PEO officer not found." });
    if (isActive === 0) {
      await revokeEntitySessions("peo", id);
    }
    await logAdminAction(
      req,
      "Update PEO Officer",
      "peo",
      id,
      updated.fullName,
      `${province} Province`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, "Update PEO officer failed:", err);
  }
});
adminRouter.post("/peo-officers/:id/reset-password", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid PEO officer ID." });
    const hash = await import_bcryptjs3.default.hash("123456", 10);
    const [updated] = await updateReturning(
      db,
      peoOfficers3,
      { passwordHash: hash, requiresReset: 1 },
      (0, import_drizzle_orm10.eq)(peoOfficers3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "PEO officer not found." });
    await logAdminAction(req, "Reset PEO Password", "peo", id, updated.fullName, null);
    res.json({ success: true, message: "PEO password reset to temporary code 123456." });
  } catch (err) {
    sendServerError(res, "Reset PEO password failed:", err);
  }
});
adminRouter.delete("/peo-officers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid PEO officer ID." });
    await revokeEntitySessions("peo", id);
    const [deleted] = await deleteReturning(db, peoOfficers3, (0, import_drizzle_orm10.eq)(peoOfficers3.id, id));
    if (!deleted) return res.status(404).json({ error: "PEO officer not found." });
    await logAdminAction(req, "Delete PEO Officer", "peo", id, deleted.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete PEO officer failed:", err);
  }
});
adminRouter.get("/district-admins", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const [officers, allSchools] = await Promise.all([
      db.select().from(districtAdmins3).orderBy((0, import_drizzle_orm10.asc)(districtAdmins3.district), (0, import_drizzle_orm10.asc)(districtAdmins3.fullName)),
      db.select({ district: schools3.district }).from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))
    ]);
    const districts = Array.from(
      /* @__PURE__ */ new Set([
        ...allSchools.map((s) => s.district).filter((d) => Boolean(d && d.trim())),
        ...officers.map((o) => o.district).filter((d) => Boolean(d && d.trim()))
      ])
    ).sort();
    res.json({
      officers: officers.map((o) => ({
        id: o.id,
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        district: o.district,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive,
        isDemo: o.isDemo,
        createdAt: o.createdAt
      })),
      districts
    });
  } catch (err) {
    sendServerError(res, "Admin District System Admins fetch failed:", err);
  }
});
adminRouter.post("/district-admins", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const district = String(req.body?.district ?? "").trim();
    const province = String(req.body?.province ?? "").trim() || null;
    const officeTitle = String(req.body?.officeTitle ?? "District System Administrator").trim();
    const password = String(req.body?.password ?? "").trim();
    const requiresReset = req.body?.requiresReset ? 1 : 0;
    if (!fullName || !email || !district || password.length < 6) {
      return res.status(400).json({ error: "Name, email, assigned district, and password (min 6 chars) are required." });
    }
    if (district.toLowerCase() === "all districts") {
      return res.status(400).json({ error: "Each District System Admin must be assigned to a specific district." });
    }
    const [dup] = await db.select({ id: districtAdmins3.id }).from(districtAdmins3).where(ciLike(districtAdmins3.email, email)).limit(1);
    if (dup) {
      return res.status(409).json({ error: "A District System Admin with this email already exists." });
    }
    const passwordHash = await import_bcryptjs3.default.hash(password, 10);
    const [created] = await insertReturning(db, districtAdmins3, {
      fullName,
      email,
      phoneNumber,
      district,
      province,
      officeTitle,
      passwordHash,
      requiresReset,
      isActive: 1
    });
    await logAdminAction(
      req,
      "Create District System Admin",
      "district_admin",
      created.id,
      created.fullName,
      `${district} District \xB7 ${email}`
    );
    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, "Create District System Admin failed:", err);
  }
});
adminRouter.put("/district-admins/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid District System Admin ID." });
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const district = String(req.body?.district ?? "").trim();
    const province = String(req.body?.province ?? "").trim() || null;
    const officeTitle = String(req.body?.officeTitle ?? "District System Administrator").trim();
    const password = String(req.body?.password ?? "").trim();
    const isActive = req.body?.isActive !== void 0 ? req.body.isActive ? 1 : 0 : void 0;
    const requiresReset = req.body?.requiresReset !== void 0 ? req.body.requiresReset ? 1 : 0 : void 0;
    if (!fullName || !email || !district) {
      return res.status(400).json({ error: "Full name, email, and district are required." });
    }
    if (district.toLowerCase() === "all districts") {
      return res.status(400).json({ error: "Each District System Admin must be assigned to a specific district." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const [dup] = await db.select({ id: districtAdmins3.id }).from(districtAdmins3).where((0, import_drizzle_orm10.and)(ciLike(districtAdmins3.email, email), (0, import_drizzle_orm10.ne)(districtAdmins3.id, id))).limit(1);
    if (dup) {
      return res.status(409).json({ error: "Another District System Admin with this email already exists." });
    }
    const updateSet = {
      fullName,
      email,
      phoneNumber,
      district,
      province,
      officeTitle
    };
    if (password) updateSet.passwordHash = await import_bcryptjs3.default.hash(password, 10);
    if (isActive !== void 0) updateSet.isActive = isActive;
    if (requiresReset !== void 0) updateSet.requiresReset = requiresReset;
    const [updated] = await updateReturning(db, districtAdmins3, updateSet, (0, import_drizzle_orm10.eq)(districtAdmins3.id, id));
    if (!updated) return res.status(404).json({ error: "District System Admin not found." });
    if (isActive === 0) {
      await revokeEntitySessions("district_admin", id);
    }
    await logAdminAction(
      req,
      "Update District System Admin",
      "district_admin",
      id,
      updated.fullName,
      `${district} District`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, "Update District System Admin failed:", err);
  }
});
adminRouter.post(
  "/district-admins/:id/reset-password",
  requireAuth,
  async (req, res) => {
    if (!requireRole(req, res, "admin")) return;
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: "Invalid District System Admin ID." });
      const hash = await import_bcryptjs3.default.hash("123456", 10);
      const [updated] = await updateReturning(
        db,
        districtAdmins3,
        { passwordHash: hash, requiresReset: 1 },
        (0, import_drizzle_orm10.eq)(districtAdmins3.id, id)
      );
      if (!updated) return res.status(404).json({ error: "District System Admin not found." });
      await logAdminAction(
        req,
        "Reset District System Admin Password",
        "district_admin",
        id,
        updated.fullName,
        null
      );
      res.json({
        success: true,
        message: "District System Admin password reset to temporary code 123456."
      });
    } catch (err) {
      sendServerError(res, "Reset District System Admin password failed:", err);
    }
  }
);
adminRouter.delete("/district-admins/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid District System Admin ID." });
    await revokeEntitySessions("district_admin", id);
    const [deleted] = await deleteReturning(db, districtAdmins3, (0, import_drizzle_orm10.eq)(districtAdmins3.id, id));
    if (!deleted) return res.status(404).json({ error: "District System Admin not found." });
    await logAdminAction(
      req,
      "Delete District System Admin",
      "district_admin",
      id,
      deleted.fullName,
      null
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete District System Admin failed:", err);
  }
});
adminRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const liveSchools = await db.select({ id: schools3.id, schoolName: schools3.schoolName }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.isDeleted, 0), (0, import_drizzle_orm10.eq)(schools3.isDemo, 0))).orderBy((0, import_drizzle_orm10.asc)(schools3.schoolName));
    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const validSchoolId = selectedSchoolId && liveSchools.some((s) => s.id === selectedSchoolId) ? selectedSchoolId : null;
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId ? liveSchools.find((s) => s.id === validSchoolId)?.schoolName || "EduLinCore Platform" : "All Live Partner Schools",
      schoolIds: liveSchools.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear: String(req.query.academicYear ?? "").trim() || void 0,
      gradeLevel: String(req.query.gradeLevel ?? "").trim() || void 0,
      assessmentType: String(req.query.assessmentType ?? "Consolidated").trim(),
      schoolOptions: liveSchools
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "Admin result comparison failed:", err);
  }
});
adminRouter.get("/demo-hub", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const [requests, demoSchools, demoDebs, demoDistrictAdmins, demoPeo] = await Promise.all([
      db.select().from(demoVersionRequests3).orderBy((0, import_drizzle_orm10.desc)(demoVersionRequests3.createdAt)),
      db.select({
        id: schools3.id,
        schoolName: schools3.schoolName,
        schoolCode: schools3.schoolCode,
        schoolLevel: schools3.schoolLevel,
        district: schools3.district,
        province: schools3.province
      }).from(schools3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(schools3.isDemo, 1), (0, import_drizzle_orm10.eq)(schools3.isDeleted, 0))).orderBy((0, import_drizzle_orm10.asc)(schools3.id)),
      db.select({
        id: debsOfficers3.id,
        fullName: debsOfficers3.fullName,
        email: debsOfficers3.email,
        phoneNumber: debsOfficers3.phoneNumber,
        district: debsOfficers3.district,
        province: debsOfficers3.province
      }).from(debsOfficers3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(debsOfficers3.isDemo, 1), (0, import_drizzle_orm10.eq)(debsOfficers3.isActive, 1))).orderBy((0, import_drizzle_orm10.asc)(debsOfficers3.id)),
      db.select({
        id: districtAdmins3.id,
        fullName: districtAdmins3.fullName,
        email: districtAdmins3.email,
        phoneNumber: districtAdmins3.phoneNumber,
        district: districtAdmins3.district,
        province: districtAdmins3.province
      }).from(districtAdmins3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(districtAdmins3.isDemo, 1), (0, import_drizzle_orm10.eq)(districtAdmins3.isActive, 1))).orderBy((0, import_drizzle_orm10.asc)(districtAdmins3.id)),
      db.select({
        id: peoOfficers3.id,
        fullName: peoOfficers3.fullName,
        email: peoOfficers3.email,
        phoneNumber: peoOfficers3.phoneNumber,
        province: peoOfficers3.province
      }).from(peoOfficers3).where((0, import_drizzle_orm10.and)((0, import_drizzle_orm10.eq)(peoOfficers3.isDemo, 1), (0, import_drizzle_orm10.eq)(peoOfficers3.isActive, 1))).orderBy((0, import_drizzle_orm10.asc)(peoOfficers3.id))
    ]);
    res.json({
      requests,
      demoSchools,
      demoDebs: demoDebs.map((o) => ({ ...o, fullName: toUpperName(o.fullName) })),
      demoDistrictAdmins: demoDistrictAdmins.map((o) => ({ ...o, fullName: toUpperName(o.fullName) })),
      demoPeo: demoPeo.map((o) => ({ ...o, fullName: toUpperName(o.fullName) }))
    });
  } catch (err) {
    sendServerError(res, "Load demo hub failed:", err);
  }
});
adminRouter.patch("/demo-requests/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid request ID." });
    const status = String(req.body?.status ?? "").trim();
    const adminNotes = String(req.body?.adminNotes ?? "").trim() || null;
    if (!["new", "contacted", "activated", "closed"].includes(status)) {
      return res.status(400).json({ error: "Invalid status value." });
    }
    const [updated] = await updateReturning(
      db,
      demoVersionRequests3,
      { status, adminNotes, updatedAt: /* @__PURE__ */ new Date() },
      (0, import_drizzle_orm10.eq)(demoVersionRequests3.id, id)
    );
    if (!updated) return res.status(404).json({ error: "Version request not found." });
    await logAdminAction(
      req,
      "Update Demo Version Request",
      "demo_request",
      id,
      updated.organizationName,
      `Marked as ${status}`
    );
    res.json({ request: updated });
  } catch (err) {
    sendServerError(res, "Update demo version request failed:", err);
  }
});
adminRouter.get("/setup-status", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const adminId = req.dbUser.linkedEntityId;
    const [adminRow] = await db.select().from(admins3).where((0, import_drizzle_orm10.eq)(admins3.id, adminId)).limit(1);
    if (!adminRow) return res.status(404).json({ error: "Administrator record not found." });
    const [
      [{ value: demoSchoolsCount }],
      [{ value: demoDebsCount }],
      [{ value: demoPeoCount }],
      [{ value: demoDaCount }],
      [{ value: demoReqCount }]
    ] = await Promise.all([
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(schools3).where((0, import_drizzle_orm10.eq)(schools3.isDemo, 1)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(debsOfficers3).where((0, import_drizzle_orm10.eq)(debsOfficers3.isDemo, 1)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(peoOfficers3).where((0, import_drizzle_orm10.eq)(peoOfficers3.isDemo, 1)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(districtAdmins3).where((0, import_drizzle_orm10.eq)(districtAdmins3.isDemo, 1)),
      db.select({ value: (0, import_drizzle_orm10.count)() }).from(demoVersionRequests3)
    ]);
    res.json({
      setupCompleted: adminRow.setupCompleted === 1,
      isDefaultSeeded: adminRow.isDefaultSeeded === 1,
      hasSecretCode: Boolean(adminRow.secretCodeHash),
      secretCodeUpdatedAt: adminRow.secretCodeUpdatedAt,
      admin: {
        id: adminRow.id,
        fullName: toUpperName(adminRow.fullName),
        email: adminRow.email,
        phoneNumber: adminRow.phoneNumber,
        roleLabel: adminRow.roleLabel
      },
      demoCounts: {
        schools: Number(demoSchoolsCount),
        officers: Number(demoDebsCount) + Number(demoPeoCount) + Number(demoDaCount),
        requests: Number(demoReqCount)
      }
    });
  } catch (err) {
    sendServerError(res, "Load Super Admin setup status failed:", err);
  }
});
adminRouter.post("/generate-secret-code", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    res.json({ secretCode: generateMemorableSecretCode() });
  } catch (err) {
    sendServerError(res, "Generate secret code failed:", err);
  }
});
adminRouter.post("/first-time-setup", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const adminId = req.dbUser.linkedEntityId;
    const [adminRow] = await db.select().from(admins3).where((0, import_drizzle_orm10.eq)(admins3.id, adminId)).limit(1);
    if (!adminRow) return res.status(404).json({ error: "Administrator record not found." });
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const roleLabel = String(req.body?.roleLabel ?? "Super Administrator").trim() || "Super Administrator";
    const newPassword = String(req.body?.newPassword ?? "");
    const customSecretCode = String(req.body?.secretCode ?? "").trim();
    const resetMode = req.body?.resetMode === "wipe_demo_defaults" ? "wipe_demo_defaults" : "admin_only";
    const currentSecretCode = String(req.body?.currentSecretCode ?? "").trim();
    if (!fullName || !email || !email.includes("@")) {
      return res.status(400).json({ error: "Valid full name and email address are required." });
    }
    if (newPassword && newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    if (adminRow.isDefaultSeeded === 1 && !newPassword && await import_bcryptjs3.default.compare("admin123", adminRow.passwordHash)) {
      return res.status(400).json({
        error: "Please set a new personal password to replace the default admin123 password."
      });
    }
    if (adminRow.setupCompleted === 1 && adminRow.secretCodeHash) {
      if (!currentSecretCode) {
        return res.status(400).json({
          error: "Enter your current 4-digit secret proof code to update Super Admin security details."
        });
      }
      const check = await verifyAdminSecretWithLockout(adminRow, currentSecretCode);
      if (!check.ok) {
        return res.status(check.status).json({ error: check.error });
      }
    }
    const finalSecretCode = customSecretCode || generateMemorableSecretCode();
    if (!/^\d{4,12}$/.test(finalSecretCode)) {
      return res.status(400).json({
        error: "Secret proof code must be numeric and at least 4 digits long."
      });
    }
    if (WEAK_SECRET_CODES.has(finalSecretCode)) {
      return res.status(400).json({
        error: "Please choose or generate a less predictable 4-digit code (avoid 0000, 1111, 1234)."
      });
    }
    const [dupEmail] = await db.select({ id: admins3.id }).from(admins3).where((0, import_drizzle_orm10.and)(ciLike(admins3.email, email), (0, import_drizzle_orm10.ne)(admins3.id, adminId))).limit(1);
    if (dupEmail) {
      return res.status(409).json({ error: "Another Super Admin already uses this email." });
    }
    const secretCodeHash = await import_bcryptjs3.default.hash(finalSecretCode, 10);
    const updateData = {
      fullName,
      email,
      phoneNumber,
      roleLabel,
      secretCodeHash,
      secretCodeUpdatedAt: /* @__PURE__ */ new Date(),
      secretVerifyAttempts: 0,
      secretLockedUntil: null,
      setupCompleted: 1,
      isDefaultSeeded: 0,
      requiresReset: 0
    };
    if (newPassword) {
      updateData.passwordHash = await import_bcryptjs3.default.hash(newPassword, 10);
    }
    const [updated] = await updateReturning(db, admins3, updateData, (0, import_drizzle_orm10.eq)(admins3.id, adminId));
    await db.update(users3).set({ email: updated.email, displayName: updated.fullName }).where((0, import_drizzle_orm10.eq)(users3.uid, req.dbUser.uid));
    let resetSummary = null;
    if (resetMode === "wipe_demo_defaults") {
      resetSummary = await wipeDemoPlatformDefaults();
    }
    const authToken = await signPortalToken({
      uid: req.dbUser.uid,
      role: "admin",
      schoolId: null,
      entityId: updated.id,
      email: updated.email,
      displayName: updated.fullName
    });
    await logAdminAction(
      req,
      "Complete Super Admin First-Time Setup",
      "admin",
      updated.id,
      updated.fullName,
      resetMode === "wipe_demo_defaults" ? `Updated credentials, issued secret proof code, and cleared ${resetSummary?.demoSchoolsRemoved ?? 0} demo schools` : "Replaced default credentials and issued 4-digit secret proof code"
    );
    res.json({
      success: true,
      secretCode: finalSecretCode,
      resetSummary,
      authToken,
      portalSession: {
        role: "admin",
        schoolId: null,
        schoolName: "EduLinCore Platform",
        schoolCode: null,
        schoolLevel: null,
        district: null,
        province: null,
        entityId: updated.id,
        isDemo: false,
        isSuspended: false,
        suspensionReason: null,
        profile: {
          id: updated.id,
          fullName: updated.fullName,
          email: updated.email,
          phoneNumber: updated.phoneNumber,
          roleLabel: updated.roleLabel,
          requiresReset: updated.requiresReset,
          setupCompleted: updated.setupCompleted,
          isDefaultSeeded: updated.isDefaultSeeded,
          hasSecretCode: true
        }
      }
    });
  } catch (err) {
    sendServerError(res, "First-time Super Admin setup failed:", err);
  }
});
adminRouter.post("/security/rotate-secret", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const adminId = req.dbUser.linkedEntityId;
    const [adminRow] = await db.select().from(admins3).where((0, import_drizzle_orm10.eq)(admins3.id, adminId)).limit(1);
    if (!adminRow) return res.status(404).json({ error: "Administrator record not found." });
    const currentPassword = String(req.body?.currentPassword ?? "");
    const currentSecretCode = String(req.body?.currentSecretCode ?? "").trim();
    const customSecretCode = String(req.body?.newSecretCode ?? "").trim();
    if (adminRow.secretCodeHash) {
      if (currentSecretCode) {
        const check = await verifyAdminSecretWithLockout(adminRow, currentSecretCode);
        if (!check.ok) return res.status(check.status).json({ error: check.error });
      } else if (!currentPassword || !await import_bcryptjs3.default.compare(currentPassword, adminRow.passwordHash)) {
        return res.status(401).json({
          error: "Verify your current password or existing 4-digit secret code to rotate."
        });
      }
    } else if (currentPassword && !await import_bcryptjs3.default.compare(currentPassword, adminRow.passwordHash)) {
      return res.status(401).json({ error: "Incorrect administrator password." });
    }
    const nextCode = customSecretCode || generateMemorableSecretCode();
    if (!/^\d{4,12}$/.test(nextCode) || WEAK_SECRET_CODES.has(nextCode)) {
      return res.status(400).json({
        error: "Choose or generate a valid non-trivial numeric code of at least 4 digits."
      });
    }
    const secretCodeHash = await import_bcryptjs3.default.hash(nextCode, 10);
    await db.update(admins3).set({
      secretCodeHash,
      secretCodeUpdatedAt: /* @__PURE__ */ new Date(),
      secretVerifyAttempts: 0,
      secretLockedUntil: null,
      setupCompleted: 1
    }).where((0, import_drizzle_orm10.eq)(admins3.id, adminId));
    await logAdminAction(
      req,
      "Rotate Super Admin Secret Code",
      "admin",
      adminId,
      adminRow.fullName,
      "New 4-digit proof code issued"
    );
    res.json({ success: true, secretCode: nextCode });
  } catch (err) {
    sendServerError(res, "Rotate secret code failed:", err);
  }
});
adminRouter.post("/security/reset-defaults", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "admin")) return;
  try {
    const adminId = req.dbUser.linkedEntityId;
    const [adminRow] = await db.select().from(admins3).where((0, import_drizzle_orm10.eq)(admins3.id, adminId)).limit(1);
    if (!adminRow) return res.status(404).json({ error: "Administrator record not found." });
    const secretCode = String(req.body?.secretCode ?? "").trim();
    if (!/^\d{4,12}$/.test(secretCode)) {
      return res.status(400).json({ error: "Enter your 4-digit secret proof code to authorize this reset." });
    }
    const check = await verifyAdminSecretWithLockout(adminRow, secretCode);
    if (!check.ok) return res.status(check.status).json({ error: check.error });
    const resetSummary = await wipeDemoPlatformDefaults();
    await logAdminAction(
      req,
      "Reset Platform Demo Defaults",
      "system",
      null,
      "Demo Sandbox Data",
      `Removed ${resetSummary.demoSchoolsRemoved} demo schools, ${resetSummary.demoDebsRemoved + resetSummary.demoPeoRemoved + resetSummary.demoDistrictAdminsRemoved} demo officers`
    );
    res.json({
      success: true,
      resetSummary,
      message: "Demo schools, demo officers, and sample requests were cleared while preserving live data and Zambia districts."
    });
  } catch (err) {
    sendServerError(res, "Reset platform defaults failed:", err);
  }
});

// src/routes/authRoutes.ts
var import_crypto4 = __toESM(require("crypto"), 1);
var import_bcryptjs4 = __toESM(require("bcryptjs"), 1);
var import_drizzle_orm11 = require("drizzle-orm");
var import_express2 = require("express");
var authRouter = (0, import_express2.Router)();
var DEVICE_COOKIE_NAME = "edl_device_id";
var DEVICE_TTL_MS = 90 * 24 * 60 * 60 * 1e3;
function parseCookies(req) {
  const header = req.headers.cookie;
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}
function getDeviceTokenHashFromReq(req) {
  const cookies = parseCookies(req);
  const raw = cookies[DEVICE_COOKIE_NAME];
  if (!raw || !/^[a-f0-9]{64}$/i.test(raw)) return null;
  const hash = import_crypto4.default.createHash("sha256").update(raw).digest("hex");
  return { raw, hash };
}
function setDeviceCookie(req, res, rawToken) {
  const forwardedProto = String(req.headers["x-forwarded-proto"] ?? "").toLowerCase();
  const isHttps = req.secure || forwardedProto === "https" || process.env.VERCEL === "1";
  if (isHttps) {
    res.cookie(DEVICE_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      partitioned: true,
      path: "/",
      maxAge: DEVICE_TTL_MS
    });
  } else {
    res.cookie(DEVICE_COOKIE_NAME, rawToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: DEVICE_TTL_MS
    });
  }
}
function verifyCookieCsrf(req, res) {
  const xrw = String(req.headers["x-requested-with"] ?? "").trim().toLowerCase();
  if (xrw !== "edulincore") {
    res.status(403).json({ error: "Forbidden: Invalid request header." });
    return false;
  }
  const origin = req.headers.origin;
  const host = req.get("host");
  if (origin && host) {
    try {
      const parsed = new URL(origin);
      if (parsed.host !== host) {
        res.status(403).json({ error: "Forbidden: Cross-origin device request blocked." });
        return false;
      }
    } catch {
      res.status(403).json({ error: "Forbidden: Malformed origin header." });
      return false;
    }
  }
  return true;
}
async function resolvePortalEntity(role, entityId, schoolIdHint) {
  let school = null;
  let resolvedSchoolId = schoolIdHint ?? null;
  let profile = null;
  let email = "";
  let displayName = "";
  let identityLabel = "";
  let requiresReset = false;
  let isDemo = false;
  if (role === "admin") {
    const [row] = await db.select().from(admins3).where((0, import_drizzle_orm11.eq)(admins3.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = row.email;
    requiresReset = row.requiresReset === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      roleLabel: row.roleLabel,
      requiresReset: row.requiresReset,
      setupCompleted: row.setupCompleted,
      isDefaultSeeded: row.isDefaultSeeded,
      hasSecretCode: Boolean(row.secretCodeHash)
    };
  } else if (role === "peo") {
    const [row] = await db.select().from(peoOfficers3).where((0, import_drizzle_orm11.eq)(peoOfficers3.id, entityId)).limit(1);
    if (!row || row.isActive !== 1 || row.province.trim().toLowerCase() === "all provinces") return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = `${row.province} PEO`;
    requiresReset = row.requiresReset === 1;
    isDemo = row.isDemo === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      officeTitle: row.officeTitle,
      province: row.province,
      requiresReset: row.requiresReset
    };
  } else if (role === "debs") {
    const [row] = await db.select().from(debsOfficers3).where((0, import_drizzle_orm11.eq)(debsOfficers3.id, entityId)).limit(1);
    if (!row || row.isActive !== 1 || row.district.trim().toLowerCase() === "all districts") return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = `${row.district} DEBS`;
    requiresReset = row.requiresReset === 1;
    isDemo = row.isDemo === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      officeTitle: row.officeTitle,
      district: row.district,
      province: row.province,
      requiresReset: row.requiresReset
    };
  } else if (role === "district_admin") {
    const [row] = await db.select().from(districtAdmins3).where((0, import_drizzle_orm11.eq)(districtAdmins3.id, entityId)).limit(1);
    if (!row || row.isActive !== 1 || row.district.trim().toLowerCase() === "all districts") return null;
    resolvedSchoolId = null;
    displayName = toUpperName(row.fullName);
    email = row.email;
    identityLabel = `${row.district} District Admin`;
    requiresReset = row.requiresReset === 1;
    isDemo = row.isDemo === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      officeTitle: row.officeTitle,
      district: row.district,
      province: row.province,
      requiresReset: row.requiresReset
    };
  } else if (role === "headteacher") {
    const [row] = await db.select().from(headteachers3).where((0, import_drizzle_orm11.eq)(headteachers3.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = row.email || `headteacher.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = Boolean(row.requiresReset || row.mustChangePassword);
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      requiresReset: requiresReset ? 1 : 0
    };
  } else if (role === "school_it") {
    const [row] = await db.select().from(schoolIt3).where((0, import_drizzle_orm11.eq)(schoolIt3.id, entityId)).limit(1);
    if (!row || row.isActive !== 1) return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = row.email || `school_it.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = Boolean(row.requiresReset || row.forcePasswordChange);
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      gender: row.gender,
      roleType: row.roleType || "primary",
      roleLabel: row.roleType === "assistant" ? "Assistant IT" : "Senior School IT",
      requiresReset: requiresReset ? 1 : 0
    };
  } else if (role === "teacher") {
    const [row] = await db.select().from(teachers3).where((0, import_drizzle_orm11.eq)(teachers3.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = row.email || `teacher.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = row.requiresReset === 1;
    profile = {
      id: row.id,
      fullName: displayName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      level: row.level,
      requiresReset: row.requiresReset
    };
  } else if (role === "parent") {
    const [row] = await db.select().from(parents3).where((0, import_drizzle_orm11.eq)(parents3.id, entityId)).limit(1);
    if (!row) return null;
    resolvedSchoolId = row.schoolId;
    displayName = row.fullName;
    email = row.email || `parent.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.email || row.phoneNumber;
    requiresReset = row.requiresReset === 1;
    profile = {
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      phoneNumber: row.phoneNumber,
      relationship: row.relationship,
      requiresReset: row.requiresReset
    };
  } else if (role === "student") {
    const [row] = await db.select().from(students3).where((0, import_drizzle_orm11.eq)(students3.id, entityId)).limit(1);
    if (!row || row.status === "removed") return null;
    resolvedSchoolId = row.schoolId;
    displayName = toUpperName(row.fullName);
    email = `student.${row.id}@school-${row.schoolId}.edulincore.local`;
    identityLabel = row.studentIdNumber;
    requiresReset = false;
    profile = {
      id: row.id,
      fullName: displayName,
      studentIdNumber: row.studentIdNumber,
      gender: row.gender,
      requiresReset: 0
    };
  } else {
    return null;
  }
  if (!profile) return null;
  if (resolvedSchoolId) {
    const [foundSchool] = await db.select().from(schools3).where((0, import_drizzle_orm11.eq)(schools3.id, resolvedSchoolId)).limit(1);
    school = foundSchool ?? null;
    if (!school || school.isDeleted === 1) return null;
    isDemo = school.isDemo === 1;
  }
  const isSuspended = school?.isSuspended === 1;
  const suspensionReason = isSuspended ? school?.suspensionReason?.trim() || "Administrative suspension" : null;
  if (isSuspended) {
    requiresReset = false;
    profile.requiresReset = 0;
  }
  const schoolName = role === "peo" ? `${String(profile.province ?? "Provincial")} Provincial Education Office` : role === "district_admin" ? `${String(profile.district ?? "District")} District System Admin` : role === "debs" ? `${String(profile.district ?? "District")} Education Office` : school?.schoolName ?? "EduLinCore Platform";
  return {
    portalSession: {
      role,
      schoolId: resolvedSchoolId,
      schoolName,
      schoolCode: school?.schoolCode ?? null,
      schoolLevel: school?.schoolLevel ?? null,
      district: profile.district ?? school?.district ?? null,
      province: profile.province ?? school?.province ?? null,
      entityId,
      isDemo,
      isSuspended,
      suspensionReason,
      profile
    },
    email,
    displayName,
    identityLabel,
    requiresReset
  };
}
async function upsertRememberedDevice(req, res, session, identityLabel, createIfMissing = true) {
  const existing = getDeviceTokenHashFromReq(req);
  if (!existing && !createIfMissing) return;
  const rawToken = existing?.raw ?? import_crypto4.default.randomBytes(32).toString("hex");
  const tokenHash = existing?.hash ?? import_crypto4.default.createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + DEVICE_TTL_MS);
  const [existingRow] = await db.select({ id: trustedDevices3.id }).from(trustedDevices3).where(
    (0, import_drizzle_orm11.and)(
      (0, import_drizzle_orm11.eq)(trustedDevices3.deviceTokenHash, tokenHash),
      (0, import_drizzle_orm11.eq)(trustedDevices3.role, session.role),
      (0, import_drizzle_orm11.eq)(trustedDevices3.entityId, session.entityId)
    )
  ).limit(1);
  if (!existingRow && !createIfMissing) return;
  setDeviceCookie(req, res, rawToken);
  const storedDisplayName = session.role === "parent" ? String(session.profile.fullName ?? identityLabel) : toUpperName(session.profile.fullName ?? identityLabel);
  if (existingRow) {
    await db.update(trustedDevices3).set({
      schoolId: session.schoolId,
      displayName: storedDisplayName,
      identityLabel,
      schoolName: session.schoolName,
      schoolCode: session.schoolCode ?? null,
      staySignedIn: 1,
      lastUsedAt: /* @__PURE__ */ new Date(),
      expiresAt
    }).where((0, import_drizzle_orm11.eq)(trustedDevices3.id, existingRow.id));
  } else {
    await db.insert(trustedDevices3).values({
      deviceTokenHash: tokenHash,
      role: session.role,
      schoolId: session.schoolId,
      entityId: session.entityId,
      displayName: storedDisplayName,
      identityLabel,
      schoolName: session.schoolName,
      schoolCode: session.schoolCode ?? null,
      staySignedIn: 1,
      lastUsedAt: /* @__PURE__ */ new Date(),
      expiresAt
    });
  }
}
async function issueSessionLinkAndToken(req, role, schoolId, entityId, email, displayName) {
  const uid = req.dbUser?.uid ?? `portal:${role}:${entityId}`;
  if (!req.dbUser) {
    await getOrCreateUser(uid, email, displayName);
  }
  await updateUserPortalLink(uid, role, schoolId, entityId);
  return signPortalToken({
    uid,
    role,
    schoolId,
    entityId,
    email,
    displayName
  });
}
authRouter.get("/session", requireAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const dbUser = req.dbUser;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.json({ portalSession: null, firebaseUser: dbUser });
    }
    let profile = null;
    let school = null;
    if (dbUser.linkedSchoolId) {
      const [foundSchool] = await db.select().from(schools3).where((0, import_drizzle_orm11.eq)(schools3.id, dbUser.linkedSchoolId)).limit(1);
      school = foundSchool ?? null;
      if (!school || school.isDeleted === 1) {
        await updateUserPortalLink(dbUser.uid, null, null, null);
        return res.json({ portalSession: null, firebaseUser: dbUser });
      }
    }
    if (dbUser.linkedRole === "admin") {
      const [row] = await db.select().from(admins3).where((0, import_drizzle_orm11.eq)(admins3.id, dbUser.linkedEntityId)).limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          roleLabel: row.roleLabel,
          requiresReset: row.requiresReset,
          setupCompleted: row.setupCompleted,
          isDefaultSeeded: row.isDefaultSeeded,
          hasSecretCode: Boolean(row.secretCodeHash)
        };
      }
    } else if (dbUser.linkedRole === "peo") {
      const [row] = await db.select().from(peoOfficers3).where((0, import_drizzle_orm11.eq)(peoOfficers3.id, dbUser.linkedEntityId)).limit(1);
      if (row && row.isActive === 1 && row.province.trim().toLowerCase() !== "all provinces") {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          officeTitle: row.officeTitle,
          province: row.province,
          requiresReset: row.requiresReset,
          isDemo: row.isDemo === 1
        };
      }
    } else if (dbUser.linkedRole === "debs") {
      const [row] = await db.select().from(debsOfficers3).where((0, import_drizzle_orm11.eq)(debsOfficers3.id, dbUser.linkedEntityId)).limit(1);
      if (row && row.isActive === 1 && row.district.trim().toLowerCase() !== "all districts") {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          officeTitle: row.officeTitle,
          district: row.district,
          province: row.province,
          requiresReset: row.requiresReset,
          isDemo: row.isDemo === 1
        };
      }
    } else if (dbUser.linkedRole === "district_admin") {
      const [row] = await db.select().from(districtAdmins3).where((0, import_drizzle_orm11.eq)(districtAdmins3.id, dbUser.linkedEntityId)).limit(1);
      if (row && row.isActive === 1 && row.district.trim().toLowerCase() !== "all districts") {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          officeTitle: row.officeTitle,
          district: row.district,
          province: row.province,
          requiresReset: row.requiresReset,
          isDemo: row.isDemo === 1
        };
      }
    } else if (dbUser.linkedRole === "headteacher") {
      const [row] = await db.select().from(headteachers3).where((0, import_drizzle_orm11.eq)(headteachers3.id, dbUser.linkedEntityId)).limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          requiresReset: row.requiresReset || row.mustChangePassword
        };
      }
    } else if (dbUser.linkedRole === "school_it") {
      const [row] = await db.select().from(schoolIt3).where((0, import_drizzle_orm11.eq)(schoolIt3.id, dbUser.linkedEntityId)).limit(1);
      if (row && row.isActive === 1) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          gender: row.gender,
          roleType: row.roleType || "primary",
          roleLabel: row.roleType === "assistant" ? "Assistant IT" : "Senior School IT",
          requiresReset: row.requiresReset || row.forcePasswordChange
        };
      }
    } else if (dbUser.linkedRole === "teacher") {
      const [row] = await db.select().from(teachers3).where((0, import_drizzle_orm11.eq)(teachers3.id, dbUser.linkedEntityId)).limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          email: row.email,
          phoneNumber: row.phoneNumber,
          level: row.level,
          requiresReset: row.requiresReset
        };
      }
    } else if (dbUser.linkedRole === "parent") {
      const [row] = await db.select().from(parents3).where((0, import_drizzle_orm11.eq)(parents3.id, dbUser.linkedEntityId)).limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: row.fullName,
          email: row.email,
          phoneNumber: row.phoneNumber,
          relationship: row.relationship,
          requiresReset: row.requiresReset
        };
      }
    } else if (dbUser.linkedRole === "student") {
      const [row] = await db.select().from(students3).where((0, import_drizzle_orm11.eq)(students3.id, dbUser.linkedEntityId)).limit(1);
      if (row) {
        profile = {
          id: row.id,
          fullName: toUpperName(row.fullName),
          studentIdNumber: row.studentIdNumber,
          gender: row.gender,
          requiresReset: 0
        };
      }
    }
    if (!profile) {
      await updateUserPortalLink(dbUser.uid, null, null, null);
      return res.json({ portalSession: null, firebaseUser: dbUser });
    }
    const isSuspended = school?.isSuspended === 1;
    const suspensionReason = isSuspended ? school?.suspensionReason?.trim() || "Administrative suspension" : null;
    const isDemo = dbUser.linkedRole === "debs" || dbUser.linkedRole === "peo" || dbUser.linkedRole === "district_admin" ? Boolean(profile.isDemo) : school?.isDemo === 1;
    return res.json({
      firebaseUser: dbUser,
      portalSession: {
        role: dbUser.linkedRole,
        schoolId: dbUser.linkedSchoolId,
        schoolName: dbUser.linkedRole === "peo" ? `${String(profile.province ?? "Provincial")} Provincial Education Office` : dbUser.linkedRole === "district_admin" ? `${String(profile.district ?? "District")} District System Admin` : dbUser.linkedRole === "debs" ? `${String(profile.district ?? "District")} Education Office` : school?.schoolName ?? "EduLinCore Platform",
        schoolLevel: school?.schoolLevel ?? null,
        schoolCode: school?.schoolCode ?? null,
        district: profile.district ?? school?.district ?? null,
        province: profile.province ?? school?.province ?? null,
        entityId: dbUser.linkedEntityId,
        isDemo,
        isSuspended,
        suspensionReason,
        profile
      }
    });
  } catch (err) {
    sendServerError(res, "Session hydration failed:", err);
  }
});
authRouter.post("/school-login", optionalAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const role = String(req.body?.role ?? "").trim();
    const schoolIdRaw = Number(req.body?.schoolId || 0);
    const schoolCode = String(req.body?.schoolCode ?? "").trim();
    const schoolName = String(req.body?.schoolName ?? "").trim();
    const identity = String(req.body?.identity ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!role || !schoolIdRaw && !schoolCode && !schoolName || !identity) {
      return res.status(400).json({ error: "Role, school selection (or Center Code), and identity are required." });
    }
    let school;
    if (schoolIdRaw > 0) {
      const [found] = await db.select().from(schools3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(schools3.id, schoolIdRaw), (0, import_drizzle_orm11.eq)(schools3.isDeleted, 0))).limit(1);
      school = found;
    } else if (schoolCode) {
      const [found] = await db.select().from(schools3).where(
        (0, import_drizzle_orm11.and)(
          (0, import_drizzle_orm11.eq)(schools3.isDeleted, 0),
          import_drizzle_orm11.sql`LOWER(${schools3.schoolCode}) = LOWER(${schoolCode})`
        )
      ).limit(1);
      school = found;
    } else {
      const matches = await db.select().from(schools3).where((0, import_drizzle_orm11.and)(ciLike(schools3.schoolName, schoolName), (0, import_drizzle_orm11.eq)(schools3.isDeleted, 0)));
      if (matches.length > 1) {
        return res.status(409).json({
          error: `Multiple schools are named "${schoolName}". Please choose your school with its Center Code and District from the list.`
        });
      }
      school = matches[0];
    }
    if (!school) {
      return res.status(404).json({ error: "School or Center Code not found in the system." });
    }
    let entityId = null;
    let fullName = "";
    let requiresReset = 0;
    let extraProfile = {};
    if (role === "headteacher") {
      const [user] = await db.select().from(headteachers3).where(
        (0, import_drizzle_orm11.and)(
          (0, import_drizzle_orm11.eq)(headteachers3.schoolId, school.id),
          (0, import_drizzle_orm11.or)(ciLike(headteachers3.email, identity), (0, import_drizzle_orm11.eq)(headteachers3.phoneNumber, identity))
        )
      ).limit(1);
      if (!user || !await import_bcryptjs4.default.compare(password, user.passwordHash)) {
        return res.status(401).json({ error: "Invalid headteacher credentials." });
      }
      entityId = user.id;
      fullName = toUpperName(user.fullName);
      requiresReset = user.requiresReset || user.mustChangePassword ? 1 : 0;
    } else if (role === "school_it") {
      const candidates = await db.select().from(schoolIt3).where(
        (0, import_drizzle_orm11.and)(
          (0, import_drizzle_orm11.eq)(schoolIt3.schoolId, school.id),
          (0, import_drizzle_orm11.or)(
            ciLike(schoolIt3.email, identity),
            (0, import_drizzle_orm11.eq)(schoolIt3.phoneNumber, identity),
            ciLike(schoolIt3.fullName, identity)
          )
        )
      );
      let matched = null;
      for (const candidate of candidates) {
        if (await import_bcryptjs4.default.compare(password, candidate.passwordHash)) {
          matched = candidate;
          break;
        }
      }
      if (!matched) {
        return res.status(401).json({ error: "Invalid School IT credentials." });
      }
      if (matched.isActive !== 1) {
        return res.status(403).json({
          error: "This School IT account has been deactivated. Contact your School IT Officer or Headteacher."
        });
      }
      entityId = matched.id;
      fullName = toUpperName(matched.fullName);
      requiresReset = matched.requiresReset || matched.forcePasswordChange ? 1 : 0;
      extraProfile = {
        roleType: matched.roleType || "primary",
        roleLabel: matched.roleType === "assistant" ? "Assistant IT" : "Senior School IT"
      };
    } else if (role === "teacher") {
      const [user] = await db.select().from(teachers3).where(
        (0, import_drizzle_orm11.and)(
          (0, import_drizzle_orm11.eq)(teachers3.schoolId, school.id),
          (0, import_drizzle_orm11.or)(ciLike(teachers3.email, identity), (0, import_drizzle_orm11.eq)(teachers3.phoneNumber, identity))
        )
      ).limit(1);
      if (!user || !await import_bcryptjs4.default.compare(password, user.passwordHash)) {
        return res.status(401).json({ error: "Invalid teacher credentials." });
      }
      entityId = user.id;
      fullName = toUpperName(user.fullName);
      requiresReset = user.requiresReset ? 1 : 0;
    } else if (role === "parent") {
      const [user] = await db.select().from(parents3).where(
        (0, import_drizzle_orm11.and)(
          (0, import_drizzle_orm11.eq)(parents3.schoolId, school.id),
          (0, import_drizzle_orm11.or)(ciLike(parents3.email, identity), (0, import_drizzle_orm11.eq)(parents3.phoneNumber, identity))
        )
      ).limit(1);
      if (!user || !await import_bcryptjs4.default.compare(password, user.passwordHash)) {
        return res.status(401).json({ error: "Invalid parent/guardian credentials." });
      }
      entityId = user.id;
      fullName = user.fullName;
      requiresReset = user.requiresReset ? 1 : 0;
    } else if (role === "student") {
      const [student] = await db.select().from(students3).where(
        (0, import_drizzle_orm11.and)(
          (0, import_drizzle_orm11.eq)(students3.schoolId, school.id),
          (0, import_drizzle_orm11.or)(
            ciLike(students3.studentIdNumber, identity),
            ciLike(students3.fullName, identity)
          )
        )
      ).limit(1);
      if (!student) {
        return res.status(401).json({ error: "Student record not found in this school." });
      }
      entityId = student.id;
      fullName = toUpperName(student.fullName);
      requiresReset = 0;
    } else {
      return res.status(400).json({ error: "Invalid user role selected." });
    }
    const authToken = await issueSessionLinkAndToken(
      req,
      role,
      school.id,
      entityId,
      `${role}.${entityId}@school-${school.id}.edulincore.local`,
      fullName
    );
    const isSuspended = school.isSuspended === 1;
    const suspensionReason = isSuspended ? school.suspensionReason?.trim() || "Administrative suspension" : null;
    const portalSessionObj = {
      role,
      schoolId: school.id,
      schoolName: school.schoolName,
      schoolCode: school.schoolCode ?? null,
      schoolLevel: school.schoolLevel,
      district: school.district ?? null,
      province: school.province ?? null,
      entityId,
      isDemo: school.isDemo === 1,
      isSuspended,
      suspensionReason,
      profile: {
        id: entityId,
        fullName,
        requiresReset: isSuspended ? 0 : requiresReset,
        ...extraProfile
      }
    };
    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, identity, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, identity, false);
    }
    return res.json({
      success: true,
      authToken,
      requiresReset: !isSuspended && requiresReset === 1,
      portalSession: portalSessionObj
    });
  } catch (err) {
    sendServerError(res, "School login failed:", err);
  }
});
authRouter.post("/admin-login", optionalAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const email = String(req.body?.email ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }
    const [adminRow] = await db.select().from(admins3).where(ciLike(admins3.email, email)).limit(1);
    if (!adminRow || !await import_bcryptjs4.default.compare(password, adminRow.passwordHash)) {
      return res.status(401).json({ error: "Invalid administrator credentials." });
    }
    const adminFullName = toUpperName(adminRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      "admin",
      null,
      adminRow.id,
      adminRow.email,
      adminFullName
    );
    const portalSessionObj = {
      role: "admin",
      schoolId: null,
      schoolName: "EduLinCore Platform",
      schoolCode: null,
      schoolLevel: null,
      district: null,
      province: null,
      entityId: adminRow.id,
      isDemo: false,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: adminRow.id,
        fullName: adminFullName,
        email: adminRow.email,
        phoneNumber: adminRow.phoneNumber,
        roleLabel: adminRow.roleLabel,
        requiresReset: adminRow.requiresReset,
        setupCompleted: adminRow.setupCompleted,
        isDefaultSeeded: adminRow.isDefaultSeeded,
        hasSecretCode: Boolean(adminRow.secretCodeHash)
      }
    };
    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, adminRow.email, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, adminRow.email, false);
    }
    return res.json({
      success: true,
      authToken,
      requiresReset: adminRow.requiresReset === 1,
      portalSession: portalSessionObj
    });
  } catch (err) {
    sendServerError(res, "Admin login failed:", err);
  }
});
authRouter.post("/debs-login", optionalAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const identity = String(req.body?.identity ?? req.body?.email ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!identity || !password) {
      return res.status(400).json({ error: "Email or phone number and password are required." });
    }
    const [debsRow] = await db.select().from(debsOfficers3).where((0, import_drizzle_orm11.or)(ciLike(debsOfficers3.email, identity), (0, import_drizzle_orm11.eq)(debsOfficers3.phoneNumber, identity))).limit(1);
    if (!debsRow || !await import_bcryptjs4.default.compare(password, debsRow.passwordHash)) {
      return res.status(401).json({ error: "Invalid District Education Board credentials." });
    }
    if (debsRow.isActive !== 1) {
      return res.status(403).json({
        error: "This DEBS officer account has been deactivated. Contact your District System Admin or Super Admin."
      });
    }
    if (debsRow.district.trim().toLowerCase() === "all districts") {
      return res.status(403).json({
        error: "Multi-district logins are disabled. Please sign in with a district-specific DEBS account."
      });
    }
    const debsFullName = toUpperName(debsRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      "debs",
      null,
      debsRow.id,
      debsRow.email,
      debsFullName
    );
    const portalSessionObj = {
      role: "debs",
      schoolId: null,
      schoolName: `${debsRow.district} Education Office`,
      schoolCode: null,
      schoolLevel: null,
      district: debsRow.district,
      province: debsRow.province,
      entityId: debsRow.id,
      isDemo: debsRow.isDemo === 1,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: debsRow.id,
        fullName: debsFullName,
        email: debsRow.email,
        phoneNumber: debsRow.phoneNumber,
        officeTitle: debsRow.officeTitle,
        district: debsRow.district,
        province: debsRow.province,
        requiresReset: debsRow.requiresReset
      }
    };
    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${debsRow.district} DEBS`, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${debsRow.district} DEBS`, false);
    }
    return res.json({
      success: true,
      authToken,
      requiresReset: debsRow.requiresReset === 1,
      portalSession: portalSessionObj
    });
  } catch (err) {
    sendServerError(res, "DEBS login failed:", err);
  }
});
authRouter.post("/peo-login", optionalAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const identity = String(req.body?.identity ?? req.body?.email ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!identity || !password) {
      return res.status(400).json({ error: "Email or phone number and password are required." });
    }
    const [peoRow] = await db.select().from(peoOfficers3).where((0, import_drizzle_orm11.or)(ciLike(peoOfficers3.email, identity), (0, import_drizzle_orm11.eq)(peoOfficers3.phoneNumber, identity))).limit(1);
    if (!peoRow || !await import_bcryptjs4.default.compare(password, peoRow.passwordHash)) {
      return res.status(401).json({ error: "Invalid Provincial Education Office credentials." });
    }
    if (peoRow.isActive !== 1) {
      return res.status(403).json({
        error: "This PEO officer account has been deactivated. Contact the Super Admin."
      });
    }
    if (peoRow.province.trim().toLowerCase() === "all provinces") {
      return res.status(403).json({
        error: "Each PEO officer must be scoped to a specific province."
      });
    }
    const peoFullName = toUpperName(peoRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      "peo",
      null,
      peoRow.id,
      peoRow.email,
      peoFullName
    );
    const portalSessionObj = {
      role: "peo",
      schoolId: null,
      schoolName: `${peoRow.province} Provincial Education Office`,
      schoolCode: null,
      schoolLevel: null,
      district: null,
      province: peoRow.province,
      entityId: peoRow.id,
      isDemo: peoRow.isDemo === 1,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: peoRow.id,
        fullName: peoFullName,
        email: peoRow.email,
        phoneNumber: peoRow.phoneNumber,
        officeTitle: peoRow.officeTitle,
        province: peoRow.province,
        requiresReset: peoRow.requiresReset
      }
    };
    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${peoRow.province} PEO`, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, portalSessionObj, `${peoRow.province} PEO`, false);
    }
    return res.json({
      success: true,
      authToken,
      requiresReset: peoRow.requiresReset === 1,
      portalSession: portalSessionObj
    });
  } catch (err) {
    sendServerError(res, "PEO login failed:", err);
  }
});
authRouter.post("/district-admin-login", optionalAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const identity = String(req.body?.identity ?? req.body?.email ?? "").trim();
    const password = String(req.body?.password ?? "");
    if (!identity || !password) {
      return res.status(400).json({ error: "Email or phone number and password are required." });
    }
    const [daRow] = await db.select().from(districtAdmins3).where((0, import_drizzle_orm11.or)(ciLike(districtAdmins3.email, identity), (0, import_drizzle_orm11.eq)(districtAdmins3.phoneNumber, identity))).limit(1);
    if (!daRow || !await import_bcryptjs4.default.compare(password, daRow.passwordHash)) {
      return res.status(401).json({ error: "Invalid District System Admin credentials." });
    }
    if (daRow.isActive !== 1) {
      return res.status(403).json({
        error: "This District System Admin account has been deactivated. Contact the Super Admin."
      });
    }
    if (daRow.district.trim().toLowerCase() === "all districts") {
      return res.status(403).json({
        error: "Each District System Admin must be assigned to a specific district."
      });
    }
    const daFullName = toUpperName(daRow.fullName);
    const authToken = await issueSessionLinkAndToken(
      req,
      "district_admin",
      null,
      daRow.id,
      daRow.email,
      daFullName
    );
    const portalSessionObj = {
      role: "district_admin",
      schoolId: null,
      schoolName: `${daRow.district} District System Admin`,
      schoolCode: null,
      schoolLevel: null,
      district: daRow.district,
      province: daRow.province,
      entityId: daRow.id,
      isDemo: daRow.isDemo === 1,
      isSuspended: false,
      suspensionReason: null,
      profile: {
        id: daRow.id,
        fullName: daFullName,
        email: daRow.email,
        phoneNumber: daRow.phoneNumber,
        officeTitle: daRow.officeTitle,
        district: daRow.district,
        province: daRow.province,
        requiresReset: daRow.requiresReset
      }
    };
    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(
        req,
        res,
        portalSessionObj,
        `${daRow.district} District Admin`,
        true
      );
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(
        req,
        res,
        portalSessionObj,
        `${daRow.district} District Admin`,
        false
      );
    }
    return res.json({
      success: true,
      authToken,
      requiresReset: daRow.requiresReset === 1,
      portalSession: portalSessionObj
    });
  } catch (err) {
    sendServerError(res, "District Admin login failed:", err);
  }
});
authRouter.post("/demo-login", optionalAuth, async (req, res) => {
  try {
    await ensureSeeded();
    const role = String(req.body?.role ?? "").trim();
    const variant = String(req.body?.variant ?? "combined").trim();
    if (role === "peo") {
      const [peoRow] = await db.select().from(peoOfficers3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(peoOfficers3.isDemo, 1), (0, import_drizzle_orm11.eq)(peoOfficers3.isActive, 1))).limit(1);
      if (!peoRow) {
        return res.status(404).json({ error: "Demo PEO account is not provisioned." });
      }
      const peoFullName = toUpperName(peoRow.fullName);
      const authToken2 = await issueSessionLinkAndToken(
        req,
        "peo",
        null,
        peoRow.id,
        peoRow.email,
        peoFullName
      );
      return res.json({
        success: true,
        authToken: authToken2,
        portalSession: {
          role: "peo",
          schoolId: null,
          schoolName: `${peoRow.province} Provincial Education Office`,
          schoolLevel: null,
          district: null,
          province: peoRow.province,
          entityId: peoRow.id,
          isDemo: true,
          profile: {
            id: peoRow.id,
            fullName: peoFullName,
            email: peoRow.email,
            phoneNumber: peoRow.phoneNumber,
            officeTitle: peoRow.officeTitle,
            province: peoRow.province,
            requiresReset: 0
          }
        }
      });
    }
    if (role === "debs") {
      const [debsRow] = await db.select().from(debsOfficers3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(debsOfficers3.isDemo, 1), (0, import_drizzle_orm11.eq)(debsOfficers3.isActive, 1))).limit(1);
      if (!debsRow) {
        return res.status(404).json({ error: "Demo DEBS account is not provisioned." });
      }
      const debsFullName = toUpperName(debsRow.fullName);
      const authToken2 = await issueSessionLinkAndToken(
        req,
        "debs",
        null,
        debsRow.id,
        debsRow.email,
        debsFullName
      );
      return res.json({
        success: true,
        authToken: authToken2,
        portalSession: {
          role: "debs",
          schoolId: null,
          schoolName: `${debsRow.district} Education Office`,
          schoolLevel: null,
          district: debsRow.district,
          province: debsRow.province,
          entityId: debsRow.id,
          isDemo: true,
          profile: {
            id: debsRow.id,
            fullName: debsFullName,
            email: debsRow.email,
            phoneNumber: debsRow.phoneNumber,
            officeTitle: debsRow.officeTitle,
            district: debsRow.district,
            province: debsRow.province,
            requiresReset: 0
          }
        }
      });
    }
    if (role === "district_admin") {
      const [daRow] = await db.select().from(districtAdmins3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(districtAdmins3.isDemo, 1), (0, import_drizzle_orm11.eq)(districtAdmins3.isActive, 1))).limit(1);
      if (!daRow) {
        return res.status(404).json({ error: "Demo District System Admin account is not provisioned." });
      }
      const daFullName = toUpperName(daRow.fullName);
      const authToken2 = await issueSessionLinkAndToken(
        req,
        "district_admin",
        null,
        daRow.id,
        daRow.email,
        daFullName
      );
      return res.json({
        success: true,
        authToken: authToken2,
        portalSession: {
          role: "district_admin",
          schoolId: null,
          schoolName: `${daRow.district} District System Admin`,
          schoolLevel: null,
          district: daRow.district,
          province: daRow.province,
          entityId: daRow.id,
          isDemo: true,
          profile: {
            id: daRow.id,
            fullName: daFullName,
            email: daRow.email,
            phoneNumber: daRow.phoneNumber,
            officeTitle: daRow.officeTitle,
            district: daRow.district,
            province: daRow.province,
            requiresReset: 0
          }
        }
      });
    }
    const demoSchoolCode = variant === "primary" ? "DEMO-PRI-02" : "DEMO-SCH-01";
    const [demoSchool] = await db.select().from(schools3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(schools3.isDemo, 1),
        (0, import_drizzle_orm11.eq)(schools3.isDeleted, 0),
        (0, import_drizzle_orm11.eq)(schools3.schoolCode, demoSchoolCode)
      )
    ).limit(1);
    const targetSchool = demoSchool ?? (await db.select().from(schools3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(schools3.isDemo, 1), (0, import_drizzle_orm11.eq)(schools3.isDeleted, 0))).limit(1))[0];
    if (!targetSchool) {
      return res.status(404).json({ error: "Demo school sandbox is not provisioned." });
    }
    let entityId = null;
    let fullName = "";
    let extraProfile = {};
    if (role === "headteacher") {
      const [row] = await db.select().from(headteachers3).where((0, import_drizzle_orm11.eq)(headteachers3.schoolId, targetSchool.id)).limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
      }
    } else if (role === "school_it") {
      const [row] = await db.select().from(schoolIt3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(schoolIt3.schoolId, targetSchool.id), (0, import_drizzle_orm11.eq)(schoolIt3.isActive, 1))).limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
        extraProfile = {
          roleType: row.roleType || "primary",
          roleLabel: row.roleType === "assistant" ? "Assistant IT" : "Senior School IT"
        };
      }
    } else if (role === "teacher") {
      const [row] = await db.select().from(teachers3).where((0, import_drizzle_orm11.eq)(teachers3.schoolId, targetSchool.id)).limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
        extraProfile = { level: row.level };
      }
    } else if (role === "parent") {
      const [row] = await db.select().from(parents3).where((0, import_drizzle_orm11.eq)(parents3.schoolId, targetSchool.id)).limit(1);
      if (row) {
        entityId = row.id;
        fullName = row.fullName;
        extraProfile = { relationship: row.relationship };
      }
    } else if (role === "student") {
      const [row] = await db.select().from(students3).where((0, import_drizzle_orm11.eq)(students3.schoolId, targetSchool.id)).limit(1);
      if (row) {
        entityId = row.id;
        fullName = toUpperName(row.fullName);
        extraProfile = { studentIdNumber: row.studentIdNumber, gender: row.gender };
      }
    } else {
      return res.status(400).json({ error: "Invalid demo role requested." });
    }
    if (!entityId) {
      return res.status(404).json({ error: `Demo ${role} account not found.` });
    }
    const authToken = await issueSessionLinkAndToken(
      req,
      role,
      targetSchool.id,
      entityId,
      `demo.${role}.${entityId}@school-${targetSchool.id}.edulincore.local`,
      fullName
    );
    return res.json({
      success: true,
      authToken,
      portalSession: {
        role,
        schoolId: targetSchool.id,
        schoolName: targetSchool.schoolName,
        schoolCode: targetSchool.schoolCode ?? null,
        schoolLevel: targetSchool.schoolLevel,
        district: targetSchool.district,
        province: targetSchool.province,
        entityId,
        isDemo: true,
        isSuspended: false,
        suspensionReason: null,
        profile: {
          id: entityId,
          fullName,
          requiresReset: 0,
          ...extraProfile
        }
      }
    });
  } catch (err) {
    sendServerError(res, "Demo login failed:", err);
  }
});
authRouter.post("/force-password", requireAuth, async (req, res) => {
  try {
    const dbUser = req.dbUser;
    const newPassword = String(req.body?.newPassword ?? "");
    if (newPassword.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.status(400).json({ error: "No active account session found." });
    }
    if (dbUser.linkedSchoolId) {
      const [school] = await db.select({
        isSuspended: schools3.isSuspended,
        isDeleted: schools3.isDeleted,
        isDemo: schools3.isDemo
      }).from(schools3).where((0, import_drizzle_orm11.eq)(schools3.id, dbUser.linkedSchoolId)).limit(1);
      if (!school || school.isDeleted === 1 || school.isSuspended === 1) {
        return res.status(403).json({
          error: "Account access is currently suspended. Contact the support team."
        });
      }
      if (school.isDemo === 1) {
        return res.status(403).json({
          error: "This is a Demo version. Password changes are disabled \u2014 to request the full version, please contact the Super Admin (admin@edulincore.com)."
        });
      }
    } else if (dbUser.linkedRole === "debs") {
      const [debsRow] = await db.select({ isDemo: debsOfficers3.isDemo }).from(debsOfficers3).where((0, import_drizzle_orm11.eq)(debsOfficers3.id, dbUser.linkedEntityId)).limit(1);
      if (debsRow?.isDemo === 1) {
        return res.status(403).json({
          error: "This is a Demo version. Password changes are disabled \u2014 to request the full version, please contact the Super Admin (admin@edulincore.com)."
        });
      }
    } else if (dbUser.linkedRole === "peo") {
      const [peoRow] = await db.select({ isDemo: peoOfficers3.isDemo }).from(peoOfficers3).where((0, import_drizzle_orm11.eq)(peoOfficers3.id, dbUser.linkedEntityId)).limit(1);
      if (peoRow?.isDemo === 1) {
        return res.status(403).json({
          error: "This is a Demo version. Password changes are disabled \u2014 to request the full version, please contact the Super Admin (admin@edulincore.com)."
        });
      }
    } else if (dbUser.linkedRole === "district_admin") {
      const [daRow] = await db.select({ isDemo: districtAdmins3.isDemo }).from(districtAdmins3).where((0, import_drizzle_orm11.eq)(districtAdmins3.id, dbUser.linkedEntityId)).limit(1);
      if (daRow?.isDemo === 1) {
        return res.status(403).json({
          error: "This is a Demo version. Password changes are disabled \u2014 to request the full version, please contact the Super Admin (admin@edulincore.com)."
        });
      }
    }
    const hashed = await import_bcryptjs4.default.hash(newPassword, 10);
    if (dbUser.linkedRole === "headteacher") {
      await db.update(headteachers3).set({ passwordHash: hashed, requiresReset: 0, mustChangePassword: 0 }).where((0, import_drizzle_orm11.eq)(headteachers3.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === "school_it") {
      await db.update(schoolIt3).set({ passwordHash: hashed, requiresReset: 0, forcePasswordChange: 0 }).where((0, import_drizzle_orm11.eq)(schoolIt3.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === "teacher") {
      await db.update(teachers3).set({ passwordHash: hashed, requiresReset: 0 }).where((0, import_drizzle_orm11.eq)(teachers3.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === "parent") {
      await db.update(parents3).set({ passwordHash: hashed, requiresReset: 0 }).where((0, import_drizzle_orm11.eq)(parents3.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === "debs") {
      await db.update(debsOfficers3).set({ passwordHash: hashed, requiresReset: 0 }).where((0, import_drizzle_orm11.eq)(debsOfficers3.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === "peo") {
      await db.update(peoOfficers3).set({ passwordHash: hashed, requiresReset: 0 }).where((0, import_drizzle_orm11.eq)(peoOfficers3.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === "district_admin") {
      await db.update(districtAdmins3).set({ passwordHash: hashed, requiresReset: 0 }).where((0, import_drizzle_orm11.eq)(districtAdmins3.id, dbUser.linkedEntityId));
    } else if (dbUser.linkedRole === "admin") {
      await db.update(admins3).set({ passwordHash: hashed, requiresReset: 0 }).where((0, import_drizzle_orm11.eq)(admins3.id, dbUser.linkedEntityId));
    } else {
      return res.status(400).json({ error: "Password updates are not applicable for students." });
    }
    res.json({ success: true, message: "Password updated successfully." });
  } catch (err) {
    sendServerError(res, "Force password update failed:", err);
  }
});
authRouter.post("/forgot-password", async (req, res) => {
  try {
    const role = String(req.body?.role ?? "").trim();
    const schoolIdRaw = Number(req.body?.schoolId || 0);
    const schoolCode = String(req.body?.schoolCode ?? "").trim();
    const schoolName = String(req.body?.schoolName ?? "").trim();
    const identity = String(req.body?.identity ?? "").trim();
    if (!role || !identity) {
      return res.status(400).json({ error: "Role and identity are required." });
    }
    if (["headteacher", "school_it", "teacher", "parent"].includes(role) && (schoolIdRaw > 0 || schoolCode || schoolName)) {
      let school;
      if (schoolIdRaw > 0) {
        const [found] = await db.select().from(schools3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(schools3.id, schoolIdRaw), (0, import_drizzle_orm11.eq)(schools3.isDeleted, 0))).limit(1);
        school = found;
      } else if (schoolCode) {
        const [found] = await db.select().from(schools3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(schools3.isDeleted, 0), import_drizzle_orm11.sql`LOWER(${schools3.schoolCode}) = LOWER(${schoolCode})`)).limit(1);
        school = found;
      } else {
        const matches = await db.select().from(schools3).where((0, import_drizzle_orm11.and)(ciLike(schools3.schoolName, schoolName), (0, import_drizzle_orm11.eq)(schools3.isDeleted, 0)));
        if (matches.length === 1) school = matches[0];
      }
      if (school && school.isDemo !== 1) {
        if (role === "headteacher") {
          await db.update(headteachers3).set({ requiresReset: 1 }).where(
            (0, import_drizzle_orm11.and)(
              (0, import_drizzle_orm11.eq)(headteachers3.schoolId, school.id),
              (0, import_drizzle_orm11.or)(ciLike(headteachers3.email, identity), (0, import_drizzle_orm11.eq)(headteachers3.phoneNumber, identity))
            )
          );
        } else if (role === "school_it") {
          await db.update(schoolIt3).set({ requiresReset: 1 }).where(
            (0, import_drizzle_orm11.and)(
              (0, import_drizzle_orm11.eq)(schoolIt3.schoolId, school.id),
              (0, import_drizzle_orm11.or)(ciLike(schoolIt3.email, identity), (0, import_drizzle_orm11.eq)(schoolIt3.phoneNumber, identity))
            )
          );
        } else if (role === "teacher") {
          await db.update(teachers3).set({ requiresReset: 1 }).where(
            (0, import_drizzle_orm11.and)(
              (0, import_drizzle_orm11.eq)(teachers3.schoolId, school.id),
              (0, import_drizzle_orm11.or)(ciLike(teachers3.email, identity), (0, import_drizzle_orm11.eq)(teachers3.phoneNumber, identity))
            )
          );
        } else if (role === "parent") {
          await db.update(parents3).set({ requiresReset: 1 }).where(
            (0, import_drizzle_orm11.and)(
              (0, import_drizzle_orm11.eq)(parents3.schoolId, school.id),
              (0, import_drizzle_orm11.or)(ciLike(parents3.email, identity), (0, import_drizzle_orm11.eq)(parents3.phoneNumber, identity))
            )
          );
        }
      }
    }
    res.json({
      success: true,
      message: "If a matching school account exists, it has been flagged for password reset. Contact your School IT Officer or System Support (0977323918)."
    });
  } catch (err) {
    sendServerError(res, "Forgot password failed:", err);
  }
});
authRouter.post("/portal-logout", requireAuth, async (req, res) => {
  try {
    const dbUser = req.dbUser;
    const device = getDeviceTokenHashFromReq(req);
    if (device && dbUser.linkedRole && dbUser.linkedEntityId) {
      await db.update(trustedDevices3).set({ staySignedIn: 0 }).where(
        (0, import_drizzle_orm11.and)(
          (0, import_drizzle_orm11.eq)(trustedDevices3.deviceTokenHash, device.hash),
          (0, import_drizzle_orm11.eq)(trustedDevices3.role, dbUser.linkedRole),
          (0, import_drizzle_orm11.eq)(trustedDevices3.entityId, dbUser.linkedEntityId)
        )
      );
    }
    await updateUserPortalLink(dbUser.uid, null, null, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Portal logout failed:", err);
  }
});
authRouter.get("/remembered-devices", async (req, res) => {
  try {
    await ensureSeeded();
    const device = getDeviceTokenHashFromReq(req);
    if (!device) {
      return res.json({ devices: [] });
    }
    const rows = await db.select().from(trustedDevices3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(trustedDevices3.deviceTokenHash, device.hash), (0, import_drizzle_orm11.gt)(trustedDevices3.expiresAt, /* @__PURE__ */ new Date()))).orderBy((0, import_drizzle_orm11.desc)(trustedDevices3.lastUsedAt));
    const validDevices = [];
    for (const row of rows) {
      const resolved = await resolvePortalEntity(row.role, row.entityId, row.schoolId);
      if (!resolved) {
        await db.delete(trustedDevices3).where((0, import_drizzle_orm11.eq)(trustedDevices3.id, row.id));
        continue;
      }
      validDevices.push({
        id: row.id,
        role: row.role,
        schoolId: resolved.portalSession.schoolId,
        entityId: row.entityId,
        displayName: resolved.displayName,
        identityLabel: row.identityLabel || resolved.identityLabel,
        schoolName: resolved.portalSession.schoolName,
        schoolCode: resolved.portalSession.schoolCode,
        staySignedIn: row.staySignedIn,
        lastUsedAt: row.lastUsedAt,
        isSuspended: resolved.portalSession.isSuspended
      });
    }
    res.json({ devices: validDevices });
  } catch (err) {
    sendServerError(res, "Load remembered devices failed:", err);
  }
});
authRouter.get("/auto-login", async (req, res) => {
  try {
    await ensureSeeded();
    const device = getDeviceTokenHashFromReq(req);
    if (!device) {
      return res.json({ authToken: null, portalSession: null });
    }
    const rows = await db.select().from(trustedDevices3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(trustedDevices3.deviceTokenHash, device.hash),
        (0, import_drizzle_orm11.eq)(trustedDevices3.staySignedIn, 1),
        (0, import_drizzle_orm11.gt)(trustedDevices3.expiresAt, /* @__PURE__ */ new Date())
      )
    ).orderBy((0, import_drizzle_orm11.desc)(trustedDevices3.lastUsedAt)).limit(3);
    for (const row of rows) {
      const resolved = await resolvePortalEntity(row.role, row.entityId, row.schoolId);
      if (!resolved) {
        await db.delete(trustedDevices3).where((0, import_drizzle_orm11.eq)(trustedDevices3.id, row.id));
        continue;
      }
      await db.update(trustedDevices3).set({
        lastUsedAt: /* @__PURE__ */ new Date(),
        expiresAt: new Date(Date.now() + DEVICE_TTL_MS)
      }).where((0, import_drizzle_orm11.eq)(trustedDevices3.id, row.id));
      const authToken = await issueSessionLinkAndToken(
        req,
        resolved.portalSession.role,
        resolved.portalSession.schoolId,
        resolved.portalSession.entityId,
        resolved.email,
        resolved.displayName
      );
      return res.json({
        authToken,
        requiresReset: resolved.requiresReset,
        portalSession: resolved.portalSession
      });
    }
    return res.json({ authToken: null, portalSession: null });
  } catch (err) {
    sendServerError(res, "Auto-login check failed:", err);
  }
});
authRouter.post("/device-login", optionalAuth, async (req, res) => {
  if (!verifyCookieCsrf(req, res)) return;
  try {
    await ensureSeeded();
    const device = getDeviceTokenHashFromReq(req);
    if (!device) {
      return res.status(401).json({ error: "This device is not registered for 1-tap login yet." });
    }
    const deviceRecordId = Number(req.body?.deviceRecordId || 0);
    if (!Number.isInteger(deviceRecordId) || deviceRecordId <= 0) {
      return res.status(400).json({ error: "Invalid saved device account ID." });
    }
    const [row] = await db.select().from(trustedDevices3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(trustedDevices3.id, deviceRecordId),
        (0, import_drizzle_orm11.eq)(trustedDevices3.deviceTokenHash, device.hash),
        (0, import_drizzle_orm11.gt)(trustedDevices3.expiresAt, /* @__PURE__ */ new Date())
      )
    ).limit(1);
    if (!row) {
      return res.status(404).json({ error: "Saved device session has expired or been removed." });
    }
    const resolved = await resolvePortalEntity(row.role, row.entityId, row.schoolId);
    if (!resolved) {
      await db.delete(trustedDevices3).where((0, import_drizzle_orm11.eq)(trustedDevices3.id, row.id));
      return res.status(403).json({ error: "This account is no longer active in EduLinCore." });
    }
    await db.update(trustedDevices3).set({
      staySignedIn: 1,
      displayName: resolved.displayName,
      schoolName: resolved.portalSession.schoolName,
      schoolCode: resolved.portalSession.schoolCode ?? null,
      lastUsedAt: /* @__PURE__ */ new Date(),
      expiresAt: new Date(Date.now() + DEVICE_TTL_MS)
    }).where((0, import_drizzle_orm11.eq)(trustedDevices3.id, row.id));
    setDeviceCookie(req, res, device.raw);
    const authToken = await issueSessionLinkAndToken(
      req,
      resolved.portalSession.role,
      resolved.portalSession.schoolId,
      resolved.portalSession.entityId,
      resolved.email,
      resolved.displayName
    );
    return res.json({
      success: true,
      authToken,
      requiresReset: resolved.requiresReset,
      portalSession: resolved.portalSession
    });
  } catch (err) {
    sendServerError(res, "Device 1-tap login failed:", err);
  }
});
authRouter.post("/remember-current-device", requireAuth, async (req, res) => {
  if (!verifyCookieCsrf(req, res)) return;
  try {
    const dbUser = req.dbUser;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.status(400).json({ error: "No active portal session to remember." });
    }
    const resolved = await resolvePortalEntity(
      dbUser.linkedRole,
      dbUser.linkedEntityId,
      dbUser.linkedSchoolId
    );
    if (!resolved) {
      return res.status(403).json({ error: "Account is inactive or removed." });
    }
    await upsertRememberedDevice(req, res, resolved.portalSession, resolved.identityLabel, true);
    res.json({ success: true, message: "This device is now remembered for passwordless return sign-in." });
  } catch (err) {
    sendServerError(res, "Remember current device failed:", err);
  }
});
authRouter.delete("/remembered-devices/:id", async (req, res) => {
  if (!verifyCookieCsrf(req, res)) return;
  try {
    const device = getDeviceTokenHashFromReq(req);
    const id = Number(req.params.id || 0);
    if (!device || !Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid device removal request." });
    }
    await db.delete(trustedDevices3).where((0, import_drizzle_orm11.and)((0, import_drizzle_orm11.eq)(trustedDevices3.id, id), (0, import_drizzle_orm11.eq)(trustedDevices3.deviceTokenHash, device.hash)));
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Forget device failed:", err);
  }
});
authRouter.post("/social-login", async (req, res) => {
  try {
    await ensureSeeded();
    const googleIdToken = String(req.body?.googleIdToken ?? "").trim();
    const preferredRole = String(req.body?.preferredRole ?? "").trim();
    const selectedAccount = req.body?.selectedAccount;
    if (!googleIdToken) {
      return res.status(401).json({ error: "Google verification token is required." });
    }
    let decoded;
    try {
      decoded = await verifyFirebaseTokenCached(googleIdToken);
    } catch {
      return res.status(401).json({ error: "Google sign-in token expired or invalid. Please try again." });
    }
    const googleUid = decoded.uid;
    const googleEmail = decoded.email?.trim().toLowerCase() ?? "";
    const emailVerified = Boolean(decoded.email_verified && googleEmail);
    const candidatesMap = /* @__PURE__ */ new Map();
    const existingLinks = await db.select().from(socialLinks3).where((0, import_drizzle_orm11.eq)(socialLinks3.firebaseUid, googleUid));
    for (const link of existingLinks) {
      const resolved = await resolvePortalEntity(link.role, link.entityId, link.schoolId);
      if (resolved) {
        candidatesMap.set(`${link.role}:${link.entityId}`, resolved);
      } else {
        await db.delete(socialLinks3).where((0, import_drizzle_orm11.eq)(socialLinks3.id, link.id));
      }
    }
    if (emailVerified) {
      const [
        matchedAdmins,
        matchedPeos,
        matchedDistrictAdmins,
        matchedDebs,
        matchedHeads,
        matchedIt,
        matchedTeachers,
        matchedParents
      ] = await Promise.all([
        db.select({ id: admins3.id }).from(admins3).where(ciLike(admins3.email, googleEmail)),
        db.select({ id: peoOfficers3.id }).from(peoOfficers3).where((0, import_drizzle_orm11.and)(ciLike(peoOfficers3.email, googleEmail), (0, import_drizzle_orm11.eq)(peoOfficers3.isActive, 1))),
        db.select({ id: districtAdmins3.id }).from(districtAdmins3).where((0, import_drizzle_orm11.and)(ciLike(districtAdmins3.email, googleEmail), (0, import_drizzle_orm11.eq)(districtAdmins3.isActive, 1))),
        db.select({ id: debsOfficers3.id }).from(debsOfficers3).where((0, import_drizzle_orm11.and)(ciLike(debsOfficers3.email, googleEmail), (0, import_drizzle_orm11.eq)(debsOfficers3.isActive, 1))),
        db.select({ id: headteachers3.id, schoolId: headteachers3.schoolId }).from(headteachers3).where(ciLike(headteachers3.email, googleEmail)),
        db.select({ id: schoolIt3.id, schoolId: schoolIt3.schoolId }).from(schoolIt3).where((0, import_drizzle_orm11.and)(ciLike(schoolIt3.email, googleEmail), (0, import_drizzle_orm11.eq)(schoolIt3.isActive, 1))),
        db.select({ id: teachers3.id, schoolId: teachers3.schoolId }).from(teachers3).where(ciLike(teachers3.email, googleEmail)),
        db.select({ id: parents3.id, schoolId: parents3.schoolId }).from(parents3).where(ciLike(parents3.email, googleEmail))
      ]);
      const rawPairs = [
        ...matchedAdmins.map((r) => ({ role: "admin", id: r.id, schoolId: null })),
        ...matchedPeos.map((r) => ({ role: "peo", id: r.id, schoolId: null })),
        ...matchedDistrictAdmins.map((r) => ({ role: "district_admin", id: r.id, schoolId: null })),
        ...matchedDebs.map((r) => ({ role: "debs", id: r.id, schoolId: null })),
        ...matchedHeads.map((r) => ({ role: "headteacher", id: r.id, schoolId: r.schoolId })),
        ...matchedIt.map((r) => ({ role: "school_it", id: r.id, schoolId: r.schoolId })),
        ...matchedTeachers.map((r) => ({ role: "teacher", id: r.id, schoolId: r.schoolId })),
        ...matchedParents.map((r) => ({ role: "parent", id: r.id, schoolId: r.schoolId }))
      ];
      for (const pair of rawPairs) {
        const key = `${pair.role}:${pair.id}`;
        if (candidatesMap.has(key)) continue;
        const resolved = await resolvePortalEntity(pair.role, pair.id, pair.schoolId);
        if (resolved) {
          candidatesMap.set(key, resolved);
        }
      }
    }
    const allMatches = Array.from(candidatesMap.values());
    if (allMatches.length === 0) {
      return res.status(404).json({
        error: 'No EduLinCore account is linked to this Google account yet. Sign in once with your portal credentials, then click "Link Google Account" in Account & Device Security.',
        code: "SOCIAL_ACCOUNT_NOT_LINKED",
        googleEmail: decoded.email ?? null
      });
    }
    let chosen;
    if (selectedAccount?.role && selectedAccount?.entityId) {
      chosen = candidatesMap.get(`${selectedAccount.role}:${selectedAccount.entityId}`);
      if (!chosen) {
        return res.status(403).json({ error: "Selected account is not authorized for this Google login." });
      }
    } else if (allMatches.length === 1) {
      chosen = allMatches[0];
    } else if (preferredRole) {
      const roleFiltered = preferredRole === "school" ? allMatches.filter(
        (m) => ["headteacher", "school_it", "teacher", "parent"].includes(m.portalSession.role)
      ) : allMatches.filter((m) => m.portalSession.role === preferredRole);
      if (roleFiltered.length === 1) {
        chosen = roleFiltered[0];
      }
    }
    if (!chosen) {
      return res.json({
        requiresSelection: true,
        googleEmail: decoded.email ?? null,
        matches: allMatches.map((m) => ({
          role: m.portalSession.role,
          schoolId: m.portalSession.schoolId,
          entityId: m.portalSession.entityId,
          displayName: m.displayName,
          identityLabel: m.identityLabel,
          schoolName: m.portalSession.schoolName,
          schoolCode: m.portalSession.schoolCode
        }))
      });
    }
    const [existingLink] = await db.select({ id: socialLinks3.id }).from(socialLinks3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(socialLinks3.firebaseUid, googleUid),
        (0, import_drizzle_orm11.eq)(socialLinks3.role, chosen.portalSession.role),
        (0, import_drizzle_orm11.eq)(socialLinks3.entityId, chosen.portalSession.entityId)
      )
    ).limit(1);
    if (!existingLink && googleEmail) {
      await db.insert(socialLinks3).values({
        firebaseUid: googleUid,
        provider: "google",
        email: googleEmail,
        displayName: chosen.portalSession.role === "parent" ? decoded.name || chosen.displayName : toUpperName(decoded.name || chosen.displayName),
        role: chosen.portalSession.role,
        schoolId: chosen.portalSession.schoolId,
        entityId: chosen.portalSession.entityId
      });
    }
    const authToken = await issueSessionLinkAndToken(
      req,
      chosen.portalSession.role,
      chosen.portalSession.schoolId,
      chosen.portalSession.entityId,
      chosen.email,
      chosen.displayName
    );
    if (req.body?.rememberDevice === true) {
      await upsertRememberedDevice(req, res, chosen.portalSession, chosen.identityLabel, true);
    } else if (req.body?.rememberDevice !== false) {
      await upsertRememberedDevice(req, res, chosen.portalSession, chosen.identityLabel, false);
    }
    return res.json({
      success: true,
      authToken,
      requiresReset: chosen.requiresReset,
      portalSession: chosen.portalSession
    });
  } catch (err) {
    sendServerError(res, "Social login failed:", err);
  }
});
authRouter.get("/social-links", requireAuth, async (req, res) => {
  try {
    const dbUser = req.dbUser;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.json({ links: [] });
    }
    const links = await db.select({
      id: socialLinks3.id,
      email: socialLinks3.email,
      displayName: socialLinks3.displayName,
      provider: socialLinks3.provider,
      createdAt: socialLinks3.createdAt
    }).from(socialLinks3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(socialLinks3.role, dbUser.linkedRole),
        (0, import_drizzle_orm11.eq)(socialLinks3.entityId, dbUser.linkedEntityId)
      )
    ).orderBy((0, import_drizzle_orm11.desc)(socialLinks3.createdAt));
    res.json({ links });
  } catch (err) {
    sendServerError(res, "Load social links failed:", err);
  }
});
authRouter.post("/social-link", requireAuth, async (req, res) => {
  try {
    const dbUser = req.dbUser;
    if (!dbUser.linkedRole || !dbUser.linkedEntityId) {
      return res.status(400).json({ error: "Sign into an EduLinCore portal before linking Google." });
    }
    const googleIdToken = String(req.body?.googleIdToken ?? "").trim();
    if (!googleIdToken) {
      return res.status(400).json({ error: "Google token is required to link your account." });
    }
    let decoded;
    try {
      decoded = await verifyFirebaseTokenCached(googleIdToken);
    } catch {
      return res.status(401).json({ error: "Invalid or expired Google token." });
    }
    const email = (decoded.email ?? "").trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: "Google account must provide a valid email address." });
    }
    const [already] = await db.select({ id: socialLinks3.id }).from(socialLinks3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(socialLinks3.firebaseUid, decoded.uid),
        (0, import_drizzle_orm11.eq)(socialLinks3.role, dbUser.linkedRole),
        (0, import_drizzle_orm11.eq)(socialLinks3.entityId, dbUser.linkedEntityId)
      )
    ).limit(1);
    if (!already) {
      await db.insert(socialLinks3).values({
        firebaseUid: decoded.uid,
        provider: "google",
        email,
        displayName: dbUser.linkedRole === "parent" ? decoded.name || dbUser.displayName || email : toUpperName(decoded.name || dbUser.displayName || email),
        role: dbUser.linkedRole,
        schoolId: dbUser.linkedSchoolId,
        entityId: dbUser.linkedEntityId
      });
    }
    const links = await db.select({
      id: socialLinks3.id,
      email: socialLinks3.email,
      displayName: socialLinks3.displayName,
      provider: socialLinks3.provider,
      createdAt: socialLinks3.createdAt
    }).from(socialLinks3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(socialLinks3.role, dbUser.linkedRole),
        (0, import_drizzle_orm11.eq)(socialLinks3.entityId, dbUser.linkedEntityId)
      )
    ).orderBy((0, import_drizzle_orm11.desc)(socialLinks3.createdAt));
    res.json({ success: true, links });
  } catch (err) {
    sendServerError(res, "Link Google account failed:", err);
  }
});
authRouter.delete("/social-links/:id", requireAuth, async (req, res) => {
  try {
    const dbUser = req.dbUser;
    const id = Number(req.params.id || 0);
    if (!dbUser.linkedRole || !dbUser.linkedEntityId || !Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: "Invalid social link removal request." });
    }
    await db.delete(socialLinks3).where(
      (0, import_drizzle_orm11.and)(
        (0, import_drizzle_orm11.eq)(socialLinks3.id, id),
        (0, import_drizzle_orm11.eq)(socialLinks3.role, dbUser.linkedRole),
        (0, import_drizzle_orm11.eq)(socialLinks3.entityId, dbUser.linkedEntityId)
      )
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Remove Google link failed:", err);
  }
});
authRouter.post("/admin-secret-reset", async (req, res) => {
  try {
    await ensureSeeded();
    const email = String(req.body?.email ?? "").trim();
    const secretCode = String(req.body?.secretCode ?? "").trim();
    const newPassword = String(req.body?.newPassword ?? "");
    if (!email || !/^\d{4,12}$/.test(secretCode) || newPassword.length < 6) {
      return res.status(400).json({
        error: "Admin email, numeric secret code (at least 4 digits), and a new password (min 6 characters) are required."
      });
    }
    const [adminRow] = await db.select().from(admins3).where(ciLike(admins3.email, email)).limit(1);
    if (!adminRow) {
      return res.status(401).json({ error: "Invalid Super Admin email or secret code." });
    }
    if (adminRow.secretLockedUntil && adminRow.secretLockedUntil > /* @__PURE__ */ new Date()) {
      const minsLeft = Math.max(
        1,
        Math.ceil((adminRow.secretLockedUntil.getTime() - Date.now()) / 6e4)
      );
      return res.status(429).json({
        error: `Too many incorrect secret code attempts. Please wait ${minsLeft} minute(s) before trying again.`
      });
    }
    if (!adminRow.secretCodeHash) {
      return res.status(400).json({
        error: "A 4-digit secret code has not been configured for this Super Admin account yet. Complete First-Time Setup after signing in."
      });
    }
    const matches = await import_bcryptjs4.default.compare(secretCode, adminRow.secretCodeHash);
    if (!matches) {
      const nextAttempts = (adminRow.secretVerifyAttempts ?? 0) + 1;
      if (nextAttempts >= 5) {
        await db.update(admins3).set({
          secretVerifyAttempts: 0,
          secretLockedUntil: new Date(Date.now() + 15 * 60 * 1e3)
        }).where((0, import_drizzle_orm11.eq)(admins3.id, adminRow.id));
        return res.status(429).json({
          error: "Too many failed secret code attempts. Secret recovery locked for 15 minutes."
        });
      }
      await db.update(admins3).set({ secretVerifyAttempts: nextAttempts }).where((0, import_drizzle_orm11.eq)(admins3.id, adminRow.id));
      return res.status(401).json({
        error: `Incorrect secret proof code. ${5 - nextAttempts} attempt(s) remaining before temporary lockout.`
      });
    }
    const newHash = await import_bcryptjs4.default.hash(newPassword, 10);
    await db.update(admins3).set({
      passwordHash: newHash,
      requiresReset: 0,
      secretVerifyAttempts: 0,
      secretLockedUntil: null
    }).where((0, import_drizzle_orm11.eq)(admins3.id, adminRow.id));
    await db.insert(adminAuditLogs3).values({
      adminId: adminRow.id,
      adminName: adminRow.fullName,
      actorRole: "admin",
      action: "Super Admin Secret Code Password Recovery",
      targetType: "admin",
      targetId: adminRow.id,
      targetName: adminRow.fullName,
      details: `Recovered password for ${adminRow.email} via 4-digit secret proof code`
    });
    res.json({
      success: true,
      message: "Super Admin password updated successfully using your secret proof code."
    });
  } catch (err) {
    sendServerError(res, "Admin secret code recovery failed:", err);
  }
});

// src/routes/debsRoutes.ts
var import_drizzle_orm12 = require("drizzle-orm");
var import_express3 = require("express");
var debsRouter = (0, import_express3.Router)();
async function resolveDebsScope(req) {
  const officerId = req.dbUser?.linkedEntityId;
  if (!officerId) return null;
  const [officer] = await db.select().from(debsOfficers3).where((0, import_drizzle_orm12.and)((0, import_drizzle_orm12.eq)(debsOfficers3.id, officerId), (0, import_drizzle_orm12.eq)(debsOfficers3.isActive, 1))).limit(1);
  if (!officer) return null;
  const effectiveDistrict = officer.district.trim();
  if (!effectiveDistrict || effectiveDistrict.toLowerCase() === "all districts") {
    return null;
  }
  const allNonDeleted = await db.select().from(schools3).where((0, import_drizzle_orm12.and)((0, import_drizzle_orm12.eq)(schools3.isDeleted, 0), (0, import_drizzle_orm12.eq)(schools3.isDemo, officer.isDemo))).orderBy((0, import_drizzle_orm12.asc)(schools3.schoolName));
  const scopedSchools = allNonDeleted.filter(
    (s) => (s.district || "").trim().toLowerCase() === effectiveDistrict.toLowerCase()
  );
  return {
    officer,
    effectiveDistrict,
    schools: scopedSchools
  };
}
async function getDistrictFilterOptions(scopedSchools) {
  const schoolIds = scopedSchools.map((s) => s.id);
  const allDistricts = Array.from(
    new Set(scopedSchools.map((s) => s.district).filter((d) => Boolean(d && d.trim())))
  ).sort();
  if (schoolIds.length === 0) {
    return {
      years: ["2026"],
      grades: [],
      districts: allDistricts,
      periods: [{ academicYear: "2026", term: "Term 1" }]
    };
  }
  const [scopedEnr, scopedMarks] = await Promise.all([
    db.select({
      academicYear: studentEnrollments3.academicYear,
      gradeLevel: studentEnrollments3.gradeLevel
    }).from(studentEnrollments3).where((0, import_drizzle_orm12.inArray)(studentEnrollments3.schoolId, schoolIds)),
    db.select({
      academicYear: marks3.academicYear,
      term: marks3.term
    }).from(marks3).where((0, import_drizzle_orm12.inArray)(marks3.schoolId, schoolIds))
  ]);
  const years = Array.from(
    /* @__PURE__ */ new Set([...scopedEnr.map((e) => e.academicYear), ...scopedMarks.map((m) => m.academicYear)])
  ).sort((a, b) => b.localeCompare(a));
  const grades = Array.from(new Set(scopedEnr.map((e) => e.gradeLevel))).sort(
    compareZambianGrades
  );
  const periodKeys = Array.from(
    new Set(scopedMarks.map((m) => `${m.academicYear}|${m.term}`))
  ).sort();
  return {
    years: years.length ? years : ["2026"],
    grades,
    districts: allDistricts,
    periods: periodKeys.length ? periodKeys.map((k) => {
      const [academicYear, term] = k.split("|");
      return { academicYear, term };
    }) : [{ academicYear: "2026", term: "Term 1" }]
  };
}
async function computeDistrictMetrics(scopedSchools, academicYear, term, assessmentType, gradeLevelFilter) {
  const results = await Promise.all(
    scopedSchools.map(
      (s) => computeSchoolPeriodMetrics({
        schoolId: s.id,
        academicYear,
        term,
        assessmentType,
        gradeLevelFilter
      })
    )
  );
  return results.filter((r) => r !== null);
}
var round1 = roundToOneDecimal;
var round2 = (value) => Math.round(value * 100) / 100;
function computeGenderAbsenteeismTotals(schoolMetrics) {
  const boysEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
  const girlsEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
  const boysSat = schoolMetrics.reduce((s, m) => s + m.maleSat, 0);
  const girlsSat = schoolMetrics.reduce((s, m) => s + m.femaleSat, 0);
  const boysAbsent = schoolMetrics.reduce((s, m) => s + m.absentM, 0);
  const girlsAbsent = schoolMetrics.reduce((s, m) => s + m.absentF, 0);
  const boysAbsentRate = boysSat + boysAbsent > 0 ? round1(boysAbsent / (boysSat + boysAbsent) * 100) : 0;
  const girlsAbsentRate = girlsSat + girlsAbsent > 0 ? round1(girlsAbsent / (girlsSat + girlsAbsent) * 100) : 0;
  return {
    boysEnrolled,
    girlsEnrolled,
    boysSat,
    girlsSat,
    boysAbsent,
    girlsAbsent,
    boysAbsentRate,
    girlsAbsentRate,
    absentGap: round1(girlsAbsentRate - boysAbsentRate)
  };
}
function createEmptyGenderAcc() {
  return {
    boysEnrolled: 0,
    girlsEnrolled: 0,
    boysSat: 0,
    girlsSat: 0,
    boysPassed: 0,
    girlsPassed: 0,
    boysQuality: 0,
    girlsQuality: 0,
    boysScoreWeighted: 0,
    girlsScoreWeighted: 0,
    boysAbsent: 0,
    girlsAbsent: 0
  };
}
function finalizeGenderAcc(acc) {
  const boysPassRate = acc.boysSat > 0 ? round1(acc.boysPassed / acc.boysSat * 100) : 0;
  const girlsPassRate = acc.girlsSat > 0 ? round1(acc.girlsPassed / acc.girlsSat * 100) : 0;
  const boysQualityRate = acc.boysSat > 0 ? round1(acc.boysQuality / acc.boysSat * 100) : 0;
  const girlsQualityRate = acc.girlsSat > 0 ? round1(acc.girlsQuality / acc.girlsSat * 100) : 0;
  const boysMeanScore = acc.boysSat > 0 ? round1(acc.boysScoreWeighted / acc.boysSat) : 0;
  const girlsMeanScore = acc.girlsSat > 0 ? round1(acc.girlsScoreWeighted / acc.girlsSat) : 0;
  const boysAbsentRate = acc.boysSat + acc.boysAbsent > 0 ? round1(acc.boysAbsent / (acc.boysSat + acc.boysAbsent) * 100) : 0;
  const girlsAbsentRate = acc.girlsSat + acc.girlsAbsent > 0 ? round1(acc.girlsAbsent / (acc.girlsSat + acc.girlsAbsent) * 100) : 0;
  return {
    boysEnrolled: acc.boysEnrolled,
    girlsEnrolled: acc.girlsEnrolled,
    boysSat: acc.boysSat,
    girlsSat: acc.girlsSat,
    boysPassRate,
    girlsPassRate,
    passGap: round1(girlsPassRate - boysPassRate),
    boysQualityRate,
    girlsQualityRate,
    qualityGap: round1(girlsQualityRate - boysQualityRate),
    boysMeanScore,
    girlsMeanScore,
    boysAbsentCount: acc.boysAbsent,
    girlsAbsentCount: acc.girlsAbsent,
    boysAbsentRate,
    girlsAbsentRate,
    absentGap: round1(girlsAbsentRate - boysAbsentRate)
  };
}
async function computeGenderYearDisparities(targetSchools, periods, assessmentType, precomputed) {
  if (targetSchools.length === 0 || periods.length === 0) return [];
  const periodResults = await Promise.all(
    periods.map(async (p) => {
      const cached = precomputed?.find(
        (c) => c.academicYear === p.academicYear && c.term === p.term
      );
      return {
        academicYear: p.academicYear,
        term: p.term,
        metrics: cached?.metrics ?? await computeDistrictMetrics(targetSchools, p.academicYear, p.term, assessmentType)
      };
    })
  );
  const yearsSorted = Array.from(new Set(periodResults.map((r) => r.academicYear))).sort(
    (a, b) => a.localeCompare(b)
  );
  const output = [];
  for (const yr of yearsSorted) {
    const yrPeriods = periodResults.filter((r) => r.academicYear === yr);
    const overallAcc = createEmptyGenderAcc();
    const primaryAcc = createEmptyGenderAcc();
    const secondaryAcc = createEmptyGenderAcc();
    const seenOverallSchools = /* @__PURE__ */ new Set();
    const seenSectionGradeKeys = /* @__PURE__ */ new Set();
    for (const p of yrPeriods) {
      for (const m of p.metrics) {
        if (!seenOverallSchools.has(m.school.id)) {
          seenOverallSchools.add(m.school.id);
          overallAcc.boysEnrolled += m.enrolledM;
          overallAcc.girlsEnrolled += m.enrolledF;
        }
        overallAcc.boysSat += m.maleSat;
        overallAcc.girlsSat += m.femaleSat;
        overallAcc.boysPassed += m.malePassed;
        overallAcc.girlsPassed += m.femalePassed;
        overallAcc.boysQuality += m.maleQuality;
        overallAcc.girlsQuality += m.femaleQuality;
        overallAcc.boysScoreWeighted += m.maleScoreSum;
        overallAcc.girlsScoreWeighted += m.femaleScoreSum;
        overallAcc.boysAbsent += m.absentM;
        overallAcc.girlsAbsent += m.absentF;
        for (const g of m.gradeSummaries) {
          const targetSection = g.isPrimary ? primaryAcc : secondaryAcc;
          const gradeKey = `${yr}|${m.school.id}|${g.gradeLevel}`;
          if (!seenSectionGradeKeys.has(gradeKey)) {
            seenSectionGradeKeys.add(gradeKey);
            targetSection.boysEnrolled += g.enrolledM;
            targetSection.girlsEnrolled += g.enrolledF;
          }
        }
        for (const s of m.subjectSummaries) {
          const targetSection = s.isPrimary ? primaryAcc : secondaryAcc;
          targetSection.boysSat += s.mSat;
          targetSection.girlsSat += s.fSat;
          targetSection.boysPassed += s.malePassedCount;
          targetSection.girlsPassed += s.femalePassedCount;
          targetSection.boysQuality += s.maleQualityCount;
          targetSection.girlsQuality += s.femaleQualityCount;
          targetSection.boysScoreWeighted += s.meanScore * s.mSat;
          targetSection.girlsScoreWeighted += s.meanScore * s.fSat;
          targetSection.boysAbsent += s.mAbs;
          targetSection.girlsAbsent += s.fAbs;
        }
      }
    }
    if (overallAcc.boysSat + overallAcc.girlsSat + overallAcc.boysAbsent + overallAcc.girlsAbsent > 0) {
      output.push({
        academicYear: yr,
        overall: finalizeGenderAcc(overallAcc),
        primary: finalizeGenderAcc(primaryAcc),
        secondary: finalizeGenderAcc(secondaryAcc)
      });
    }
  }
  return output;
}
var SECONDARY_KEYS = [
  "1 Dist",
  "2 Dist",
  "3 Merit",
  "4 Merit",
  "5 Cred",
  "6 Cred",
  "7 Sat",
  "8 Sat",
  "9 Unsat"
];
var SECONDARY_QUALITY_KEYS = ["1 Dist", "2 Dist", "3 Merit", "4 Merit", "5 Cred", "6 Cred"];
var SECONDARY_PASS_KEYS = [...SECONDARY_QUALITY_KEYS, "7 Sat", "8 Sat"];
var PRIMARY_KEYS = ["Div1", "Div2", "Div3", "Div4", "Fail"];
var PRIMARY_QUALITY_KEYS = ["Div1", "Div2", "Div3"];
var PRIMARY_PASS_KEYS = ["Div1", "Div2", "Div3", "Div4"];
function buildDebsSubjectBreakdown(schoolMetrics) {
  const map = /* @__PURE__ */ new Map();
  for (const m of schoolMetrics) {
    for (const s of m.subjectSummaries) {
      const schemeType = s.isPrimary ? "primary" : "secondary";
      const key = `${schemeType}|${s.normalizedName}`;
      const keys = schemeType === "primary" ? PRIMARY_KEYS : SECONDARY_KEYS;
      let acc = map.get(key);
      if (!acc) {
        const emptyF = {};
        const emptyM = {};
        for (const k of keys) {
          emptyF[k] = 0;
          emptyM[k] = 0;
        }
        acc = {
          subjectName: s.subjectName,
          shortName: s.shortName,
          schemeType,
          fSat: 0,
          mSat: 0,
          fCounts: emptyF,
          mCounts: emptyM,
          fPass: 0,
          mPass: 0,
          fQuality: 0,
          mQuality: 0
        };
        map.set(key, acc);
      }
      acc.fSat += s.fSat;
      acc.mSat += s.mSat;
      acc.fPass += s.femalePassedCount;
      acc.mPass += s.malePassedCount;
      acc.fQuality += s.femaleQualityCount;
      acc.mQuality += s.maleQualityCount;
      for (const k of keys) {
        acc.fCounts[k] += s.fGradeCounts[k] ?? 0;
        acc.mCounts[k] += s.mGradeCounts[k] ?? 0;
      }
    }
  }
  const pct = (count6, total) => total > 0 ? round2(count6 / total * 100) : 0;
  const items = Array.from(map.values()).filter((a) => a.fSat + a.mSat > 0);
  const subjectGradeDistributions = items.map((acc) => {
    const keys = acc.schemeType === "primary" ? PRIMARY_KEYS : SECONDARY_KEYS;
    const qualKeys = acc.schemeType === "primary" ? PRIMARY_QUALITY_KEYS : SECONDARY_QUALITY_KEYS;
    const passKeys = acc.schemeType === "primary" ? PRIMARY_PASS_KEYS : SECONDARY_PASS_KEYS;
    const totalSat = acc.fSat + acc.mSat;
    const buildRow = (gender, sat, counts) => {
      const gradePercentages = {};
      for (const k of keys) {
        gradePercentages[k] = pct(counts[k] ?? 0, sat);
      }
      const qualSum = qualKeys.reduce((sum, k) => sum + (counts[k] ?? 0), 0);
      const passSum = passKeys.reduce((sum, k) => sum + (counts[k] ?? 0), 0);
      return {
        gender,
        sat,
        gradePercentages,
        qualityPassRate: pct(qualSum, sat),
        passRate: pct(passSum, sat)
      };
    };
    const totalCounts = {};
    for (const k of keys) {
      totalCounts[k] = (acc.fCounts[k] ?? 0) + (acc.mCounts[k] ?? 0);
    }
    return {
      subjectName: acc.subjectName,
      shortName: acc.shortName,
      schemeType: acc.schemeType,
      rows: [
        buildRow("Females", acc.fSat, acc.fCounts),
        buildRow("Males", acc.mSat, acc.mCounts),
        buildRow("Total", totalSat, totalCounts)
      ]
    };
  }).sort((a, b) => a.subjectName.localeCompare(b.subjectName));
  const genderChartSubjects = items.map((acc) => {
    const totalSat = acc.fSat + acc.mSat;
    return {
      subjectName: acc.subjectName,
      shortName: acc.shortName,
      schemeType: acc.schemeType,
      girlsSat: acc.fSat,
      boysSat: acc.mSat,
      girlsPassRate: pct(acc.fPass, acc.fSat),
      boysPassRate: pct(acc.mPass, acc.mSat),
      girlsQualityRate: pct(acc.fQuality, acc.fSat),
      boysQualityRate: pct(acc.mQuality, acc.mSat),
      overallPassRate: pct(acc.fPass + acc.mPass, totalSat)
    };
  }).sort((a, b) => a.subjectName.localeCompare(b.subjectName));
  return { subjectGradeDistributions, genderChartSubjects };
}
debsRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const assessmentType = String(req.query.assessmentType ?? "Consolidated");
    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      assessmentType
    );
    const totalLinked = scope.schools.length;
    const activeLinked = scope.schools.filter((s) => s.isSuspended === 0).length;
    const suspendedLinked = scope.schools.filter((s) => s.isSuspended === 1).length;
    const totalEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledTotal, 0);
    const totalEnrolledM = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const totalEnrolledF = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const totalTeachers = schoolMetrics.reduce((s, m) => s + m.teachersCount, 0);
    const totalSat = schoolMetrics.reduce((s, m) => s + m.satEntries, 0);
    const totalAbs = schoolMetrics.reduce((s, m) => s + m.absentEntries, 0);
    const weightedPass = schoolMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries, 0);
    const weightedQuality = schoolMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries, 0);
    const weightedMean = schoolMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0);
    const administeredSchools = schoolMetrics.filter(
      (m) => m.overallAssessmentStatus === "Administered"
    ).length;
    const partialSchools = schoolMetrics.filter(
      (m) => m.overallAssessmentStatus === "Partial"
    ).length;
    const notAdministeredSchools = schoolMetrics.filter(
      (m) => m.overallAssessmentStatus === "Not Administered"
    ).length;
    const poorSubjectsTotal = schoolMetrics.reduce((s, m) => s + m.poorSubjectsCount, 0);
    const openFollowups = await db.select().from(debsFollowups3).where(
      (0, import_drizzle_orm12.and)(
        ciLike(debsFollowups3.district, scope.effectiveDistrict),
        (0, import_drizzle_orm12.eq)(debsFollowups3.status, "open")
      )
    ).orderBy((0, import_drizzle_orm12.desc)(debsFollowups3.createdAt));
    const schoolRanking = [...schoolMetrics].sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore).map((m, idx) => ({
      rank: idx + 1,
      schoolId: m.school.id,
      schoolName: m.school.schoolName,
      schoolCode: m.school.schoolCode,
      schoolLevel: m.school.schoolLevel,
      district: m.school.district,
      isSuspended: m.school.isSuspended,
      enrolledTotal: m.enrolledTotal,
      satEntries: m.satEntries,
      absentEntries: m.absentEntries,
      absentRate: m.absentRate,
      qualityPassRate: m.qualityPassRate,
      overallPassRate: m.overallPassRate,
      meanScore: m.meanScore,
      overallAssessmentStatus: m.overallAssessmentStatus,
      poorSubjectsCount: m.poorSubjectsCount
    }));
    const [subjectBreakdown, genderYearDisparities] = await Promise.all([
      Promise.resolve(buildDebsSubjectBreakdown(schoolMetrics)),
      computeGenderYearDisparities(scope.schools, filters.periods, assessmentType, [
        { academicYear, term, metrics: schoolMetrics }
      ])
    ]);
    const genderAbsenteeismTotals = computeGenderAbsenteeismTotals(schoolMetrics);
    res.json({
      officer: {
        fullName: toUpperName(scope.officer.fullName),
        officeTitle: scope.officer.officeTitle,
        assignedDistrict: scope.officer.district,
        effectiveDistrict: scope.effectiveDistrict
      },
      filters,
      selected: { academicYear, term, assessmentType },
      summary: {
        totalLinked,
        activeLinked,
        suspendedLinked,
        primarySchools: scope.schools.filter((s) => s.schoolLevel.toLowerCase() === "primary").length,
        secondarySchools: scope.schools.filter((s) => s.schoolLevel.toLowerCase() === "secondary").length,
        combinedSchools: scope.schools.filter((s) => isCombinedSchoolLevel(s.schoolLevel)).length,
        totalEnrolled,
        totalEnrolledM,
        totalEnrolledF,
        totalTeachers,
        totalSat,
        totalAbs,
        districtAbsentRate: totalSat + totalAbs > 0 ? round1(totalAbs / (totalSat + totalAbs) * 100) : 0,
        districtOverallPassRate: totalSat > 0 ? round1(weightedPass / totalSat) : 0,
        districtQualityPassRate: totalSat > 0 ? round1(weightedQuality / totalSat) : 0,
        districtMeanScore: totalSat > 0 ? round1(weightedMean / totalSat) : 0,
        administeredSchools,
        partialSchools,
        notAdministeredSchools,
        poorSubjectsTotal,
        openFollowupsCount: openFollowups.length
      },
      genderAbsenteeismTotals,
      genderYearDisparities,
      schoolRanking,
      ...subjectBreakdown
    });
  } catch (err) {
    sendServerError(res, "DEBS dashboard failed:", err);
  }
});
debsRouter.get("/analysis", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const assessmentType = String(req.query.assessmentType ?? "Consolidated");
    const schoolLevelFilter = String(req.query.schoolLevel ?? "").trim().toLowerCase();
    const targetSchools = schoolLevelFilter ? scope.schools.filter(
      (s) => schoolLevelFilter === "combined" ? isCombinedSchoolLevel(s.schoolLevel) : s.schoolLevel.toLowerCase() === schoolLevelFilter
    ) : scope.schools;
    const schoolMetrics = await computeDistrictMetrics(
      targetSchools,
      academicYear,
      term,
      assessmentType
    );
    const totalSat = schoolMetrics.reduce((s, m) => s + m.satEntries, 0);
    const totalAbs = schoolMetrics.reduce((s, m) => s + m.absentEntries, 0);
    const totalAbsM = schoolMetrics.reduce((s, m) => s + m.absentM, 0);
    const totalAbsF = schoolMetrics.reduce((s, m) => s + m.absentF, 0);
    const totalEnrolledM = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const totalEnrolledF = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const totalMaleSat = schoolMetrics.reduce((s, m) => s + m.maleSat, 0);
    const totalMalePassed = schoolMetrics.reduce((s, m) => s + m.malePassed, 0);
    const totalFemaleSat = schoolMetrics.reduce((s, m) => s + m.femaleSat, 0);
    const totalFemalePassed = schoolMetrics.reduce((s, m) => s + m.femalePassed, 0);
    const weightedPass = schoolMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries, 0);
    const weightedQual = schoolMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries, 0);
    const weightedMean = schoolMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0);
    const schoolsSummary = [...schoolMetrics].sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore).map((m, idx) => {
      const weakSubjects = m.subjectSummaries.filter((s) => s.pass2Rate < 50).sort((a, b) => a.pass2Rate - b.pass2Rate).slice(0, 3).map((s) => `${s.shortName || s.subjectName} (${s.pass2Rate}%)`);
      return {
        rank: idx + 1,
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        isSuspended: m.school.isSuspended,
        enrolledM: m.enrolledM,
        enrolledF: m.enrolledF,
        enrolledTotal: m.enrolledTotal,
        satEntries: m.satEntries,
        absentM: m.absentM,
        absentF: m.absentF,
        absentEntries: m.absentEntries,
        absentRate: m.absentRate,
        malePassRate: m.malePassRate,
        femalePassRate: m.femalePassRate,
        qualityPassRate: m.qualityPassRate,
        overallPassRate: m.overallPassRate,
        meanScore: m.meanScore,
        subjectsAssessed: m.subjectSummaries.length,
        overallAssessmentStatus: m.overallAssessmentStatus,
        poorSubjectsCount: m.poorSubjectsCount,
        weakSubjectsPreview: weakSubjects
      };
    });
    const periodMetricsList = await Promise.all(
      filters.periods.map(async (p) => ({
        period: p,
        metrics: p.academicYear === academicYear && p.term === term ? schoolMetrics : await computeDistrictMetrics(
          targetSchools,
          p.academicYear,
          p.term,
          assessmentType
        )
      }))
    );
    const districtTimeline = periodMetricsList.map(({ period, metrics: pMetrics }) => {
      const pSat = pMetrics.reduce((s, m) => s + m.satEntries, 0);
      const pAbs = pMetrics.reduce((s, m) => s + m.absentEntries, 0);
      if (pSat + pAbs === 0) return null;
      return {
        label: `${period.academicYear} ${period.term}`,
        academicYear: period.academicYear,
        term: period.term,
        satEntries: pSat,
        absentRate: round1(pAbs / (pSat + pAbs) * 100),
        overallPassRate: pSat > 0 ? round1(pMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries, 0) / pSat) : 0,
        qualityPassRate: pSat > 0 ? round1(pMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries, 0) / pSat) : 0,
        meanScore: pSat > 0 ? round1(pMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0) / pSat) : 0
      };
    }).filter((item) => item !== null);
    const subjectBreakdown = buildDebsSubjectBreakdown(schoolMetrics);
    const genderAbsenteeismTotals = computeGenderAbsenteeismTotals(schoolMetrics);
    const genderYearDisparities = await computeGenderYearDisparities(
      targetSchools,
      filters.periods,
      assessmentType,
      periodMetricsList.map((p) => ({
        academicYear: p.period.academicYear,
        term: p.period.term,
        metrics: p.metrics
      }))
    );
    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term, assessmentType, schoolLevel: schoolLevelFilter },
      districtTotals: {
        schoolsCount: targetSchools.length,
        enrolledM: totalEnrolledM,
        enrolledF: totalEnrolledF,
        enrolledTotal: totalEnrolledM + totalEnrolledF,
        satEntries: totalSat,
        absentM: totalAbsM,
        absentF: totalAbsF,
        absentEntries: totalAbs,
        absentRate: totalSat + totalAbs > 0 ? round1(totalAbs / (totalSat + totalAbs) * 100) : 0,
        overallPassRate: totalSat > 0 ? round1(weightedPass / totalSat) : 0,
        qualityPassRate: totalSat > 0 ? round1(weightedQual / totalSat) : 0,
        meanScore: totalSat > 0 ? round1(weightedMean / totalSat) : 0,
        malePassRate: totalMaleSat > 0 ? round1(totalMalePassed / totalMaleSat * 100) : 0,
        femalePassRate: totalFemaleSat > 0 ? round1(totalFemalePassed / totalFemaleSat * 100) : 0
      },
      genderAbsenteeismTotals,
      genderYearDisparities,
      schoolsSummary,
      districtTimeline,
      ...subjectBreakdown
    });
  } catch (err) {
    sendServerError(res, "DEBS overall analysis failed:", err);
  }
});
debsRouter.get("/compare-grades", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const assessmentType = String(req.query.assessmentType ?? "Consolidated");
    const gradeLevel = String(req.query.gradeLevel ?? filters.grades[0] ?? "");
    const schoolMetrics = gradeLevel ? await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      assessmentType,
      gradeLevel
    ) : [];
    const gradeComparisons = schoolMetrics.map((m) => {
      const g = m.gradeSummaries.find((x) => x.gradeLevel === gradeLevel);
      if (!g && m.enrolledTotal === 0) return null;
      return {
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        gradeLevel,
        enrolledM: g?.enrolledM ?? m.enrolledM,
        enrolledF: g?.enrolledF ?? m.enrolledF,
        enrolledTotal: g?.enrolledTotal ?? m.enrolledTotal,
        satEntries: g?.satEntries ?? 0,
        absentEntries: g?.absentEntries ?? 0,
        absentRate: g?.absentRate ?? 0,
        malePassRate: g?.malePassRate ?? 0,
        femalePassRate: g?.femalePassRate ?? 0,
        qualityPassRate: g?.qualityPassRate ?? 0,
        overallPassRate: g?.overallPassRate ?? 0,
        meanScore: g?.meanScore ?? 0,
        subjectsAssessedCount: g?.subjectsAssessedCount ?? 0,
        subjectsList: m.subjectSummaries.map((s) => s.shortName || s.subjectName),
        topSubject: g?.topSubject ?? null,
        weakestSubject: g?.weakestSubject ?? null
      };
    }).filter((x) => x !== null).sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore);
    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term, assessmentType, gradeLevel },
      comparisons: gradeComparisons
    });
  } catch (err) {
    sendServerError(res, "DEBS grade-level comparison failed:", err);
  }
});
debsRouter.get("/subjects", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const assessmentType = String(req.query.assessmentType ?? "Consolidated");
    const gradeLevelFilter = String(req.query.gradeLevel ?? "").trim() || void 0;
    const subjectFilter = String(req.query.subjectName ?? "").trim().toLowerCase();
    const threshold = Math.max(10, Math.min(90, Number(req.query.threshold ?? 50)));
    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      assessmentType,
      gradeLevelFilter
    );
    const allSubjectRows = [];
    for (const m of schoolMetrics) {
      for (const s of m.subjectSummaries) {
        allSubjectRows.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          schoolCode: m.school.schoolCode,
          district: m.school.district,
          gradeLevel: s.gradeLevel,
          subjectName: s.subjectName,
          shortName: s.shortName,
          normalizedName: s.normalizedName,
          sat: s.mSat + s.fSat,
          absent: s.mAbs + s.fAbs,
          absentRate: s.absentRate,
          pass1Rate: s.pass1Rate,
          pass2Rate: s.pass2Rate,
          failCount: s.failCount,
          meanScore: s.meanScore
        });
      }
    }
    const availableSubjects = Array.from(new Set(allSubjectRows.map((r) => r.subjectName))).sort();
    const benchmarkMap = /* @__PURE__ */ new Map();
    for (const row of allSubjectRows) {
      if (subjectFilter && !row.subjectName.toLowerCase().includes(subjectFilter)) continue;
      const key = row.normalizedName;
      if (!benchmarkMap.has(key)) {
        benchmarkMap.set(key, {
          subjectName: row.subjectName,
          schoolsCount: 0,
          totalSat: 0,
          totalAbs: 0,
          weightedPass2: 0,
          weightedMean: 0,
          schoolEntries: []
        });
      }
      const b = benchmarkMap.get(key);
      b.schoolEntries.push(row);
      b.totalSat += row.sat;
      b.totalAbs += row.absent;
      b.weightedPass2 += row.pass2Rate * row.sat;
      b.weightedMean += row.meanScore * row.sat;
    }
    const subjectBenchmarks = Array.from(benchmarkMap.values()).map((b) => ({
      subjectName: b.subjectName,
      schoolsOfferingCount: new Set(b.schoolEntries.map((e) => e.schoolId)).size,
      totalSat: b.totalSat,
      totalAbs: b.totalAbs,
      districtPassRate: b.totalSat > 0 ? round1(b.weightedPass2 / b.totalSat) : 0,
      districtMeanScore: b.totalSat > 0 ? round1(b.weightedMean / b.totalSat) : 0,
      schools: b.schoolEntries.sort((x, y) => y.pass2Rate - x.pass2Rate)
    })).sort((a, b) => a.districtPassRate - b.districtPassRate);
    const poorlyPerforming = allSubjectRows.filter((r) => r.sat > 0 && (r.pass2Rate < threshold || r.meanScore < threshold)).map((r) => ({
      ...r,
      severity: r.pass2Rate < 35 || r.meanScore < 35 ? "critical" : "warning"
    })).sort((a, b) => a.pass2Rate - b.pass2Rate || a.meanScore - b.meanScore);
    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: {
        academicYear,
        term,
        assessmentType,
        gradeLevel: gradeLevelFilter || "",
        subjectName: subjectFilter,
        threshold
      },
      availableSubjects,
      subjectBenchmarks,
      poorlyPerforming
    });
  } catch (err) {
    sendServerError(res, "DEBS subjects diagnostics failed:", err);
  }
});
debsRouter.get("/absenteeism-assessments", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const absentThreshold = Math.max(1, Math.min(50, Number(req.query.absentThreshold ?? 10)));
    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      "Consolidated"
    );
    const genderAbsenteeismTotals = computeGenderAbsenteeismTotals(schoolMetrics);
    const schoolsAudit = schoolMetrics.map((m) => {
      const test1 = m.assessmentCoverage.find((c) => c.assessmentType === "Test 1");
      const test2 = m.assessmentCoverage.find((c) => c.assessmentType === "Test 2");
      const eot = m.assessmentCoverage.find((c) => c.assessmentType === "End of Term Test");
      const boysAbsentRate = m.maleSat + m.absentM > 0 ? round1(m.absentM / (m.maleSat + m.absentM) * 100) : 0;
      const girlsAbsentRate = m.femaleSat + m.absentF > 0 ? round1(m.absentF / (m.femaleSat + m.absentF) * 100) : 0;
      const highAbsentSubjects = m.subjectSummaries.filter((s) => s.absentRate >= absentThreshold || s.mAbs + s.fAbs > 0).sort((a, b) => b.absentRate - a.absentRate).slice(0, 4).map((s) => ({
        gradeLevel: s.gradeLevel,
        subjectName: s.subjectName,
        absentCount: s.mAbs + s.fAbs,
        absentRate: s.absentRate
      }));
      return {
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        isSuspended: m.school.isSuspended,
        enrolledTotal: m.enrolledTotal,
        satEntries: m.satEntries,
        absentM: m.absentM,
        absentF: m.absentF,
        boysAbsentRate,
        girlsAbsentRate,
        absentEntries: m.absentEntries,
        absentRate: m.absentRate,
        highAbsenteeismFlag: m.absentRate >= absentThreshold,
        overallAssessmentStatus: m.overallAssessmentStatus,
        test1,
        test2,
        endOfTerm: eot,
        highAbsentSubjects
      };
    });
    const recommendations = [];
    for (const m of schoolMetrics) {
      if (m.enrolledTotal === 0) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: "assessment_missing",
          priority: "high",
          subjectOrGrade: `${academicYear} Enrollments`,
          reason: `No learner enrollments recorded for ${academicYear}. Verify school onboarding and data upload.`
        });
        continue;
      }
      const missingTests = m.assessmentCoverage.filter((c) => c.status === "Not Administered").map((c) => c.assessmentType);
      const partialTests = m.assessmentCoverage.filter((c) => c.status === "Partial").map((c) => `${c.assessmentType} (${c.completionRate}%)`);
      if (missingTests.length > 0) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: "assessment_missing",
          priority: missingTests.length === ASSESSMENT_TYPES.length ? "critical" : "high",
          subjectOrGrade: missingTests.join(", "),
          reason: `${m.school.schoolName} has not administered ${missingTests.join(", ")} for ${term} ${academicYear}.`
        });
      } else if (partialTests.length > 0) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: "assessment_missing",
          priority: "high",
          subjectOrGrade: partialTests.join(", "),
          reason: `Incomplete assessment submission detected: ${partialTests.join(", ")}.`
        });
      }
      if (m.absentRate >= absentThreshold) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: "high_absenteeism",
          priority: m.absentRate >= 20 ? "critical" : "high",
          subjectOrGrade: `${m.absentRate}% Absenteeism`,
          reason: `Absenteeism rate (${m.absentRate}%, ${m.absentEntries} absent entries) exceeds ${absentThreshold}% district threshold.`
        });
      }
      const worstSubs = m.subjectSummaries.filter((s) => s.pass2Rate < 50).sort((a, b) => a.pass2Rate - b.pass2Rate).slice(0, 2);
      for (const ws of worstSubs) {
        recommendations.push({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          category: "poor_subject_performance",
          priority: ws.pass2Rate < 35 ? "critical" : "high",
          subjectOrGrade: `${ws.subjectName} (${ws.gradeLevel})`,
          reason: `${ws.subjectName} in ${ws.gradeLevel} recorded ${ws.pass2Rate}% pass rate (Mean: ${ws.meanScore}%).`
        });
      }
    }
    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term, absentThreshold },
      genderAbsenteeismTotals,
      schoolsAudit,
      recommendations
    });
  } catch (err) {
    sendServerError(res, "DEBS absenteeism & assessments audit failed:", err);
  }
});
debsRouter.get("/schools", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const filters = await getDistrictFilterOptions(scope.schools);
    const academicYear = String(req.query.academicYear ?? filters.years[0] ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const schoolMetrics = await computeDistrictMetrics(
      scope.schools,
      academicYear,
      term,
      "Consolidated"
    );
    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      filters,
      selected: { academicYear, term },
      summary: {
        totalLinked: scope.schools.length,
        activeCount: scope.schools.filter((s) => s.isSuspended === 0).length,
        suspendedCount: scope.schools.filter((s) => s.isSuspended === 1).length,
        setupCompleteCount: scope.schools.filter((s) => s.gradeSetupDone === 1).length
      },
      schools: schoolMetrics.map((m) => ({
        id: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        province: m.school.province,
        isSuspended: m.school.isSuspended,
        complianceStatus: m.school.complianceStatus,
        gradeSetupDone: m.school.gradeSetupDone === 1,
        enrolledM: m.enrolledM,
        enrolledF: m.enrolledF,
        enrolledTotal: m.enrolledTotal,
        teachersCount: m.teachersCount,
        subjectsConfiguredCount: m.subjectsConfiguredCount,
        overallAssessmentStatus: m.overallAssessmentStatus,
        overallPassRate: m.overallPassRate,
        absentRate: m.absentRate
      }))
    });
  } catch (err) {
    sendServerError(res, "DEBS linked schools fetch failed:", err);
  }
});
debsRouter.get("/followups", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const schoolIdsList = scope.schools.map((s) => s.id);
    const schoolMap = new Map(scope.schools.map((s) => [s.id, s]));
    const rows = schoolIdsList.length ? await db.select().from(debsFollowups3).where((0, import_drizzle_orm12.inArray)(debsFollowups3.schoolId, schoolIdsList)).orderBy((0, import_drizzle_orm12.desc)(debsFollowups3.createdAt)) : [];
    const scoped = rows.map((r) => ({
      ...r,
      schoolName: schoolMap.get(r.schoolId)?.schoolName ?? "School",
      schoolCode: schoolMap.get(r.schoolId)?.schoolCode ?? null
    }));
    res.json({
      effectiveDistrict: scope.effectiveDistrict,
      schools: scope.schools.map((s) => ({ id: s.id, schoolName: s.schoolName, district: s.district })),
      followups: scoped
    });
  } catch (err) {
    sendServerError(res, "Fetch DEBS follow-ups failed:", err);
  }
});
debsRouter.post("/followups", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const schoolId = Number(req.body?.schoolId);
    const academicYear = String(req.body?.academicYear ?? "2026").trim();
    const term = String(req.body?.term ?? "Term 1").trim();
    const category = String(req.body?.category ?? "general_inspection").trim();
    const subjectOrGrade = String(req.body?.subjectOrGrade ?? "").trim() || null;
    const priority = String(req.body?.priority ?? "high").trim();
    const notes = String(req.body?.notes ?? "").trim();
    const targetSchool = scope.schools.find((s) => s.id === schoolId);
    if (!targetSchool || !notes) {
      return res.status(400).json({ error: "Valid district school and follow-up directive notes are required." });
    }
    const [created] = await insertReturning(db, debsFollowups3, {
      debsOfficerId: scope.officer.id,
      schoolId: targetSchool.id,
      district: targetSchool.district || scope.officer.district,
      academicYear,
      term,
      category,
      subjectOrGrade,
      priority,
      status: "open",
      notes
    });
    res.status(201).json({ followup: created });
  } catch (err) {
    sendServerError(res, "Create DEBS follow-up failed:", err);
  }
});
debsRouter.patch("/followups/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid follow-up ID is required." });
    const status = String(req.body?.status ?? "").trim();
    if (!["open", "acknowledged", "resolved"].includes(status)) {
      return res.status(400).json({ error: "Invalid follow-up status." });
    }
    const [existing] = await db.select().from(debsFollowups3).where((0, import_drizzle_orm12.eq)(debsFollowups3.id, id)).limit(1);
    if (!existing || !scope.schools.some((s) => s.id === existing.schoolId)) {
      return res.status(404).json({ error: "Follow-up directive not found in your district." });
    }
    const [updated] = await updateReturning(
      db,
      debsFollowups3,
      {
        status,
        resolvedAt: status === "resolved" ? /* @__PURE__ */ new Date() : null
      },
      (0, import_drizzle_orm12.eq)(debsFollowups3.id, id)
    );
    res.json({ followup: updated });
  } catch (err) {
    sendServerError(res, "Update DEBS follow-up failed:", err);
  }
});
debsRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "debs")) return;
  try {
    const scope = await resolveDebsScope(req);
    if (!scope) return res.status(403).json({ error: "DEBS officer scope unavailable." });
    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const validSchoolId = selectedSchoolId && scope.schools.some((s) => s.id === selectedSchoolId) ? selectedSchoolId : null;
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId ? scope.schools.find((s) => s.id === validSchoolId)?.schoolName || `${scope.effectiveDistrict} District` : `${scope.effectiveDistrict} District`,
      schoolIds: scope.schools.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear: String(req.query.academicYear ?? "").trim() || void 0,
      gradeLevel: String(req.query.gradeLevel ?? "").trim() || void 0,
      assessmentType: String(req.query.assessmentType ?? "Consolidated").trim(),
      schoolOptions: scope.schools.map((s) => ({ id: s.id, schoolName: s.schoolName }))
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "DEBS result comparison failed:", err);
  }
});

// src/routes/districtAdminRoutes.ts
var import_bcryptjs5 = __toESM(require("bcryptjs"), 1);
var import_drizzle_orm13 = require("drizzle-orm");
var import_express4 = require("express");
var districtAdminRouter = (0, import_express4.Router)();
async function getDistrictAdminContext(req, res) {
  if (!requireRole(req, res, "district_admin")) return null;
  const entityId = req.dbUser?.linkedEntityId;
  if (!entityId) {
    res.status(403).json({ error: "District System Admin profile is not linked." });
    return null;
  }
  const [officer] = await db.select().from(districtAdmins3).where((0, import_drizzle_orm13.eq)(districtAdmins3.id, entityId)).limit(1);
  if (!officer || officer.isActive !== 1) {
    res.status(403).json({
      error: "Your District System Admin account has been deactivated. Contact the Super Admin."
    });
    return null;
  }
  const district = (officer.district || "").trim();
  if (!district || district.toLowerCase() === "all districts") {
    res.status(403).json({
      error: "Each District System Admin must be assigned to a specific district."
    });
    return null;
  }
  return {
    officer,
    district,
    province: officer.province?.trim() || null
  };
}
async function getDistrictSchools(district, includeDemo = true) {
  const rows = await db.select().from(schools3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(schools3.isDeleted, 0), ciLike(schools3.district, district))).orderBy((0, import_drizzle_orm13.asc)(schools3.schoolName));
  return includeDemo ? rows : rows.filter((s) => s.isDemo === 0);
}
async function verifySchoolInDistrict(schoolId, district) {
  const [row] = await db.select().from(schools3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(schools3.id, schoolId), (0, import_drizzle_orm13.eq)(schools3.isDeleted, 0), ciLike(schools3.district, district))).limit(1);
  return row ?? null;
}
async function revokeSchoolSessions2(schoolId) {
  await db.update(users3).set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null }).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(users3.linkedSchoolId, schoolId), (0, import_drizzle_orm13.ne)(users3.linkedRole, "admin")));
}
async function revokeEntitySessions2(role, entityId) {
  await db.update(users3).set({ linkedRole: null, linkedSchoolId: null, linkedEntityId: null }).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(users3.linkedRole, role), (0, import_drizzle_orm13.eq)(users3.linkedEntityId, entityId)));
}
async function logDistrictAdminAction(ctx, action, targetType, targetId, targetName, details) {
  await db.insert(adminAuditLogs3).values({
    adminId: ctx.officer.id,
    adminName: ctx.officer.fullName,
    actorRole: "district_admin",
    scopeDistrict: ctx.district,
    action,
    targetType,
    targetId,
    targetName,
    details: details ?? null
  });
}
async function evaluateDistrictCompliance(district, targetSchoolId) {
  const schoolRows = targetSchoolId ? await db.select().from(schools3).where(
    (0, import_drizzle_orm13.and)(
      (0, import_drizzle_orm13.eq)(schools3.isDeleted, 0),
      ciLike(schools3.district, district),
      (0, import_drizzle_orm13.eq)(schools3.id, targetSchoolId)
    )
  ) : await getDistrictSchools(district, true);
  const ids = schoolRows.map((s) => s.id);
  if (ids.length === 0) return [];
  const [allHt, allIt, allTeachers, allStudents, allParents, allSubjects, allMarks] = await Promise.all([
    db.select().from(headteachers3).where((0, import_drizzle_orm13.inArray)(headteachers3.schoolId, ids)),
    db.select().from(schoolIt3).where((0, import_drizzle_orm13.inArray)(schoolIt3.schoolId, ids)),
    db.select().from(teachers3).where((0, import_drizzle_orm13.inArray)(teachers3.schoolId, ids)),
    db.select().from(students3).where((0, import_drizzle_orm13.inArray)(students3.schoolId, ids)),
    db.select().from(parents3).where((0, import_drizzle_orm13.inArray)(parents3.schoolId, ids)),
    db.select().from(subjects3).where((0, import_drizzle_orm13.inArray)(subjects3.schoolId, ids)),
    db.select({ id: marks3.id, schoolId: marks3.schoolId }).from(marks3).where((0, import_drizzle_orm13.inArray)(marks3.schoolId, ids))
  ]);
  return schoolRows.map((s) => {
    const hts = allHt.filter((h) => h.schoolId === s.id);
    const its = allIt.filter((i) => i.schoolId === s.id);
    const ts = allTeachers.filter((t) => t.schoolId === s.id);
    const stus = allStudents.filter((st) => st.schoolId === s.id);
    const pars = allParents.filter((pr) => pr.schoolId === s.id);
    const subs = allSubjects.filter((sb) => sb.schoolId === s.id);
    const mks = allMarks.filter((mk) => mk.schoolId === s.id);
    const pendingResetsCount = hts.filter((h) => h.requiresReset === 1 || h.mustChangePassword === 1).length + its.filter((i) => i.requiresReset === 1 || i.forcePasswordChange === 1).length + ts.filter((t) => t.requiresReset === 1).length + pars.filter((p) => p.requiresReset === 1).length;
    const issues = [];
    if (hts.length === 0) {
      issues.push({
        severity: "critical",
        area: "Leadership",
        message: "No Headteacher account provisioned"
      });
    }
    if (its.length === 0) {
      issues.push({
        severity: "critical",
        area: "IT Administration",
        message: "No Senior or Assistant School IT Officer provisioned"
      });
    }
    if (s.gradeSetupDone !== 1 || subs.length === 0) {
      issues.push({
        severity: stus.length > 0 ? "critical" : "warning",
        area: "Academic Setup",
        message: "Grade structure or curriculum subjects incomplete"
      });
    }
    if (pendingResetsCount > 0) {
      issues.push({
        severity: "warning",
        area: "Account Security",
        message: `${pendingResetsCount} school staff/parent account(s) pending password update`
      });
    }
    const hasCritical = issues.some((i) => i.severity === "critical");
    const recommendedStatus = hasCritical ? "non_compliant" : issues.length > 0 ? "warning" : "compliant";
    return {
      schoolId: s.id,
      schoolName: s.schoolName,
      schoolCode: s.schoolCode,
      schoolLevel: s.schoolLevel,
      district: s.district,
      isSuspended: s.isSuspended,
      suspensionReason: s.suspensionReason,
      complianceStatus: s.complianceStatus,
      complianceNotes: s.complianceNotes,
      lastCheckedAt: s.lastCheckedAt,
      recommendedStatus,
      headteachersCount: hts.length,
      schoolItCount: its.length,
      teachersCount: ts.length,
      studentsCount: stus.length,
      subjectsCount: subs.length,
      marksCount: mks.length,
      pendingResetsCount,
      gradeSetupDone: s.gradeSetupDone === 1,
      issues
    };
  });
}
districtAdminRouter.get("/dashboard", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const [districtSchools, debsList, recentLogs] = await Promise.all([
      getDistrictSchools(ctx.district, true),
      db.select().from(debsOfficers3).where(ciLike(debsOfficers3.district, ctx.district)),
      db.select().from(adminAuditLogs3).where((0, import_drizzle_orm13.eq)(adminAuditLogs3.scopeDistrict, ctx.district)).orderBy((0, import_drizzle_orm13.desc)(adminAuditLogs3.createdAt)).limit(15)
    ]);
    const liveIds = districtSchools.map((s) => s.id);
    const [
      [{ value: teachersCount }],
      [{ value: studentsCount }],
      [{ value: parentsCount }],
      [{ value: headteachersCount }],
      [{ value: schoolItCount }],
      [{ value: htResets }],
      [{ value: itResets }],
      [{ value: tResets }],
      [{ value: pResets }]
    ] = liveIds.length ? await Promise.all([
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(teachers3).where((0, import_drizzle_orm13.inArray)(teachers3.schoolId, liveIds)),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(students3).where((0, import_drizzle_orm13.inArray)(students3.schoolId, liveIds)),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(parents3).where((0, import_drizzle_orm13.inArray)(parents3.schoolId, liveIds)),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(headteachers3).where((0, import_drizzle_orm13.inArray)(headteachers3.schoolId, liveIds)),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(schoolIt3).where((0, import_drizzle_orm13.inArray)(schoolIt3.schoolId, liveIds)),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(headteachers3).where(
        (0, import_drizzle_orm13.and)(
          (0, import_drizzle_orm13.inArray)(headteachers3.schoolId, liveIds),
          (0, import_drizzle_orm13.or)((0, import_drizzle_orm13.eq)(headteachers3.requiresReset, 1), (0, import_drizzle_orm13.eq)(headteachers3.mustChangePassword, 1))
        )
      ),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(schoolIt3).where(
        (0, import_drizzle_orm13.and)(
          (0, import_drizzle_orm13.inArray)(schoolIt3.schoolId, liveIds),
          (0, import_drizzle_orm13.or)((0, import_drizzle_orm13.eq)(schoolIt3.requiresReset, 1), (0, import_drizzle_orm13.eq)(schoolIt3.forcePasswordChange, 1))
        )
      ),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(teachers3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.inArray)(teachers3.schoolId, liveIds), (0, import_drizzle_orm13.eq)(teachers3.requiresReset, 1))),
      db.select({ value: (0, import_drizzle_orm13.count)() }).from(parents3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.inArray)(parents3.schoolId, liveIds), (0, import_drizzle_orm13.eq)(parents3.requiresReset, 1)))
    ]) : [
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }],
      [{ value: 0 }]
    ];
    const debsResets = debsList.filter((d) => d.requiresReset === 1).length;
    const checks = await evaluateDistrictCompliance(ctx.district);
    res.json({
      officer: {
        id: ctx.officer.id,
        fullName: ctx.officer.fullName,
        email: ctx.officer.email,
        district: ctx.district,
        province: ctx.province,
        officeTitle: ctx.officer.officeTitle,
        isDemo: ctx.officer.isDemo === 1
      },
      stats: {
        totalSchools: districtSchools.length,
        activeSchools: districtSchools.filter((s) => s.isSuspended === 0).length,
        suspendedSchools: districtSchools.filter((s) => s.isSuspended === 1).length,
        nonCompliantSchools: districtSchools.filter((s) => s.complianceStatus === "non_compliant").length,
        warningSchools: districtSchools.filter((s) => s.complianceStatus === "warning").length,
        debsCount: debsList.filter((d) => d.isActive === 1).length,
        headteachersCount: Number(headteachersCount),
        schoolItCount: Number(schoolItCount),
        teachersCount: Number(teachersCount),
        studentsCount: Number(studentsCount),
        parentsCount: Number(parentsCount),
        pendingResets: Number(htResets) + Number(itResets) + Number(tResets) + Number(pResets) + debsResets
      },
      readinessSummary: checks.slice(0, 12),
      recentLogs
    });
  } catch (err) {
    sendServerError(res, "District admin dashboard failed:", err);
  }
});
districtAdminRouter.get("/schools", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const [plans, districtSchools] = await Promise.all([
      db.select().from(pricingPlans3).where((0, import_drizzle_orm13.eq)(pricingPlans3.isActive, 1)).orderBy((0, import_drizzle_orm13.asc)(pricingPlans3.sortOrder)),
      getDistrictSchools(ctx.district, true)
    ]);
    const ids = districtSchools.map((s) => s.id);
    const [allHt, allIt, allTeachers, allStudents] = ids.length ? await Promise.all([
      db.select({ id: headteachers3.id, schoolId: headteachers3.schoolId }).from(headteachers3).where((0, import_drizzle_orm13.inArray)(headteachers3.schoolId, ids)),
      db.select({ id: schoolIt3.id, schoolId: schoolIt3.schoolId }).from(schoolIt3).where((0, import_drizzle_orm13.inArray)(schoolIt3.schoolId, ids)),
      db.select({ id: teachers3.id, schoolId: teachers3.schoolId }).from(teachers3).where((0, import_drizzle_orm13.inArray)(teachers3.schoolId, ids)),
      db.select({ id: students3.id, schoolId: students3.schoolId }).from(students3).where((0, import_drizzle_orm13.inArray)(students3.schoolId, ids))
    ]) : [[], [], [], []];
    const planMap = new Map(plans.map((p) => [p.id, p]));
    res.json({
      district: ctx.district,
      province: ctx.province,
      schools: districtSchools.map((s) => ({
        ...s,
        pricingPlan: s.pricingPlanId ? planMap.get(s.pricingPlanId) ?? null : null,
        headteachersCount: allHt.filter((h) => h.schoolId === s.id).length,
        schoolItCount: allIt.filter((i) => i.schoolId === s.id).length,
        teachersCount: allTeachers.filter((t) => t.schoolId === s.id).length,
        studentsCount: allStudents.filter((st) => st.schoolId === s.id).length
      })),
      pricingPlans: plans
    });
  } catch (err) {
    sendServerError(res, "District admin schools fetch failed:", err);
  }
});
districtAdminRouter.post("/schools", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const schoolName = String(req.body?.schoolName ?? "").trim();
    const schoolCode = String(req.body?.schoolCode ?? "").trim().toUpperCase();
    const schoolLevel = String(req.body?.schoolLevel ?? "secondary").trim();
    const pricingPlanId = parsePositiveInt(req.body?.pricingPlanId) ?? null;
    const complianceNotes = String(req.body?.complianceNotes ?? "").trim() || null;
    if (!schoolName || !schoolCode) {
      return res.status(400).json({ error: "School name and school center code are required." });
    }
    if (!["primary", "secondary", "both", "combined"].includes(schoolLevel)) {
      return res.status(400).json({ error: "Invalid school level." });
    }
    const [dupCode] = await db.select({ id: schools3.id, schoolName: schools3.schoolName, district: schools3.district }).from(schools3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(schools3.isDeleted, 0), import_drizzle_orm13.sql`LOWER(${schools3.schoolCode}) = LOWER(${schoolCode})`)).limit(1);
    if (dupCode) {
      return res.status(409).json({
        error: `School Center Code "${schoolCode}" is already registered to ${dupCode.schoolName} (${dupCode.district || "Unknown District"}).`
      });
    }
    if (pricingPlanId) {
      const [plan] = await db.select({ id: pricingPlans3.id }).from(pricingPlans3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(pricingPlans3.id, pricingPlanId), (0, import_drizzle_orm13.eq)(pricingPlans3.isActive, 1))).limit(1);
      if (!plan) {
        return res.status(400).json({ error: "Selected pricing plan is not active." });
      }
    }
    const [created] = await insertReturning(db, schools3, {
      schoolName,
      schoolCode,
      schoolLevel,
      pricingPlanId,
      district: ctx.district,
      province: ctx.province,
      complianceStatus: "compliant",
      complianceNotes,
      isDemo: ctx.officer.isDemo === 1 ? 1 : 0
    });
    await logDistrictAdminAction(
      ctx,
      "Create District School",
      "school",
      created.id,
      created.schoolName,
      `Code: ${schoolCode}, Level: ${schoolLevel}, District: ${ctx.district}`
    );
    res.status(201).json({ school: created });
  } catch (err) {
    sendServerError(res, "District admin create school failed:", err);
  }
});
districtAdminRouter.put("/schools/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const existing = await verifySchoolInDistrict(id, ctx.district);
    if (!existing) {
      return res.status(404).json({ error: "School not found in your assigned district." });
    }
    const schoolName = String(req.body?.schoolName ?? "").trim();
    const schoolCode = String(req.body?.schoolCode ?? "").trim().toUpperCase();
    const schoolLevel = String(req.body?.schoolLevel ?? existing.schoolLevel).trim();
    const pricingPlanId = parsePositiveInt(req.body?.pricingPlanId) ?? existing.pricingPlanId;
    const complianceStatus = String(req.body?.complianceStatus ?? "").trim();
    const complianceNotes = String(req.body?.complianceNotes ?? "").trim() || null;
    if (!schoolName || !schoolCode) {
      return res.status(400).json({ error: "School name and school center code are required." });
    }
    if (!["primary", "secondary", "both", "combined"].includes(schoolLevel)) {
      return res.status(400).json({ error: "Invalid school level." });
    }
    const [dupCode] = await db.select({ id: schools3.id, schoolName: schools3.schoolName, district: schools3.district }).from(schools3).where(
      (0, import_drizzle_orm13.and)(
        (0, import_drizzle_orm13.eq)(schools3.isDeleted, 0),
        (0, import_drizzle_orm13.ne)(schools3.id, id),
        import_drizzle_orm13.sql`LOWER(${schools3.schoolCode}) = LOWER(${schoolCode})`
      )
    ).limit(1);
    if (dupCode) {
      return res.status(409).json({
        error: `School Center Code "${schoolCode}" is already assigned to ${dupCode.schoolName} (${dupCode.district || "Unknown District"}).`
      });
    }
    const [updated] = await updateReturning(
      db,
      schools3,
      {
        schoolName,
        schoolCode,
        schoolLevel,
        pricingPlanId,
        district: ctx.district,
        province: ctx.province || existing.province,
        complianceStatus: ["compliant", "warning", "non_compliant"].includes(complianceStatus) ? complianceStatus : existing.complianceStatus,
        complianceNotes
      },
      (0, import_drizzle_orm13.eq)(schools3.id, id)
    );
    await logDistrictAdminAction(
      ctx,
      "Update District School",
      "school",
      updated.id,
      updated.schoolName,
      `Code: ${schoolCode}, Level: ${updated.schoolLevel}, Status: ${updated.complianceStatus}`
    );
    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, "District admin update school failed:", err);
  }
});
districtAdminRouter.post("/schools/:id/suspend", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const existing = await verifySchoolInDistrict(id, ctx.district);
    if (!existing) {
      return res.status(404).json({ error: "School not found in your assigned district." });
    }
    const reason = String(req.body?.reason ?? "").trim() || `Administrative suspension by ${ctx.district} District System Admin`;
    const [updated] = await updateReturning(
      db,
      schools3,
      {
        isSuspended: 1,
        suspensionReason: reason,
        suspendedAt: /* @__PURE__ */ new Date(),
        complianceStatus: "non_compliant",
        complianceNotes: reason
      },
      (0, import_drizzle_orm13.eq)(schools3.id, id)
    );
    await revokeSchoolSessions2(id);
    await logDistrictAdminAction(ctx, "Suspend School", "school", id, updated.schoolName, reason);
    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, "District admin suspend school failed:", err);
  }
});
districtAdminRouter.post("/schools/:id/activate", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid school ID." });
    const existing = await verifySchoolInDistrict(id, ctx.district);
    if (!existing) {
      return res.status(404).json({ error: "School not found in your assigned district." });
    }
    const [updated] = await updateReturning(
      db,
      schools3,
      {
        isSuspended: 0,
        suspensionReason: null,
        suspendedAt: null,
        complianceStatus: "compliant",
        complianceNotes: `Cleared by ${ctx.district} District System Admin`
      },
      (0, import_drizzle_orm13.eq)(schools3.id, id)
    );
    await logDistrictAdminAction(
      ctx,
      "Activate School",
      "school",
      id,
      updated.schoolName,
      "Suspension lifted within district"
    );
    res.json({ school: updated });
  } catch (err) {
    sendServerError(res, "District admin activate school failed:", err);
  }
});
districtAdminRouter.get("/compliance", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const checks = await evaluateDistrictCompliance(ctx.district);
    res.json({ district: ctx.district, checks });
  } catch (err) {
    sendServerError(res, "District compliance check fetch failed:", err);
  }
});
districtAdminRouter.post("/compliance/run", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    let targetSchoolId;
    if (req.body?.schoolId !== void 0 && req.body?.schoolId !== null && req.body?.schoolId !== "") {
      const parsedId = parsePositiveInt(req.body.schoolId);
      if (!parsedId) return res.status(400).json({ error: "Invalid school ID provided." });
      const inDist = await verifySchoolInDistrict(parsedId, ctx.district);
      if (!inDist) {
        return res.status(404).json({ error: "School not found in your assigned district." });
      }
      targetSchoolId = parsedId;
    }
    const checks = await evaluateDistrictCompliance(ctx.district, targetSchoolId);
    const now = /* @__PURE__ */ new Date();
    for (const c of checks) {
      const notes = c.issues.length > 0 ? c.issues.map((i) => `${i.area}: ${i.message}`).join("; ") : "All district readiness checks passed";
      await db.update(schools3).set({
        complianceStatus: c.recommendedStatus,
        complianceNotes: notes,
        lastCheckedAt: now
      }).where((0, import_drizzle_orm13.eq)(schools3.id, c.schoolId));
    }
    await logDistrictAdminAction(
      ctx,
      "Run District Readiness Check",
      "compliance",
      targetSchoolId ?? null,
      targetSchoolId ? checks[0]?.schoolName ?? "Single School" : `${ctx.district} Schools`,
      `Checked ${checks.length} district institution(s).`
    );
    const updatedChecks = await evaluateDistrictCompliance(ctx.district, targetSchoolId);
    res.json({ district: ctx.district, checks: updatedChecks });
  } catch (err) {
    sendServerError(res, "District compliance check failed:", err);
  }
});
districtAdminRouter.get("/leadership", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const [districtSchools, debsList] = await Promise.all([
      getDistrictSchools(ctx.district, true),
      db.select().from(debsOfficers3).where(ciLike(debsOfficers3.district, ctx.district)).orderBy((0, import_drizzle_orm13.asc)(debsOfficers3.fullName))
    ]);
    const schoolMap = new Map(districtSchools.map((s) => [s.id, s.schoolName]));
    const liveIds = districtSchools.map((s) => s.id);
    const [htRows, itRows] = liveIds.length ? await Promise.all([
      db.select().from(headteachers3).where((0, import_drizzle_orm13.inArray)(headteachers3.schoolId, liveIds)).orderBy((0, import_drizzle_orm13.asc)(headteachers3.fullName)),
      db.select().from(schoolIt3).where((0, import_drizzle_orm13.inArray)(schoolIt3.schoolId, liveIds)).orderBy((0, import_drizzle_orm13.asc)(schoolIt3.fullName))
    ]) : [[], []];
    res.json({
      district: ctx.district,
      province: ctx.province,
      schools: districtSchools.map((s) => ({ id: s.id, schoolName: s.schoolName })),
      debsOfficers: debsList.map((o) => ({
        id: o.id,
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        district: o.district,
        province: o.province,
        officeTitle: o.officeTitle,
        requiresReset: o.requiresReset,
        isActive: o.isActive
      })),
      headteachers: htRows.map((h) => ({
        id: h.id,
        schoolId: h.schoolId,
        schoolName: schoolMap.get(h.schoolId) ?? "Unknown",
        fullName: toUpperName(h.fullName),
        email: h.email,
        phoneNumber: h.phoneNumber,
        gender: h.gender,
        requiresReset: h.requiresReset,
        mustChangePassword: h.mustChangePassword
      })),
      schoolItOfficers: itRows.map((o) => ({
        id: o.id,
        schoolId: o.schoolId,
        schoolName: schoolMap.get(o.schoolId) ?? "Unknown",
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        gender: o.gender,
        roleType: o.roleType || "primary",
        roleLabel: o.roleType === "assistant" ? "Assistant IT" : "Senior School IT",
        forcePasswordChange: o.forcePasswordChange,
        requiresReset: o.requiresReset
      }))
    });
  } catch (err) {
    sendServerError(res, "District admin leadership fetch failed:", err);
  }
});
districtAdminRouter.post("/debs-officers", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const officeTitle = String(req.body?.officeTitle ?? "District Education Board Secretary").trim();
    const password = String(req.body?.password ?? "").trim() || "123456";
    const requiresReset = req.body?.requiresReset ? 1 : 0;
    if (!fullName || !email || password.length < 6) {
      return res.status(400).json({ error: "Name, email, and password (min 6 chars) are required." });
    }
    const [dupDebs] = await db.select({ id: debsOfficers3.id }).from(debsOfficers3).where(ciLike(debsOfficers3.email, email)).limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: "A DEBS officer with this email already exists." });
    }
    const passwordHash = await import_bcryptjs5.default.hash(password, 10);
    const [created] = await insertReturning(db, debsOfficers3, {
      fullName,
      email,
      phoneNumber,
      district: ctx.district,
      province: ctx.province,
      officeTitle,
      passwordHash,
      requiresReset,
      isActive: 1,
      isDemo: ctx.officer.isDemo === 1 ? 1 : 0
    });
    await logDistrictAdminAction(
      ctx,
      "Create DEBS Officer",
      "debs",
      created.id,
      created.fullName,
      `${ctx.district} District \xB7 ${email}`
    );
    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, "District admin create DEBS failed:", err);
  }
});
districtAdminRouter.put("/debs-officers/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid DEBS officer ID." });
    const [existing] = await db.select().from(debsOfficers3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(debsOfficers3.id, id), ciLike(debsOfficers3.district, ctx.district))).limit(1);
    if (!existing) {
      return res.status(404).json({ error: "DEBS officer not found in your assigned district." });
    }
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim() || null;
    const officeTitle = String(req.body?.officeTitle ?? existing.officeTitle).trim();
    const password = String(req.body?.password ?? "").trim();
    const isActive = req.body?.isActive !== void 0 ? req.body.isActive ? 1 : 0 : existing.isActive;
    const requiresReset = req.body?.requiresReset !== void 0 ? req.body.requiresReset ? 1 : 0 : existing.requiresReset;
    if (!fullName || !email) {
      return res.status(400).json({ error: "Full name and email are required." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const [dupDebs] = await db.select({ id: debsOfficers3.id }).from(debsOfficers3).where((0, import_drizzle_orm13.and)(ciLike(debsOfficers3.email, email), (0, import_drizzle_orm13.ne)(debsOfficers3.id, id))).limit(1);
    if (dupDebs) {
      return res.status(409).json({ error: "Another DEBS officer with this email already exists." });
    }
    const updateSet = {
      fullName,
      email,
      phoneNumber,
      district: ctx.district,
      province: ctx.province || existing.province,
      officeTitle,
      isActive,
      requiresReset
    };
    if (password) updateSet.passwordHash = await import_bcryptjs5.default.hash(password, 10);
    const [updated] = await updateReturning(db, debsOfficers3, updateSet, (0, import_drizzle_orm13.eq)(debsOfficers3.id, id));
    if (isActive === 0) {
      await revokeEntitySessions2("debs", id);
    }
    await logDistrictAdminAction(
      ctx,
      "Update DEBS Officer",
      "debs",
      id,
      updated.fullName,
      `${ctx.district} District`
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, "District admin update DEBS failed:", err);
  }
});
districtAdminRouter.post(
  "/debs-officers/:id/reset-password",
  requireAuth,
  async (req, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: "Invalid DEBS officer ID." });
      const hash = await import_bcryptjs5.default.hash("123456", 10);
      const [updated] = await updateReturning(
        db,
        debsOfficers3,
        { passwordHash: hash, requiresReset: 1 },
        (0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(debsOfficers3.id, id), ciLike(debsOfficers3.district, ctx.district))
      );
      if (!updated) {
        return res.status(404).json({ error: "DEBS officer not found in your assigned district." });
      }
      await logDistrictAdminAction(ctx, "Reset DEBS Password", "debs", id, updated.fullName, null);
      res.json({ success: true, message: "DEBS password reset to temporary code 123456." });
    } catch (err) {
      sendServerError(res, "District admin reset DEBS password failed:", err);
    }
  }
);
districtAdminRouter.delete("/debs-officers/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid DEBS officer ID." });
    const [existing] = await db.select().from(debsOfficers3).where((0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(debsOfficers3.id, id), ciLike(debsOfficers3.district, ctx.district))).limit(1);
    if (!existing) {
      return res.status(404).json({ error: "DEBS officer not found in your assigned district." });
    }
    await revokeEntitySessions2("debs", id);
    await db.delete(debsOfficers3).where((0, import_drizzle_orm13.eq)(debsOfficers3.id, id));
    await logDistrictAdminAction(ctx, "Delete DEBS Officer", "debs", id, existing.fullName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "District admin delete DEBS failed:", err);
  }
});
districtAdminRouter.post("/headteachers", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const password = String(req.body?.password ?? "").trim() || "123456";
    const requiresReset = req.body?.requiresReset ? 1 : 0;
    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res.status(400).json({ error: "School, full name, phone number, and password (min 6 chars) required." });
    }
    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: "Selected school is not in your assigned district." });
    }
    const [dup] = await db.select({ id: headteachers3.id }).from(headteachers3).where(
      (0, import_drizzle_orm13.and)(
        (0, import_drizzle_orm13.eq)(headteachers3.schoolId, schoolId),
        email ? (0, import_drizzle_orm13.or)((0, import_drizzle_orm13.eq)(headteachers3.phoneNumber, phoneNumber), ciLike(headteachers3.email, email)) : (0, import_drizzle_orm13.eq)(headteachers3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "A headteacher with this phone number or email already exists at this school." });
    }
    const hash = await import_bcryptjs5.default.hash(password, 10);
    const [created] = await insertReturning(db, headteachers3, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      passwordHash: hash,
      requiresReset,
      mustChangePassword: requiresReset
    });
    await logDistrictAdminAction(
      ctx,
      "Create Headteacher",
      "headteacher",
      created.id,
      created.fullName,
      `${targetSchool.schoolName} \xB7 ${phoneNumber}`
    );
    res.status(201).json({ headteacher: created });
  } catch (err) {
    sendServerError(res, "District admin create headteacher failed:", err);
  }
});
districtAdminRouter.put("/headteachers/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid headteacher ID." });
    const [existing] = await db.select().from(headteachers3).where((0, import_drizzle_orm13.eq)(headteachers3.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "Headteacher not found." });
    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: "This headteacher belongs to another district." });
    }
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const password = String(req.body?.password ?? "").trim();
    const requiresReset = req.body?.requiresReset !== void 0 ? req.body.requiresReset ? 1 : 0 : void 0;
    if (!schoolId || !fullName || !phoneNumber) {
      return res.status(400).json({ error: "School, full name, and phone number are required." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: "Selected school is not in your assigned district." });
    }
    const [dup] = await db.select({ id: headteachers3.id }).from(headteachers3).where(
      (0, import_drizzle_orm13.and)(
        (0, import_drizzle_orm13.eq)(headteachers3.schoolId, schoolId),
        (0, import_drizzle_orm13.ne)(headteachers3.id, id),
        email ? (0, import_drizzle_orm13.or)((0, import_drizzle_orm13.eq)(headteachers3.phoneNumber, phoneNumber), ciLike(headteachers3.email, email)) : (0, import_drizzle_orm13.eq)(headteachers3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({
        error: "Another headteacher with this phone number or email already exists at this school."
      });
    }
    const updateSet = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender
    };
    if (password) updateSet.passwordHash = await import_bcryptjs5.default.hash(password, 10);
    if (requiresReset !== void 0) {
      updateSet.requiresReset = requiresReset;
      updateSet.mustChangePassword = requiresReset;
    }
    const [updated] = await updateReturning(db, headteachers3, updateSet, (0, import_drizzle_orm13.eq)(headteachers3.id, id));
    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions2("headteacher", id);
    }
    await logDistrictAdminAction(
      ctx,
      "Update Headteacher",
      "headteacher",
      id,
      updated.fullName,
      `${targetSchool.schoolName} \xB7 ${phoneNumber}`
    );
    res.json({ headteacher: updated });
  } catch (err) {
    sendServerError(res, "District admin update headteacher failed:", err);
  }
});
districtAdminRouter.post(
  "/headteachers/:id/reset-password",
  requireAuth,
  async (req, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: "Invalid headteacher ID." });
      const [existing] = await db.select().from(headteachers3).where((0, import_drizzle_orm13.eq)(headteachers3.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: "Headteacher not found." });
      const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
      if (!existingSchool) {
        return res.status(403).json({ error: "This headteacher belongs to another district." });
      }
      const hash = await import_bcryptjs5.default.hash("123456", 10);
      await db.update(headteachers3).set({ passwordHash: hash, requiresReset: 1, mustChangePassword: 1 }).where((0, import_drizzle_orm13.eq)(headteachers3.id, id));
      await logDistrictAdminAction(
        ctx,
        "Reset Headteacher Password",
        "headteacher",
        id,
        existing.fullName,
        existingSchool.schoolName
      );
      res.json({ success: true, message: "Password reset to temporary code 123456." });
    } catch (err) {
      sendServerError(res, "District admin reset headteacher password failed:", err);
    }
  }
);
districtAdminRouter.delete("/headteachers/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid headteacher ID." });
    const [existing] = await db.select().from(headteachers3).where((0, import_drizzle_orm13.eq)(headteachers3.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "Headteacher not found." });
    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: "This headteacher belongs to another district." });
    }
    await revokeEntitySessions2("headteacher", id);
    await db.delete(headteachers3).where((0, import_drizzle_orm13.eq)(headteachers3.id, id));
    await logDistrictAdminAction(
      ctx,
      "Delete Headteacher",
      "headteacher",
      id,
      existing.fullName,
      existingSchool.schoolName
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "District admin delete headteacher failed:", err);
  }
});
districtAdminRouter.post("/school-it", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const roleType = String(req.body?.roleType ?? "primary").trim() === "assistant" ? "assistant" : "primary";
    const password = String(req.body?.password ?? "").trim() || "123456";
    const forcePasswordChange = req.body?.forcePasswordChange ? 1 : 0;
    if (!schoolId || !fullName || !phoneNumber || password.length < 6) {
      return res.status(400).json({ error: "School, name, phone, and password (min 6 chars) are required." });
    }
    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: "Selected school is not in your assigned district." });
    }
    const [dup] = await db.select({ id: schoolIt3.id }).from(schoolIt3).where(
      (0, import_drizzle_orm13.and)(
        (0, import_drizzle_orm13.eq)(schoolIt3.schoolId, schoolId),
        email ? (0, import_drizzle_orm13.or)((0, import_drizzle_orm13.eq)(schoolIt3.phoneNumber, phoneNumber), ciLike(schoolIt3.email, email)) : (0, import_drizzle_orm13.eq)(schoolIt3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "A School IT Officer with this phone number or email already exists at this school." });
    }
    const hash = await import_bcryptjs5.default.hash(password, 10);
    const [created] = await insertReturning(db, schoolIt3, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      roleType,
      passwordHash: hash,
      forcePasswordChange,
      requiresReset: forcePasswordChange
    });
    await logDistrictAdminAction(
      ctx,
      "Create School IT Officer",
      "school_it",
      created.id,
      created.fullName,
      `${targetSchool.schoolName} \xB7 ${roleType === "assistant" ? "Assistant IT" : "Senior School IT"}`
    );
    res.status(201).json({ officer: created });
  } catch (err) {
    sendServerError(res, "District admin create School IT failed:", err);
  }
});
districtAdminRouter.put("/school-it/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid School IT Officer ID." });
    const [existing] = await db.select().from(schoolIt3).where((0, import_drizzle_orm13.eq)(schoolIt3.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "School IT Officer not found." });
    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: "This School IT Officer belongs to another district." });
    }
    const schoolId = parsePositiveInt(req.body?.schoolId);
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const roleType = req.body?.roleType !== void 0 ? String(req.body.roleType).trim() === "assistant" ? "assistant" : "primary" : void 0;
    const password = String(req.body?.password ?? "").trim();
    const forcePasswordChange = req.body?.forcePasswordChange !== void 0 ? req.body.forcePasswordChange ? 1 : 0 : void 0;
    if (!schoolId || !fullName || !phoneNumber) {
      return res.status(400).json({ error: "School, full name, and phone number are required." });
    }
    if (password && password.length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const targetSchool = await verifySchoolInDistrict(schoolId, ctx.district);
    if (!targetSchool) {
      return res.status(404).json({ error: "Selected school is not in your assigned district." });
    }
    const [dup] = await db.select({ id: schoolIt3.id }).from(schoolIt3).where(
      (0, import_drizzle_orm13.and)(
        (0, import_drizzle_orm13.eq)(schoolIt3.schoolId, schoolId),
        (0, import_drizzle_orm13.ne)(schoolIt3.id, id),
        email ? (0, import_drizzle_orm13.or)((0, import_drizzle_orm13.eq)(schoolIt3.phoneNumber, phoneNumber), ciLike(schoolIt3.email, email)) : (0, import_drizzle_orm13.eq)(schoolIt3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({
        error: "Another School IT Officer with this phone number or email already exists at this school."
      });
    }
    const updateSet = {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender
    };
    if (roleType !== void 0) updateSet.roleType = roleType;
    if (password) updateSet.passwordHash = await import_bcryptjs5.default.hash(password, 10);
    if (forcePasswordChange !== void 0) {
      updateSet.forcePasswordChange = forcePasswordChange;
      updateSet.requiresReset = forcePasswordChange;
    }
    const [updated] = await updateReturning(db, schoolIt3, updateSet, (0, import_drizzle_orm13.eq)(schoolIt3.id, id));
    if (existing.schoolId !== schoolId) {
      await revokeEntitySessions2("school_it", id);
    }
    await logDistrictAdminAction(
      ctx,
      "Update School IT Officer",
      "school_it",
      id,
      updated.fullName,
      targetSchool.schoolName
    );
    res.json({ officer: updated });
  } catch (err) {
    sendServerError(res, "District admin update School IT failed:", err);
  }
});
districtAdminRouter.post(
  "/school-it/:id/reset-password",
  requireAuth,
  async (req, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;
    try {
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: "Invalid School IT Officer ID." });
      const [existing] = await db.select().from(schoolIt3).where((0, import_drizzle_orm13.eq)(schoolIt3.id, id)).limit(1);
      if (!existing) return res.status(404).json({ error: "School IT Officer not found." });
      const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
      if (!existingSchool) {
        return res.status(403).json({ error: "This School IT Officer belongs to another district." });
      }
      const hash = await import_bcryptjs5.default.hash("123456", 10);
      await db.update(schoolIt3).set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 }).where((0, import_drizzle_orm13.eq)(schoolIt3.id, id));
      await logDistrictAdminAction(
        ctx,
        "Reset School IT Password",
        "school_it",
        id,
        existing.fullName,
        existingSchool.schoolName
      );
      res.json({ success: true, message: "Password reset to temporary code 123456." });
    } catch (err) {
      sendServerError(res, "District admin reset School IT password failed:", err);
    }
  }
);
districtAdminRouter.delete("/school-it/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid School IT Officer ID." });
    const [existing] = await db.select().from(schoolIt3).where((0, import_drizzle_orm13.eq)(schoolIt3.id, id)).limit(1);
    if (!existing) return res.status(404).json({ error: "School IT Officer not found." });
    const existingSchool = await verifySchoolInDistrict(existing.schoolId, ctx.district);
    if (!existingSchool) {
      return res.status(403).json({ error: "This School IT Officer belongs to another district." });
    }
    await revokeEntitySessions2("school_it", id);
    await db.delete(schoolIt3).where((0, import_drizzle_orm13.eq)(schoolIt3.id, id));
    await logDistrictAdminAction(
      ctx,
      "Delete School IT Officer",
      "school_it",
      id,
      existing.fullName,
      existingSchool.schoolName
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "District admin delete School IT failed:", err);
  }
});
districtAdminRouter.get("/directory", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const districtSchools = await getDistrictSchools(ctx.district, true);
    const schoolMap = new Map(districtSchools.map((s) => [s.id, s.schoolName]));
    const liveIds = districtSchools.map((s) => s.id);
    const [allTeachers, allStudents, allParents, allHt, allIt, debsList, logs] = await Promise.all([
      liveIds.length ? db.select().from(teachers3).where((0, import_drizzle_orm13.inArray)(teachers3.schoolId, liveIds)).orderBy((0, import_drizzle_orm13.asc)(teachers3.fullName)) : Promise.resolve([]),
      liveIds.length ? db.select().from(students3).where((0, import_drizzle_orm13.inArray)(students3.schoolId, liveIds)).orderBy((0, import_drizzle_orm13.asc)(students3.fullName)) : Promise.resolve([]),
      liveIds.length ? db.select().from(parents3).where((0, import_drizzle_orm13.inArray)(parents3.schoolId, liveIds)).orderBy((0, import_drizzle_orm13.asc)(parents3.fullName)) : Promise.resolve([]),
      liveIds.length ? db.select().from(headteachers3).where((0, import_drizzle_orm13.inArray)(headteachers3.schoolId, liveIds)).orderBy((0, import_drizzle_orm13.asc)(headteachers3.fullName)) : Promise.resolve([]),
      liveIds.length ? db.select().from(schoolIt3).where((0, import_drizzle_orm13.inArray)(schoolIt3.schoolId, liveIds)).orderBy((0, import_drizzle_orm13.asc)(schoolIt3.fullName)) : Promise.resolve([]),
      db.select().from(debsOfficers3).where(ciLike(debsOfficers3.district, ctx.district)),
      db.select().from(adminAuditLogs3).where((0, import_drizzle_orm13.eq)(adminAuditLogs3.scopeDistrict, ctx.district)).orderBy((0, import_drizzle_orm13.desc)(adminAuditLogs3.createdAt)).limit(100)
    ]);
    const pendingResets = [
      ...debsList.filter((d) => d.requiresReset === 1).map((d) => ({
        role: "debs",
        id: d.id,
        fullName: toUpperName(d.fullName),
        identity: d.email,
        schoolName: `${ctx.district} DEBS Office`
      })),
      ...allHt.filter((h) => h.requiresReset === 1 || h.mustChangePassword === 1).map((h) => ({
        role: "headteacher",
        id: h.id,
        fullName: toUpperName(h.fullName),
        identity: h.email || h.phoneNumber,
        schoolName: schoolMap.get(h.schoolId) ?? "Unknown"
      })),
      ...allIt.filter((o) => o.requiresReset === 1 || o.forcePasswordChange === 1).map((o) => ({
        role: "school_it",
        id: o.id,
        fullName: toUpperName(o.fullName),
        identity: o.email || o.phoneNumber,
        schoolName: schoolMap.get(o.schoolId) ?? "Unknown"
      })),
      ...allTeachers.filter((t) => t.requiresReset === 1).map((t) => ({
        role: "teacher",
        id: t.id,
        fullName: toUpperName(t.fullName),
        identity: t.email || t.phoneNumber,
        schoolName: schoolMap.get(t.schoolId) ?? "Unknown"
      })),
      ...allParents.filter((p) => p.requiresReset === 1).map((p) => ({
        role: "parent",
        id: p.id,
        fullName: p.fullName,
        identity: p.email || p.phoneNumber,
        schoolName: schoolMap.get(p.schoolId) ?? "Unknown"
      }))
    ];
    res.json({
      district: ctx.district,
      teachers: allTeachers.map((t) => ({
        id: t.id,
        schoolId: t.schoolId,
        fullName: toUpperName(t.fullName),
        email: t.email,
        phoneNumber: t.phoneNumber,
        gender: t.gender,
        level: t.level,
        requiresReset: t.requiresReset,
        schoolName: schoolMap.get(t.schoolId) ?? "Unknown"
      })),
      students: allStudents.map((s) => ({
        id: s.id,
        schoolId: s.schoolId,
        studentIdNumber: s.studentIdNumber,
        fullName: toUpperName(s.fullName),
        gender: s.gender,
        status: s.status,
        schoolName: schoolMap.get(s.schoolId) ?? "Unknown"
      })),
      parents: allParents.map((p) => ({
        id: p.id,
        schoolId: p.schoolId,
        fullName: p.fullName,
        phoneNumber: p.phoneNumber,
        email: p.email,
        relationship: p.relationship,
        requiresReset: p.requiresReset,
        schoolName: schoolMap.get(p.schoolId) ?? "Unknown"
      })),
      pendingResets,
      auditLogs: logs
    });
  } catch (err) {
    sendServerError(res, "District admin directory fetch failed:", err);
  }
});
districtAdminRouter.post(
  "/users/:role/:id/reset-password",
  requireAuth,
  async (req, res) => {
    const ctx = await getDistrictAdminContext(req, res);
    if (!ctx) return;
    try {
      const role = String(req.params.role);
      const id = parsePositiveInt(req.params.id);
      if (!id) return res.status(400).json({ error: "Invalid user ID." });
      const districtSchools = await getDistrictSchools(ctx.district, true);
      const schoolIds = new Set(districtSchools.map((s) => s.id));
      const hash = await import_bcryptjs5.default.hash("123456", 10);
      let targetName = `User #${id}`;
      if (role === "debs") {
        const [u] = await updateReturning(
          db,
          debsOfficers3,
          { passwordHash: hash, requiresReset: 1 },
          (0, import_drizzle_orm13.and)((0, import_drizzle_orm13.eq)(debsOfficers3.id, id), ciLike(debsOfficers3.district, ctx.district))
        );
        if (!u) return res.status(404).json({ error: "DEBS officer not found in your district." });
        targetName = u.fullName;
      } else if (role === "headteacher") {
        const [existing] = await db.select().from(headteachers3).where((0, import_drizzle_orm13.eq)(headteachers3.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: "Headteacher not found in your district." });
        }
        await db.update(headteachers3).set({ passwordHash: hash, requiresReset: 1, mustChangePassword: 1 }).where((0, import_drizzle_orm13.eq)(headteachers3.id, id));
        targetName = existing.fullName;
      } else if (role === "school_it") {
        const [existing] = await db.select().from(schoolIt3).where((0, import_drizzle_orm13.eq)(schoolIt3.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: "School IT Officer not found in your district." });
        }
        await db.update(schoolIt3).set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 }).where((0, import_drizzle_orm13.eq)(schoolIt3.id, id));
        targetName = existing.fullName;
      } else if (role === "teacher") {
        const [existing] = await db.select().from(teachers3).where((0, import_drizzle_orm13.eq)(teachers3.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: "Teacher not found in your district." });
        }
        await db.update(teachers3).set({ passwordHash: hash, requiresReset: 1 }).where((0, import_drizzle_orm13.eq)(teachers3.id, id));
        targetName = existing.fullName;
      } else if (role === "parent") {
        const [existing] = await db.select().from(parents3).where((0, import_drizzle_orm13.eq)(parents3.id, id)).limit(1);
        if (!existing || !schoolIds.has(existing.schoolId)) {
          return res.status(404).json({ error: "Parent not found in your district." });
        }
        await db.update(parents3).set({ passwordHash: hash, requiresReset: 1 }).where((0, import_drizzle_orm13.eq)(parents3.id, id));
        targetName = existing.fullName;
      } else {
        return res.status(400).json({ error: "Unsupported role for district password reset." });
      }
      await logDistrictAdminAction(
        ctx,
        "District Password Reset",
        role,
        id,
        targetName,
        "Temporary password set to 123456"
      );
      res.json({ success: true, message: `${targetName} password reset to 123456.` });
    } catch (err) {
      sendServerError(res, "District admin password reset failed:", err);
    }
  }
);
districtAdminRouter.delete("/users/:role/:id", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid user ID." });
    const districtSchools = await getDistrictSchools(ctx.district, true);
    const schoolIds = new Set(districtSchools.map((s) => s.id));
    let targetName = `User #${id}`;
    if (role === "teacher") {
      const [existing] = await db.select().from(teachers3).where((0, import_drizzle_orm13.eq)(teachers3.id, id)).limit(1);
      if (!existing || !schoolIds.has(existing.schoolId)) {
        return res.status(404).json({ error: "Teacher not found in your district." });
      }
      await revokeEntitySessions2("teacher", id);
      await db.delete(teachers3).where((0, import_drizzle_orm13.eq)(teachers3.id, id));
      targetName = existing.fullName;
    } else if (role === "parent") {
      const [existing] = await db.select().from(parents3).where((0, import_drizzle_orm13.eq)(parents3.id, id)).limit(1);
      if (!existing || !schoolIds.has(existing.schoolId)) {
        return res.status(404).json({ error: "Parent not found in your district." });
      }
      await revokeEntitySessions2("parent", id);
      await db.delete(parents3).where((0, import_drizzle_orm13.eq)(parents3.id, id));
      targetName = existing.fullName;
    } else if (role === "student") {
      const [existing] = await db.select().from(students3).where((0, import_drizzle_orm13.eq)(students3.id, id)).limit(1);
      if (!existing || !schoolIds.has(existing.schoolId)) {
        return res.status(404).json({ error: "Student not found in your district." });
      }
      await revokeEntitySessions2("student", id);
      await db.delete(students3).where((0, import_drizzle_orm13.eq)(students3.id, id));
      targetName = existing.fullName;
    } else {
      return res.status(400).json({ error: "Unsupported user role for removal." });
    }
    await logDistrictAdminAction(ctx, "Remove District Account", role, id, targetName, null);
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "District admin delete user failed:", err);
  }
});
districtAdminRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  const ctx = await getDistrictAdminContext(req, res);
  if (!ctx) return;
  try {
    const districtSchools = await getDistrictSchools(ctx.district, true);
    const schoolOptions = districtSchools.map((s) => ({ id: s.id, schoolName: s.schoolName }));
    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const validSchoolId = selectedSchoolId && schoolOptions.some((s) => s.id === selectedSchoolId) ? selectedSchoolId : null;
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId ? schoolOptions.find((s) => s.id === validSchoolId)?.schoolName || `${ctx.district} District` : `${ctx.district} District Schools`,
      schoolIds: schoolOptions.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear: String(req.query.academicYear ?? "").trim() || void 0,
      gradeLevel: String(req.query.gradeLevel ?? "").trim() || void 0,
      assessmentType: String(req.query.assessmentType ?? "Consolidated").trim(),
      schoolOptions
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "District admin result comparison failed:", err);
  }
});

// src/routes/headteacherRoutes.ts
var import_bcryptjs6 = __toESM(require("bcryptjs"), 1);
var import_drizzle_orm15 = require("drizzle-orm");
var import_express5 = require("express");

// src/services/reportService.ts
var import_drizzle_orm14 = require("drizzle-orm");
function formatTeacherShort(fullName) {
  const parts = fullName.trim().split(/\s+/);
  if (!parts[0]) return "";
  if (!parts[1]) return parts[0].toUpperCase();
  return `${parts[0].toUpperCase()} ${parts[1][0].toUpperCase()}.`;
}
function computeBestSix(subjectResults) {
  let mathPoint = 9;
  let englishPoint = 9;
  const sciencePoints = [];
  const otherPoints = [];
  for (const sr of subjectResults) {
    if (sr.numericPoint === null) continue;
    const upper = sr.subjectName.toUpperCase();
    if (upper.includes("MATH")) {
      mathPoint = Math.min(mathPoint, sr.numericPoint);
    } else if (upper.includes("ENGLISH")) {
      englishPoint = Math.min(englishPoint, sr.numericPoint);
    } else if (upper.includes("BIOLOGY") || upper.includes("BIO") || upper.includes("PHYSICS") || upper.includes("PHY") || upper.includes("CHEMISTRY") || upper.includes("CHEM") || upper.includes("SCIENCE") || upper.includes("AGRIC")) {
      sciencePoints.push(sr.numericPoint);
    } else {
      otherPoints.push(sr.numericPoint);
    }
  }
  sciencePoints.sort((a, b) => a - b);
  const pool = [mathPoint, englishPoint];
  if (sciencePoints.length > 0) {
    pool.push(sciencePoints.shift());
    otherPoints.push(...sciencePoints);
  } else {
    pool.push(9);
  }
  otherPoints.sort((a, b) => a - b);
  while (pool.length < 6) {
    pool.push(otherPoints.length > 0 ? otherPoints.shift() : 9);
  }
  return pool.reduce((a, b) => a + b, 0);
}
async function buildClassAcademicData(schoolId, academicYear, term, gradeLevel, className) {
  const isAllClasses = !className || className.toUpperCase() === "ALL";
  const [[school], classConfigs, gradeCfgRows] = await Promise.all([
    db.select().from(schools3).where((0, import_drizzle_orm14.eq)(schools3.id, schoolId)).limit(1),
    !isAllClasses ? db.select().from(classCurriculumConfigs3).where(
      (0, import_drizzle_orm14.and)(
        (0, import_drizzle_orm14.eq)(classCurriculumConfigs3.schoolId, schoolId),
        import_drizzle_orm14.sql`LOWER(${classCurriculumConfigs3.gradeLevel}) = LOWER(${gradeLevel})`,
        import_drizzle_orm14.sql`LOWER(${classCurriculumConfigs3.className}) = LOWER(${className})`
      )
    ).limit(1) : Promise.resolve([]),
    db.select().from(gradeLevels3).where((0, import_drizzle_orm14.and)((0, import_drizzle_orm14.eq)(gradeLevels3.schoolId, schoolId), import_drizzle_orm14.sql`LOWER(${gradeLevels3.gradeName}) = LOWER(${gradeLevel})`)).limit(1)
  ]);
  const activeClassCfg = classConfigs[0] ?? null;
  const activeGradeCfg = gradeCfgRows[0] ?? null;
  const enrConditions = [
    (0, import_drizzle_orm14.eq)(studentEnrollments3.schoolId, schoolId),
    (0, import_drizzle_orm14.eq)(studentEnrollments3.academicYear, academicYear),
    (0, import_drizzle_orm14.eq)(studentEnrollments3.gradeLevel, gradeLevel)
  ];
  if (!isAllClasses) {
    enrConditions.push((0, import_drizzle_orm14.eq)(studentEnrollments3.className, className));
  }
  const enrRows = await db.select({
    enrollmentId: studentEnrollments3.id,
    studentId: students3.id,
    studentIdNumber: students3.studentIdNumber,
    fullName: students3.fullName,
    gender: students3.gender,
    dob: students3.dob,
    gradeLevel: studentEnrollments3.gradeLevel,
    className: studentEnrollments3.className,
    academicYear: studentEnrollments3.academicYear,
    enrollmentCurriculum: studentEnrollments3.curriculumType,
    enrollmentPathway: studentEnrollments3.cbcPathway
  }).from(studentEnrollments3).innerJoin(students3, (0, import_drizzle_orm14.eq)(studentEnrollments3.studentId, students3.id)).where((0, import_drizzle_orm14.and)(...enrConditions)).orderBy((0, import_drizzle_orm14.asc)(students3.fullName));
  const assignConditions = [
    (0, import_drizzle_orm14.eq)(teacherAssignments3.schoolId, schoolId),
    (0, import_drizzle_orm14.eq)(teacherAssignments3.gradeLevel, gradeLevel)
  ];
  if (!isAllClasses) {
    assignConditions.push((0, import_drizzle_orm14.eq)(teacherAssignments3.className, className));
  }
  const assignRows = await db.select({
    subjectId: subjects3.id,
    subjectName: subjects3.subjectName,
    shortName: subjects3.shortName,
    teacherName: teachers3.fullName
  }).from(teacherAssignments3).innerJoin(subjects3, (0, import_drizzle_orm14.eq)(teacherAssignments3.subjectId, subjects3.id)).leftJoin(teachers3, (0, import_drizzle_orm14.eq)(teacherAssignments3.teacherId, teachers3.id)).where((0, import_drizzle_orm14.and)(...assignConditions));
  let fallbackSubjects = assignRows.length > 0 ? assignRows : (await db.select({
    subjectId: subjects3.id,
    subjectName: subjects3.subjectName,
    shortName: subjects3.shortName
  }).from(subjects3).where((0, import_drizzle_orm14.eq)(subjects3.schoolId, schoolId))).map((s) => ({ ...s, teacherName: null }));
  if (assignRows.length === 0 && activeClassCfg?.selectedSubjectsJson) {
    try {
      const configuredNames = JSON.parse(activeClassCfg.selectedSubjectsJson);
      if (Array.isArray(configuredNames) && configuredNames.length > 0) {
        const lowerSet = new Set(configuredNames.map((n) => String(n).trim().toLowerCase()));
        const narrowed = fallbackSubjects.filter(
          (s) => lowerSet.has(s.subjectName.trim().toLowerCase())
        );
        if (narrowed.length > 0) fallbackSubjects = narrowed;
      }
    } catch {
    }
  }
  const uniqueSubjects = Array.from(
    new Map(fallbackSubjects.map((s) => [s.subjectId, s])).values()
  ).sort((a, b) => a.subjectName.localeCompare(b.subjectName));
  const markRows = enrRows.length > 0 && uniqueSubjects.length > 0 ? await db.select().from(marks3).where(
    (0, import_drizzle_orm14.and)(
      (0, import_drizzle_orm14.eq)(marks3.schoolId, schoolId),
      (0, import_drizzle_orm14.eq)(marks3.academicYear, academicYear),
      (0, import_drizzle_orm14.eq)(marks3.term, term),
      (0, import_drizzle_orm14.inArray)(
        marks3.enrollmentId,
        enrRows.map((e) => e.enrollmentId)
      ),
      (0, import_drizzle_orm14.inArray)(
        marks3.subjectId,
        uniqueSubjects.map((s) => s.subjectId)
      )
    )
  ) : [];
  const classActiveAssessments = ASSESSMENT_TYPES.filter(
    (a) => markRows.some((m) => m.assessmentType === a)
  );
  const displayAssessments = classActiveAssessments.length > 0 ? [...classActiveAssessments] : ["End of Term Test"];
  const isPrimary = isPrimaryGrade(gradeLevel);
  const studentReports = enrRows.map((stu) => {
    const subjectResults = uniqueSubjects.map((sub) => {
      const subMarks = markRows.filter(
        (m) => m.enrollmentId === stu.enrollmentId && m.subjectId === sub.subjectId
      );
      const map = {};
      for (const m of subMarks) {
        map[m.assessmentType] = {
          score: m.score,
          absent: m.absent,
          assessmentType: m.assessmentType
        };
      }
      const average = calculateSubjectAverage(map, displayAssessments);
      const { grade, point, numericPoint, passed } = getGradeAndPoint(average, isPrimary);
      return {
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        shortName: sub.shortName,
        teacherShortName: sub.teacherName ? formatTeacherShort(sub.teacherName) : "",
        test1: formatAssessmentMark(map["Test 1"]),
        test2: formatAssessmentMark(map["Test 2"]),
        endOfTerm: formatAssessmentMark(map["End of Term Test"]),
        average,
        grade,
        point,
        numericPoint,
        passed
      };
    });
    const numericAverages = subjectResults.map((r) => r.average).filter((v) => typeof v === "number");
    const totalMarks = Math.round(numericAverages.reduce((a, b) => a + b, 0));
    const subjectsRecorded = uniqueSubjects.length;
    const outOfTotal = subjectsRecorded * 100;
    const subjectsAssessed = numericAverages.length;
    const subjectsPassed = subjectResults.filter((r) => r.passed).length;
    const overallAverage = subjectsAssessed > 0 ? Math.round(totalMarks / subjectsAssessed * 10) / 10 : null;
    const bestSixAggregate = !isPrimary ? computeBestSix(subjectResults) : null;
    const certification = isPrimary ? "N/A" : subjectsPassed >= 6 ? "Certificate" : "Statement";
    const gradeInferredCurr = inferDefaultCurriculumForGrade(gradeLevel);
    const resolvedCurrRaw = stu.enrollmentCurriculum || activeClassCfg?.curriculumType || (gradeInferredCurr === "OBC" ? "OBC" : activeGradeCfg?.curriculumType) || gradeInferredCurr;
    const curriculumType = resolvedCurrRaw.toUpperCase() === "OBC" ? "OBC" : "CBC";
    const stageCode = activeClassCfg?.educationStage || (curriculumType === "OBC" ? inferEducationStage(gradeLevel, "OBC") : activeGradeCfg?.educationStage) || inferEducationStage(gradeLevel, curriculumType);
    const educationStage = formatEducationStageLabel(stageCode);
    const rawPathway = stu.enrollmentPathway || activeClassCfg?.cbcPathway || null;
    const pathwayObj = rawPathway ? CBC_CAREER_PATHWAYS.find(
      (p) => p.id === rawPathway || p.name.toLowerCase() === rawPathway.toLowerCase()
    ) : null;
    const cbcPathway = pathwayObj ? pathwayObj.name : rawPathway;
    const upperFullName = stu.fullName.trim().replace(/\s+/g, " ").toUpperCase();
    return {
      ...stu,
      fullName: upperFullName,
      isPrimary,
      curriculumType,
      educationStage,
      cbcPathway,
      activeAssessments: [...classActiveAssessments],
      subjects: subjectResults,
      overallAverage,
      totalMarks,
      outOfTotal,
      subjectsRecorded,
      subjectsAssessed,
      subjectsPassed,
      bestSixAggregate,
      certification,
      remark: generatePerformanceRemark(upperFullName, stu.gender, overallAverage, isPrimary),
      position: 0,
      totalInClass: enrRows.length,
      schoolPosition: 0,
      schoolGradeCount: enrRows.length
    };
  });
  const sortedClass = [...studentReports].sort(
    (a, b) => (b.totalMarks ?? 0) - (a.totalMarks ?? 0)
  );
  sortedClass.forEach((rep, idx) => {
    rep.position = idx + 1;
  });
  const gradeEnrRows = await db.select({
    enrollmentId: studentEnrollments3.id,
    studentId: studentEnrollments3.studentId
  }).from(studentEnrollments3).where(
    (0, import_drizzle_orm14.and)(
      (0, import_drizzle_orm14.eq)(studentEnrollments3.schoolId, schoolId),
      (0, import_drizzle_orm14.eq)(studentEnrollments3.academicYear, academicYear),
      (0, import_drizzle_orm14.eq)(studentEnrollments3.gradeLevel, gradeLevel)
    )
  );
  if (gradeEnrRows.length > 0 && uniqueSubjects.length > 0) {
    const gradeMarks = await db.select().from(marks3).where(
      (0, import_drizzle_orm14.and)(
        (0, import_drizzle_orm14.eq)(marks3.schoolId, schoolId),
        (0, import_drizzle_orm14.eq)(marks3.academicYear, academicYear),
        (0, import_drizzle_orm14.eq)(marks3.term, term),
        (0, import_drizzle_orm14.inArray)(
          marks3.enrollmentId,
          gradeEnrRows.map((e) => e.enrollmentId)
        )
      )
    );
    const gradeTotals = gradeEnrRows.map((e) => {
      const stuMarks = gradeMarks.filter((m) => m.enrollmentId === e.enrollmentId);
      const subjectIdsInGrade = Array.from(new Set(stuMarks.map((m) => m.subjectId)));
      let sum = 0;
      for (const sid of subjectIdsInGrade) {
        const map = {};
        for (const m of stuMarks.filter((x) => x.subjectId === sid)) {
          map[m.assessmentType] = {
            score: m.score,
            absent: m.absent,
            assessmentType: m.assessmentType
          };
        }
        const avg = calculateSubjectAverage(map, displayAssessments);
        if (typeof avg === "number") sum += avg;
      }
      return { studentId: e.studentId, total: Math.round(sum) };
    });
    gradeTotals.sort((a, b) => b.total - a.total);
    const schoolRankMap = /* @__PURE__ */ new Map();
    gradeTotals.forEach((item, idx) => {
      schoolRankMap.set(item.studentId, idx + 1);
    });
    for (const rep of studentReports) {
      rep.schoolPosition = schoolRankMap.get(rep.studentId) ?? rep.position;
      rep.schoolGradeCount = gradeTotals.length;
    }
  }
  return {
    school,
    isPrimary,
    activeAssessments: [...classActiveAssessments],
    subjects: uniqueSubjects,
    studentReports
  };
}
async function buildClassPerformanceAnalysis(params) {
  const { schoolId, academicYear, term, gradeLevel, className, assessmentType } = params;
  const scheme = getItAnalysisScheme(gradeLevel);
  const [schoolRows, enrRows, schoolSubjects] = await Promise.all([
    db.select().from(schools3).where((0, import_drizzle_orm14.eq)(schools3.id, schoolId)).limit(1),
    db.select({
      enrollmentId: studentEnrollments3.id,
      className: studentEnrollments3.className,
      gender: students3.gender
    }).from(studentEnrollments3).innerJoin(students3, (0, import_drizzle_orm14.eq)(studentEnrollments3.studentId, students3.id)).where(
      (0, import_drizzle_orm14.and)(
        (0, import_drizzle_orm14.eq)(studentEnrollments3.schoolId, schoolId),
        (0, import_drizzle_orm14.eq)(studentEnrollments3.academicYear, academicYear),
        (0, import_drizzle_orm14.eq)(studentEnrollments3.gradeLevel, gradeLevel)
      )
    ),
    db.select().from(subjects3).where((0, import_drizzle_orm14.eq)(subjects3.schoolId, schoolId))
  ]);
  const school = schoolRows[0] ?? null;
  const targetClasses = className ? [className] : Array.from(new Set(enrRows.map((e) => e.className))).sort();
  const subMap = new Map(schoolSubjects.map((s) => [s.id, s]));
  const markConditions = [
    (0, import_drizzle_orm14.eq)(marks3.schoolId, schoolId),
    (0, import_drizzle_orm14.eq)(marks3.academicYear, academicYear),
    (0, import_drizzle_orm14.eq)(marks3.assessmentType, assessmentType)
  ];
  if (term) markConditions.push((0, import_drizzle_orm14.eq)(marks3.term, term));
  const markRows = await db.select().from(marks3).where((0, import_drizzle_orm14.and)(...markConditions));
  const classTables = [];
  const chartTotals = {};
  let grandSat = 0;
  let grandPass1 = 0;
  let grandPass2 = 0;
  for (const cName of targetClasses) {
    const classEnr = enrRows.filter((e) => e.className === cName);
    const enrMap = new Map(classEnr.map((e) => [e.enrollmentId, e]));
    const mEnt = classEnr.filter((e) => !e.gender.toLowerCase().startsWith("f")).length;
    const fEnt = classEnr.filter((e) => e.gender.toLowerCase().startsWith("f")).length;
    const classMarks = markRows.filter((m) => enrMap.has(m.enrollmentId));
    const subjectIds = Array.from(new Set(classMarks.map((m) => m.subjectId))).sort(
      (a, b) => (subMap.get(a)?.subjectName ?? "").localeCompare(subMap.get(b)?.subjectName ?? "")
    );
    const rows = subjectIds.map((subId) => {
      const subInfo = subMap.get(subId);
      const subMarks = classMarks.filter((m) => m.subjectId === subId);
      const dist = {};
      for (const lbl of scheme.labels) dist[lbl] = { m: 0, f: 0 };
      let mSat = 0;
      let fSat = 0;
      let mAbs = 0;
      let fAbs = 0;
      for (const mk of subMarks) {
        const enr = enrMap.get(mk.enrollmentId);
        if (!enr) continue;
        const gen = enr.gender.toLowerCase().startsWith("f") ? "f" : "m";
        if (mk.score === null || isAbsentMark(mk.score, mk.absent)) {
          if (gen === "f") fAbs++;
          else mAbs++;
          continue;
        }
        const score = Math.max(0, Math.min(100, Math.round(Number(mk.score))));
        if (gen === "f") fSat++;
        else mSat++;
        for (const lbl of scheme.labels) {
          const [minS, maxS] = scheme.ranges[lbl];
          if (score >= minS && score <= maxS) {
            dist[lbl][gen]++;
            break;
          }
        }
      }
      const totalSat = mSat + fSat;
      let pass1Count = 0;
      let pass2Count = 0;
      scheme.labels.forEach((lbl, idx) => {
        const sum = dist[lbl].m + dist[lbl].f;
        if (idx < scheme.limit1) pass1Count += sum;
        if (idx < scheme.limit2) pass2Count += sum;
      });
      const pass1Rate = totalSat > 0 ? Math.round(pass1Count / totalSat * 1e3) / 10 : 0;
      const pass2Rate = totalSat > 0 ? Math.round(pass2Count / totalSat * 1e3) / 10 : 0;
      grandSat += totalSat;
      grandPass1 += pass1Count;
      grandPass2 += pass2Count;
      const labelKey = subInfo?.shortName || subInfo?.subjectName || `Sub ${subId}`;
      if (!chartTotals[labelKey]) chartTotals[labelKey] = { sat: 0, p1: 0 };
      chartTotals[labelKey].sat += totalSat;
      chartTotals[labelKey].p1 += pass1Count;
      return {
        subjectId: subId,
        subjectName: subInfo?.subjectName ?? "Subject",
        shortName: subInfo?.shortName ?? "",
        mEnt,
        fEnt,
        mSat,
        fSat,
        mAbs,
        fAbs,
        dist,
        pass1Count,
        pass2Count,
        pass1Rate,
        pass2Rate
      };
    });
    classTables.push({ className: cName, rows });
  }
  const chartData = Object.entries(chartTotals).map(([subject, v]) => ({
    subject,
    passRate: v.sat > 0 ? Math.round(v.p1 / v.sat * 1e3) / 10 : 0
  }));
  return {
    school,
    academicYear,
    term,
    gradeLevel,
    className,
    assessmentType,
    scheme: {
      labels: scheme.labels,
      passLabel1: scheme.passLabel1,
      passLabel2: scheme.passLabel2
    },
    overallPassRate: grandSat > 0 ? Math.round(grandPass2 / grandSat * 1e3) / 10 : 0,
    qualityPassRate: grandSat > 0 ? Math.round(grandPass1 / grandSat * 1e3) / 10 : 0,
    chartData,
    classTables
  };
}

// src/routes/headteacherRoutes.ts
var headteacherRouter = (0, import_express5.Router)();
headteacherRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm15.eq)(schools3.id, schoolId)).limit(1);
    const plan = school?.pricingPlanId ? (await db.select().from(pricingPlans3).where((0, import_drizzle_orm15.eq)(pricingPlans3.id, school.pricingPlanId)).limit(1))[0] ?? null : null;
    const [payments, submissions, periodsInfo, openFollowups] = await Promise.all([
      db.select().from(schoolPayments3).where((0, import_drizzle_orm15.eq)(schoolPayments3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.desc)(schoolPayments3.id)),
      db.select().from(schoolPaymentSubmissions3).where((0, import_drizzle_orm15.eq)(schoolPaymentSubmissions3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.desc)(schoolPaymentSubmissions3.submittedAt)),
      getSchoolAcademicPeriods(schoolId),
      db.select().from(debsFollowups3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(debsFollowups3.schoolId, schoolId))).orderBy((0, import_drizzle_orm15.desc)(debsFollowups3.createdAt))
    ]);
    const [
      [{ value: studentCount }],
      [{ value: teacherCount }],
      [{ value: subjectCount }],
      [{ value: itCount }],
      [{ value: parentCount }]
    ] = await Promise.all([
      db.select({ value: (0, import_drizzle_orm15.count)() }).from(students3).where((0, import_drizzle_orm15.eq)(students3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm15.count)() }).from(teachers3).where((0, import_drizzle_orm15.eq)(teachers3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm15.count)() }).from(subjects3).where((0, import_drizzle_orm15.eq)(subjects3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm15.count)() }).from(schoolIt3).where((0, import_drizzle_orm15.eq)(schoolIt3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm15.count)() }).from(parents3).where((0, import_drizzle_orm15.eq)(parents3.schoolId, schoolId))
    ]);
    const enrollments = await db.select().from(studentEnrollments3).where((0, import_drizzle_orm15.eq)(studentEnrollments3.schoolId, schoolId));
    const uniqueClasses = new Set(enrollments.map((e) => `${e.gradeLevel}|${e.className}`));
    const totalDue = 0;
    const totalPaid = 0;
    const balance = 0;
    const paymentPercentage = 100;
    const paymentStatus = "Free Access";
    const latestPeriod = periodsInfo.periods[periodsInfo.periods.length - 1] ?? {
      academicYear: periodsInfo.years[0] || "2026",
      term: "Term 1"
    };
    const latestMetrics = await computeSchoolPeriodMetrics({
      schoolId,
      academicYear: latestPeriod.academicYear,
      term: latestPeriod.term,
      assessmentType: "Consolidated"
    });
    res.json({
      school,
      pricingPlan: plan,
      billing: { totalDue, totalPaid, balance, paymentPercentage, paymentStatus },
      recentPayments: [],
      paymentSubmissions: [],
      counts: {
        students: Number(studentCount),
        teachers: Number(teacherCount),
        classes: uniqueClasses.size,
        subjects: Number(subjectCount),
        schoolIt: Number(itCount),
        parents: Number(parentCount)
      },
      latestPeriod,
      academicPulse: latestMetrics ? {
        overallPassRate: latestMetrics.overallPassRate,
        qualityPassRate: latestMetrics.qualityPassRate,
        meanScore: latestMetrics.meanScore,
        absentRate: latestMetrics.absentRate,
        malePassRate: latestMetrics.malePassRate,
        femalePassRate: latestMetrics.femalePassRate,
        overallAssessmentStatus: latestMetrics.overallAssessmentStatus,
        poorSubjectsCount: latestMetrics.poorSubjectsCount,
        gradeSummaries: latestMetrics.gradeSummaries,
        subjectSummaries: latestMetrics.subjectSummaries,
        assessmentCoverage: latestMetrics.assessmentCoverage
      } : null,
      debsFollowups: openFollowups
    });
  } catch (err) {
    sendServerError(res, "Headteacher dashboard failed:", err);
  }
});
headteacherRouter.post("/payment-submissions", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [school] = await db.select({ isDemo: schools3.isDemo }).from(schools3).where((0, import_drizzle_orm15.eq)(schools3.id, schoolId)).limit(1);
    if (school?.isDemo === 1) {
      return res.status(403).json({
        error: "This is a Demo version. To activate and license a full school account, please contact the Super Admin (admin@edulincore.com \xB7 0977323918)."
      });
    }
    const amount = Number(req.body?.amount);
    const transactionReference = String(req.body?.transactionReference ?? "").trim();
    const paymentMessage = String(req.body?.paymentMessage ?? "").trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? "").trim() || null;
    const schoolPaymentId = Number(req.body?.schoolPaymentId || 0) || null;
    if (!Number.isFinite(amount) || amount <= 0 || !transactionReference) {
      return res.status(400).json({ error: "Valid amount and transaction reference are required." });
    }
    const [created] = await insertReturning(db, schoolPaymentSubmissions3, {
      schoolId,
      schoolPaymentId,
      amount,
      transactionReference,
      paymentMessage,
      paymentDate,
      submittedBy: req.dbUser.linkedEntityId,
      submittedRole: "headteacher",
      verificationStatus: "pending"
    });
    res.status(201).json({ submission: created });
  } catch (err) {
    sendServerError(res, "Payment submission failed:", err);
  }
});
headteacherRouter.get("/analytics/progression", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const assessmentType = String(req.query.assessmentType ?? "Consolidated");
    const gradeLevelFilter = String(req.query.gradeLevel ?? "").trim() || void 0;
    const periodsInfo = await getSchoolAcademicPeriods(schoolId);
    const metricsList = await Promise.all(
      periodsInfo.periods.map(
        (p) => computeSchoolPeriodMetrics({
          schoolId,
          academicYear: p.academicYear,
          term: p.term,
          assessmentType,
          gradeLevelFilter
        }).then((m) => ({ period: p, m }))
      )
    );
    const timeline = metricsList.filter(
      (entry) => Boolean(entry.m && entry.m.satEntries + entry.m.absentEntries > 0)
    ).map(({ period, m }) => ({
      label: `${period.academicYear} ${period.term}`,
      academicYear: period.academicYear,
      term: period.term,
      enrolledTotal: m.enrolledTotal,
      satEntries: m.satEntries,
      absentEntries: m.absentEntries,
      absentRate: m.absentRate,
      overallPassRate: m.overallPassRate,
      qualityPassRate: m.qualityPassRate,
      meanScore: m.meanScore,
      malePassRate: m.malePassRate,
      femalePassRate: m.femalePassRate,
      poorSubjectsCount: m.poorSubjectsCount
    }));
    res.json({
      filters: periodsInfo,
      assessmentType,
      gradeLevelFilter: gradeLevelFilter || "ALL",
      timeline
    });
  } catch (err) {
    sendServerError(res, "Headteacher progression analytics failed:", err);
  }
});
headteacherRouter.get("/analytics/compare", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const periodsInfo = await getSchoolAcademicPeriods(schoolId);
    const defaultPeriodB = periodsInfo.periods[periodsInfo.periods.length - 1] ?? {
      academicYear: periodsInfo.years[0] || "2026",
      term: "Term 1"
    };
    const defaultPeriodA = periodsInfo.periods.length > 1 ? periodsInfo.periods[periodsInfo.periods.length - 2] : defaultPeriodB;
    const yearA = String(req.query.yearA ?? defaultPeriodA.academicYear);
    const termA = String(req.query.termA ?? defaultPeriodA.term);
    const assessmentA = String(req.query.assessmentA ?? "Consolidated");
    const yearB = String(req.query.yearB ?? defaultPeriodB.academicYear);
    const termB = String(req.query.termB ?? defaultPeriodB.term);
    const assessmentB = String(req.query.assessmentB ?? "Consolidated");
    const gradeLevelFilter = String(req.query.gradeLevel ?? "").trim() || void 0;
    const [metricsA, metricsB] = await Promise.all([
      computeSchoolPeriodMetrics({
        schoolId,
        academicYear: yearA,
        term: termA,
        assessmentType: assessmentA,
        gradeLevelFilter
      }),
      computeSchoolPeriodMetrics({
        schoolId,
        academicYear: yearB,
        term: termB,
        assessmentType: assessmentB,
        gradeLevelFilter
      })
    ]);
    const round12 = roundToOneDecimal;
    const subjectNames = Array.from(
      /* @__PURE__ */ new Set([
        ...metricsA?.subjectSummaries.map((s) => s.subjectName) ?? [],
        ...metricsB?.subjectSummaries.map((s) => s.subjectName) ?? []
      ])
    ).sort();
    const subjectComparison = subjectNames.map((name) => {
      const aRows = (metricsA?.subjectSummaries ?? []).filter((s) => s.subjectName === name);
      const bRows = (metricsB?.subjectSummaries ?? []).filter((s) => s.subjectName === name);
      const agg = (rows) => {
        if (!rows.length) return null;
        const sat = rows.reduce((sum, r) => sum + r.mSat + r.fSat, 0);
        const abs = rows.reduce((sum, r) => sum + r.mAbs + r.fAbs, 0);
        const p1 = rows.reduce((sum, r) => sum + r.pass1Count, 0);
        const p2 = rows.reduce((sum, r) => sum + r.pass2Count, 0);
        const weightedMean = rows.reduce((sum, r) => sum + r.meanScore * (r.mSat + r.fSat), 0);
        return {
          sat,
          abs,
          absentRate: sat + abs > 0 ? round12(abs / (sat + abs) * 100) : 0,
          qualityRate: sat > 0 ? round12(p1 / sat * 100) : 0,
          passRate: sat > 0 ? round12(p2 / sat * 100) : 0,
          meanScore: sat > 0 ? round12(weightedMean / sat) : 0
        };
      };
      const a = agg(aRows);
      const b = agg(bRows);
      return {
        subjectName: name,
        periodA: a,
        periodB: b,
        passRateDelta: a && b ? round12(b.passRate - a.passRate) : null,
        meanScoreDelta: a && b ? round12(b.meanScore - a.meanScore) : null,
        absentRateDelta: a && b ? round12(b.absentRate - a.absentRate) : null
      };
    });
    const gradeNames = Array.from(
      /* @__PURE__ */ new Set([
        ...metricsA?.gradeSummaries.map((g) => g.gradeLevel) ?? [],
        ...metricsB?.gradeSummaries.map((g) => g.gradeLevel) ?? []
      ])
    ).sort(compareZambianGrades);
    const gradeComparison = gradeNames.map((gName) => {
      const a = metricsA?.gradeSummaries.find((g) => g.gradeLevel === gName) ?? null;
      const b = metricsB?.gradeSummaries.find((g) => g.gradeLevel === gName) ?? null;
      return {
        gradeLevel: gName,
        periodA: a,
        periodB: b,
        passRateDelta: a && b ? round12(b.overallPassRate - a.overallPassRate) : null,
        meanScoreDelta: a && b ? round12(b.meanScore - a.meanScore) : null
      };
    });
    res.json({
      filters: periodsInfo,
      periodA: metricsA,
      periodB: metricsB,
      deltas: metricsA && metricsB ? {
        overallPassRate: round12(metricsB.overallPassRate - metricsA.overallPassRate),
        qualityPassRate: round12(metricsB.qualityPassRate - metricsA.qualityPassRate),
        meanScore: round12(metricsB.meanScore - metricsA.meanScore),
        absentRate: round12(metricsB.absentRate - metricsA.absentRate)
      } : null,
      subjectComparison,
      gradeComparison
    });
  } catch (err) {
    sendServerError(res, "Headteacher comparison analytics failed:", err);
  }
});
headteacherRouter.get("/reports/filters", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const filters = await getSchoolAcademicPeriods(schoolId);
    res.json(filters);
  } catch (err) {
    sendServerError(res, "Headteacher report filters failed:", err);
  }
});
headteacherRouter.get("/reports/consolidated", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const academicYear = String(req.query.academicYear ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const gradeLevel = String(req.query.gradeLevel ?? "");
    const className = String(req.query.className ?? "ALL");
    if (!gradeLevel) {
      return res.status(400).json({ error: "Grade level is required." });
    }
    const data = await buildClassAcademicData(schoolId, academicYear, term, gradeLevel, className);
    res.json({ ...data, academicYear, term, gradeLevel, className });
  } catch (err) {
    sendServerError(res, "Headteacher consolidated results failed:", err);
  }
});
headteacherRouter.get("/reports/analysis", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const academicYear = String(req.query.academicYear ?? "2026");
    const term = String(req.query.term ?? "");
    const gradeLevel = String(req.query.gradeLevel ?? "");
    const className = String(req.query.className ?? "");
    const assessmentType = String(req.query.assessmentType ?? "End of Term Test");
    if (!gradeLevel) {
      return res.status(400).json({ error: "Grade level is required." });
    }
    const report = await buildClassPerformanceAnalysis({
      schoolId,
      academicYear,
      term,
      gradeLevel,
      className,
      assessmentType
    });
    res.json(report);
  } catch (err) {
    sendServerError(res, "Headteacher analysis report failed:", err);
  }
});
headteacherRouter.get("/operations/overview", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const academicYear = String(req.query.academicYear ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const [
      teacherRows,
      itRows,
      assignRows,
      subjectRows,
      gradeRows,
      classRows,
      enrRows,
      markRows,
      followupRows
    ] = await Promise.all([
      db.select().from(teachers3).where((0, import_drizzle_orm15.eq)(teachers3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(teachers3.fullName)),
      db.select().from(schoolIt3).where((0, import_drizzle_orm15.eq)(schoolIt3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(schoolIt3.fullName)),
      db.select().from(teacherAssignments3).where((0, import_drizzle_orm15.eq)(teacherAssignments3.schoolId, schoolId)),
      db.select().from(subjects3).where((0, import_drizzle_orm15.eq)(subjects3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(subjects3.subjectName)),
      db.select().from(gradeLevels3).where((0, import_drizzle_orm15.eq)(gradeLevels3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(gradeLevels3.gradeName)),
      db.select().from(classNames3).where((0, import_drizzle_orm15.eq)(classNames3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(classNames3.className)),
      db.select().from(studentEnrollments3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(studentEnrollments3.schoolId, schoolId), (0, import_drizzle_orm15.eq)(studentEnrollments3.academicYear, academicYear))),
      db.select().from(marks3).where(
        (0, import_drizzle_orm15.and)(
          (0, import_drizzle_orm15.eq)(marks3.schoolId, schoolId),
          (0, import_drizzle_orm15.eq)(marks3.academicYear, academicYear),
          (0, import_drizzle_orm15.eq)(marks3.term, term)
        )
      ),
      db.select().from(debsFollowups3).where((0, import_drizzle_orm15.eq)(debsFollowups3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.desc)(debsFollowups3.createdAt))
    ]);
    gradeRows.sort((a, b) => compareZambianGrades(a.gradeName, b.gradeName));
    const tMap = new Map(teacherRows.map((t) => [t.id, t]));
    const sMap = new Map(subjectRows.map((s) => [s.id, s]));
    const submissionAudit = assignRows.map((a) => {
      const classEnr = enrRows.filter(
        (e) => e.gradeLevel === a.gradeLevel && e.className === a.className
      );
      const classEnrIds = new Set(classEnr.map((e) => e.id));
      const expected = classEnr.length;
      const byTest = {};
      for (const aType of ASSESSMENT_TYPES) {
        byTest[aType] = markRows.filter(
          (m) => m.subjectId === a.subjectId && m.assessmentType === aType && classEnrIds.has(m.enrollmentId)
        ).length;
      }
      return {
        assignmentId: a.id,
        teacherId: a.teacherId,
        teacherName: toUpperName(tMap.get(a.teacherId)?.fullName ?? "Unassigned"),
        subjectId: a.subjectId,
        subjectName: sMap.get(a.subjectId)?.subjectName ?? "Unknown",
        shortName: sMap.get(a.subjectId)?.shortName ?? "",
        gradeLevel: a.gradeLevel,
        className: a.className,
        expectedStudents: expected,
        test1Count: byTest["Test 1"] ?? 0,
        test2Count: byTest["Test 2"] ?? 0,
        endOfTermCount: byTest["End of Term Test"] ?? 0
      };
    });
    const [schoolRow] = await db.select({ schoolLevel: schools3.schoolLevel }).from(schools3).where((0, import_drizzle_orm15.eq)(schools3.id, schoolId)).limit(1);
    res.json({
      academicYear,
      term,
      schoolLevel: schoolRow?.schoolLevel ?? "secondary",
      teachers: teacherRows.map((t) => {
        const teacherAssigns = assignRows.filter((a) => a.teacherId === t.id).map((a) => ({
          id: a.id,
          subjectId: a.subjectId,
          subjectName: sMap.get(a.subjectId)?.subjectName ?? "Unknown",
          shortName: sMap.get(a.subjectId)?.shortName ?? "",
          gradeLevel: a.gradeLevel,
          className: a.className
        }));
        return {
          id: t.id,
          fullName: toUpperName(t.fullName),
          email: t.email,
          phoneNumber: t.phoneNumber,
          gender: t.gender,
          level: t.level,
          requiresReset: t.requiresReset,
          createdAt: t.createdAt,
          assignmentCount: teacherAssigns.length,
          assignments: teacherAssigns
        };
      }),
      schoolItOfficers: itRows.map((o) => ({
        id: o.id,
        fullName: toUpperName(o.fullName),
        email: o.email,
        phoneNumber: o.phoneNumber,
        gender: o.gender,
        roleType: o.roleType || "primary",
        isActive: o.isActive,
        requiresReset: o.requiresReset || o.forcePasswordChange,
        createdAt: o.createdAt
      })),
      assignments: assignRows.map((a) => ({
        ...a,
        teacherName: toUpperName(tMap.get(a.teacherId)?.fullName ?? "Unknown"),
        teacherLevel: tMap.get(a.teacherId)?.level ?? "secondary",
        subjectName: sMap.get(a.subjectId)?.subjectName ?? "Unknown"
      })),
      subjects: subjectRows,
      grades: gradeRows,
      classes: classRows,
      submissionAudit,
      debsFollowups: followupRows
    });
  } catch (err) {
    sendServerError(res, "Headteacher operations overview failed:", err);
  }
});
headteacherRouter.post("/operations/teachers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim();
    const level = String(req.body?.level ?? "secondary").trim();
    if (!fullName || !phoneNumber) {
      return res.status(400).json({ error: "Full name and phone number are required." });
    }
    const [dup] = await db.select({ id: teachers3.id }).from(teachers3).where(
      (0, import_drizzle_orm15.and)(
        (0, import_drizzle_orm15.eq)(teachers3.schoolId, schoolId),
        email ? (0, import_drizzle_orm15.or)((0, import_drizzle_orm15.eq)(teachers3.phoneNumber, phoneNumber), ciLike(teachers3.email, email)) : (0, import_drizzle_orm15.eq)(teachers3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "A teacher with this phone number or email already exists in your school." });
    }
    const passwordHash = await import_bcryptjs6.default.hash("123456", 10);
    const [created] = await insertReturning(db, teachers3, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      level,
      passwordHash,
      requiresReset: 1
    });
    res.status(201).json({
      teacher: created,
      message: "Teacher added. Default password is 123456 (password change enforced on login)."
    });
  } catch (err) {
    sendServerError(res, "Headteacher create teacher failed:", err);
  }
});
headteacherRouter.post("/operations/assignments", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = Number(req.body?.teacherId);
    const subjectId = Number(req.body?.subjectId);
    const gradeLevel = String(req.body?.gradeLevel ?? "").trim();
    const className = String(req.body?.className ?? "").trim();
    if (!teacherId || !subjectId || !gradeLevel || !className) {
      return res.status(400).json({ error: "Teacher, subject, grade level, and class are required." });
    }
    const [teacher] = await db.select().from(teachers3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(teachers3.id, teacherId), (0, import_drizzle_orm15.eq)(teachers3.schoolId, schoolId))).limit(1);
    if (!teacher) {
      return res.status(404).json({ error: "Selected teacher was not found in this school." });
    }
    const sectionError = validateTeacherGradeSection(teacher.level, gradeLevel);
    if (sectionError) {
      return res.status(400).json({ error: sectionError });
    }
    const [dup] = await db.select().from(teacherAssignments3).where(
      (0, import_drizzle_orm15.and)(
        (0, import_drizzle_orm15.eq)(teacherAssignments3.schoolId, schoolId),
        (0, import_drizzle_orm15.eq)(teacherAssignments3.teacherId, teacherId),
        (0, import_drizzle_orm15.eq)(teacherAssignments3.subjectId, subjectId),
        (0, import_drizzle_orm15.eq)(teacherAssignments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm15.eq)(teacherAssignments3.className, className)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "This subject allocation already exists." });
    }
    const [created] = await insertReturning(db, teacherAssignments3, {
      schoolId,
      teacherId,
      subjectId,
      gradeLevel,
      className
    });
    res.status(201).json({ assignment: created });
  } catch (err) {
    sendServerError(res, "Headteacher assignment failed:", err);
  }
});
headteacherRouter.post("/operations/school-it", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const roleType = req.body?.roleType === "assistant" ? "assistant" : "primary";
    const officer = await createSchoolItAccount({
      schoolId,
      fullName: String(req.body?.fullName ?? ""),
      phoneNumber: String(req.body?.phoneNumber ?? ""),
      email: String(req.body?.email ?? "").trim() || null,
      gender: String(req.body?.gender ?? "Male"),
      roleType,
      password: String(req.body?.password ?? "")
    });
    res.status(201).json({
      officer,
      message: `${roleType === "assistant" ? "Assistant IT" : "Senior School IT"} "${officer.fullName}" added. Default password is ${req.body?.password ? "as configured" : "123456"} (password change enforced on login).`
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, "Headteacher create School IT failed:", err);
  }
});
headteacherRouter.patch("/operations/school-it/:id/status", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid School IT ID is required." });
    const [target] = await db.select().from(schoolIt3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(schoolIt3.id, id), (0, import_drizzle_orm15.eq)(schoolIt3.schoolId, schoolId))).limit(1);
    if (!target) return res.status(404).json({ error: "School IT Officer not found in your school." });
    const nextActive = target.isActive === 1 ? 0 : 1;
    await db.update(schoolIt3).set({ isActive: nextActive }).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(schoolIt3.id, id), (0, import_drizzle_orm15.eq)(schoolIt3.schoolId, schoolId)));
    if (nextActive === 0) {
      await revokeSchoolItSession(id);
    }
    res.json({
      success: true,
      isActive: nextActive,
      message: `${target.fullName} is now ${nextActive === 1 ? "Active" : "Inactive"}.`
    });
  } catch (err) {
    sendServerError(res, "Headteacher toggle School IT status failed:", err);
  }
});
headteacherRouter.delete("/operations/assignments/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid assignment ID is required." });
    const schoolId = req.dbUser.linkedSchoolId;
    const [deleted] = await deleteReturning(
      db,
      teacherAssignments3,
      (0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(teacherAssignments3.id, id), (0, import_drizzle_orm15.eq)(teacherAssignments3.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: "Subject allocation not found." });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Headteacher delete assignment failed:", err);
  }
});
headteacherRouter.post("/operations/users/:role/:id/reset-password", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const role = String(req.params.role);
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid user ID is required." });
    const hash = await import_bcryptjs6.default.hash("123456", 10);
    if (role === "teacher") {
      const [u] = await updateReturning(
        db,
        teachers3,
        { passwordHash: hash, requiresReset: 1 },
        (0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(teachers3.id, id), (0, import_drizzle_orm15.eq)(teachers3.schoolId, schoolId))
      );
      if (!u) return res.status(404).json({ error: "Teacher not found in your school." });
      return res.json({ success: true, message: `Reset ${u.fullName}'s password to 123456.` });
    }
    if (role === "school_it") {
      const [u] = await updateReturning(
        db,
        schoolIt3,
        { passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 },
        (0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(schoolIt3.id, id), (0, import_drizzle_orm15.eq)(schoolIt3.schoolId, schoolId))
      );
      if (!u) return res.status(404).json({ error: "School IT Officer not found in your school." });
      return res.json({ success: true, message: `Reset ${u.fullName}'s password to 123456.` });
    }
    if (role === "parent") {
      const [u] = await updateReturning(
        db,
        parents3,
        { passwordHash: hash, requiresReset: 1 },
        (0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(parents3.id, id), (0, import_drizzle_orm15.eq)(parents3.schoolId, schoolId))
      );
      if (!u) return res.status(404).json({ error: "Parent not found in your school." });
      return res.json({ success: true, message: `Reset ${u.fullName}'s password to 123456.` });
    }
    return res.status(400).json({ error: "Unsupported role for password reset." });
  } catch (err) {
    sendServerError(res, "Headteacher password reset failed:", err);
  }
});
headteacherRouter.get("/operations/students", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    await ensureSchoolStudentsHaveSystemIds(schoolId);
    const academicYear = String(req.query.academicYear ?? "").trim();
    const previewYear = String(req.query.previewYear ?? "").trim() || academicYear || String((/* @__PURE__ */ new Date()).getFullYear());
    const [studentRows, enrollmentRows, gradeRows, classRows, parentLinkRows, parentRows, nextSystemId] = await Promise.all([
      db.select().from(students3).where((0, import_drizzle_orm15.eq)(students3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(students3.fullName)),
      db.select().from(studentEnrollments3).where((0, import_drizzle_orm15.eq)(studentEnrollments3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.desc)(studentEnrollments3.id)),
      db.select().from(gradeLevels3).where((0, import_drizzle_orm15.eq)(gradeLevels3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(gradeLevels3.gradeName)),
      db.select().from(classNames3).where((0, import_drizzle_orm15.eq)(classNames3.schoolId, schoolId)).orderBy((0, import_drizzle_orm15.asc)(classNames3.className)),
      db.select().from(parentStudents3).where((0, import_drizzle_orm15.eq)(parentStudents3.schoolId, schoolId)),
      db.select().from(parents3).where((0, import_drizzle_orm15.eq)(parents3.schoolId, schoolId)),
      previewNextStudentSystemIdForSchool(schoolId, previewYear)
    ]);
    const parentMap = new Map(parentRows.map((p) => [p.id, p]));
    const years = Array.from(new Set(enrollmentRows.map((e) => e.academicYear))).sort(
      (a, b) => b.localeCompare(a)
    );
    const list = studentRows.map((s) => {
      const allEnrs = enrollmentRows.filter((e) => e.studentId === s.id);
      const matchedEnr = academicYear ? allEnrs.find((e) => e.academicYear === academicYear) : allEnrs[0];
      if (academicYear && !matchedEnr) return null;
      const linkedParents = parentLinkRows.filter((l) => l.studentId === s.id).map((l) => parentMap.get(l.parentId)).filter((p) => Boolean(p)).map((p) => ({
        id: p.id,
        fullName: p.fullName,
        phoneNumber: p.phoneNumber,
        email: p.email,
        relationship: p.relationship
      }));
      return {
        id: s.id,
        studentIdNumber: s.studentIdNumber,
        fullName: toUpperName(s.fullName),
        gender: s.gender,
        dob: s.dob,
        status: s.status,
        createdAt: s.createdAt,
        enrollmentId: matchedEnr?.id ?? null,
        academicYear: matchedEnr?.academicYear ?? "",
        gradeLevel: matchedEnr?.gradeLevel ?? "",
        className: matchedEnr?.className ?? "",
        promotionStatus: matchedEnr?.promotionStatus ?? "Pending",
        verificationStatus: matchedEnr?.verificationStatus ?? "Verified",
        enrollments: allEnrs.map((e) => ({
          id: e.id,
          academicYear: e.academicYear,
          gradeLevel: e.gradeLevel,
          className: e.className,
          promotionStatus: e.promotionStatus,
          verificationStatus: e.verificationStatus
        })),
        linkedParents
      };
    }).filter(Boolean);
    res.json({ students: list, grades: gradeRows, classes: classRows, years, nextSystemId });
  } catch (err) {
    sendServerError(res, "Headteacher fetch students failed:", err);
  }
});
headteacherRouter.get("/operations/students/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: "Valid student ID is required." });
    const [student] = await db.select().from(students3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(students3.id, studentId), (0, import_drizzle_orm15.eq)(students3.schoolId, schoolId))).limit(1);
    if (!student) return res.status(404).json({ error: "Student not found in your school." });
    const [enrollmentRows, parentLinks, parentRows, markRows, subjectRows] = await Promise.all([
      db.select().from(studentEnrollments3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(studentEnrollments3.studentId, studentId), (0, import_drizzle_orm15.eq)(studentEnrollments3.schoolId, schoolId))).orderBy((0, import_drizzle_orm15.desc)(studentEnrollments3.academicYear), (0, import_drizzle_orm15.desc)(studentEnrollments3.id)),
      db.select().from(parentStudents3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(parentStudents3.studentId, studentId), (0, import_drizzle_orm15.eq)(parentStudents3.schoolId, schoolId))),
      db.select().from(parents3).where((0, import_drizzle_orm15.eq)(parents3.schoolId, schoolId)),
      db.select().from(marks3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(marks3.studentId, studentId), (0, import_drizzle_orm15.eq)(marks3.schoolId, schoolId))),
      db.select().from(subjects3).where((0, import_drizzle_orm15.eq)(subjects3.schoolId, schoolId))
    ]);
    const parentMap = new Map(parentRows.map((p) => [p.id, p]));
    const subMap = new Map(subjectRows.map((s) => [s.id, s]));
    const linkedParents = parentLinks.map((l) => parentMap.get(l.parentId)).filter((p) => Boolean(p)).map((p) => ({
      id: p.id,
      fullName: p.fullName,
      phoneNumber: p.phoneNumber,
      email: p.email,
      relationship: p.relationship
    }));
    const recentMarks = markRows.slice(0, 40).map((m) => ({
      id: m.id,
      academicYear: m.academicYear,
      term: m.term,
      assessmentType: m.assessmentType,
      subjectName: subMap.get(m.subjectId)?.subjectName ?? "Unknown",
      score: m.score,
      absent: m.absent === 1
    }));
    res.json({
      student: {
        id: student.id,
        studentIdNumber: student.studentIdNumber,
        fullName: toUpperName(student.fullName),
        gender: student.gender,
        dob: student.dob,
        status: student.status,
        createdAt: student.createdAt
      },
      enrollments: enrollmentRows,
      linkedParents,
      recentMarks
    });
  } catch (err) {
    sendServerError(res, "Headteacher student detail fetch failed:", err);
  }
});
headteacherRouter.post("/operations/students", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const result = await enrollSingleStudentForSchool({
      schoolId,
      fullName: String(req.body?.fullName ?? ""),
      gender: String(req.body?.gender ?? ""),
      dob: String(req.body?.dob ?? "").trim() || null,
      gradeLevel: String(req.body?.gradeLevel ?? ""),
      className: String(req.body?.className ?? ""),
      academicYear: String(req.body?.academicYear ?? (/* @__PURE__ */ new Date()).getFullYear())
    });
    res.status(201).json({
      ...result,
      message: `Enrolled ${result.student.fullName} (${result.student.studentIdNumber}) into ${result.enrollment.gradeLevel} ${result.enrollment.className}.`
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, "Headteacher enroll student failed:", err);
  }
});
headteacherRouter.post("/operations/students/import", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const createdStudents = await importStudentsFromRowsForSchool(schoolId, rawRows);
    res.status(201).json({
      importedCount: createdStudents.length,
      students: createdStudents,
      message: `Successfully enrolled ${createdStudents.length} ${createdStudents.length === 1 ? "student" : "students"} and assigned System ID numbers.`
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({
        error: err.message,
        ...err.rowErrors ? { rowErrors: err.rowErrors } : {}
      });
    }
    sendServerError(res, "Headteacher Excel student import failed:", err);
  }
});
headteacherRouter.post("/operations/students/promote", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const studentIds = Array.isArray(req.body?.studentIds) ? req.body.studentIds.map(Number).filter((n) => n > 0) : Number(req.body?.studentId) > 0 ? [Number(req.body.studentId)] : [];
    const nextGrade = String(req.body?.nextGrade ?? "").trim();
    const nextClass = String(req.body?.nextClass ?? "").trim();
    const nextYear = String(req.body?.nextYear ?? "").trim();
    const status = String(req.body?.status ?? "Promoted").trim();
    if (studentIds.length === 0 || status !== "Graduated" && (!nextGrade || !nextClass || !nextYear)) {
      return res.status(400).json({ error: "Select students, target academic year, and destination grade/class." });
    }
    const validStudents = await db.select({ id: students3.id }).from(students3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(students3.schoolId, schoolId), (0, import_drizzle_orm15.inArray)(students3.id, studentIds)));
    if (validStudents.length === 0) {
      return res.status(404).json({ error: "No matching students found in your school." });
    }
    let processed = 0;
    for (const s of validStudents) {
      const [latest] = await db.select().from(studentEnrollments3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(studentEnrollments3.studentId, s.id), (0, import_drizzle_orm15.eq)(studentEnrollments3.schoolId, schoolId))).orderBy((0, import_drizzle_orm15.desc)(studentEnrollments3.id)).limit(1);
      if (latest) {
        await db.update(studentEnrollments3).set({ promotionStatus: status }).where((0, import_drizzle_orm15.eq)(studentEnrollments3.id, latest.id));
      }
      await db.update(students3).set({ status: status === "Graduated" ? "graduated" : "active" }).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(students3.id, s.id), (0, import_drizzle_orm15.eq)(students3.schoolId, schoolId)));
      if (status !== "Graduated") {
        const [dup] = await db.select().from(studentEnrollments3).where(
          (0, import_drizzle_orm15.and)(
            (0, import_drizzle_orm15.eq)(studentEnrollments3.studentId, s.id),
            (0, import_drizzle_orm15.eq)(studentEnrollments3.academicYear, nextYear),
            (0, import_drizzle_orm15.eq)(studentEnrollments3.schoolId, schoolId)
          )
        ).limit(1);
        if (!dup) {
          await db.insert(studentEnrollments3).values({
            studentId: s.id,
            schoolId,
            academicYear: nextYear,
            gradeLevel: nextGrade,
            className: nextClass,
            promotionStatus: "Pending",
            verificationStatus: "Verified"
          });
        }
      }
      processed++;
    }
    res.json({ success: true, processed, message: `Updated promotion status for ${processed} learner(s).` });
  } catch (err) {
    sendServerError(res, "Headteacher bulk promote failed:", err);
  }
});
headteacherRouter.post("/operations/setup/subjects", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const subjectName = String(req.body?.subjectName ?? "").trim();
    const shortName = String(req.body?.shortName ?? "").trim().toUpperCase() || subjectName.slice(0, 4).toUpperCase();
    if (!subjectName) return res.status(400).json({ error: "Subject name is required." });
    const [dup] = await db.select().from(subjects3).where((0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(subjects3.schoolId, schoolId), ciLike(subjects3.subjectName, subjectName))).limit(1);
    if (dup) return res.status(409).json({ error: `Subject '${subjectName}' already exists.` });
    const [created] = await insertReturning(db, subjects3, {
      schoolId,
      subjectName,
      shortName
    });
    res.status(201).json({ subject: created });
  } catch (err) {
    sendServerError(res, "Headteacher add subject failed:", err);
  }
});
headteacherRouter.post("/operations/debs-followups/:id/respond", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid follow-up ID is required." });
    const schoolId = req.dbUser.linkedSchoolId;
    const schoolResponse = String(req.body?.schoolResponse ?? "").trim();
    if (!schoolResponse) {
      return res.status(400).json({ error: "Response text is required." });
    }
    const [updated] = await updateReturning(
      db,
      debsFollowups3,
      { schoolResponse, status: "acknowledged" },
      (0, import_drizzle_orm15.and)((0, import_drizzle_orm15.eq)(debsFollowups3.id, id), (0, import_drizzle_orm15.eq)(debsFollowups3.schoolId, schoolId))
    );
    if (!updated) return res.status(404).json({ error: "Follow-up notice not found." });
    res.json({ followup: updated });
  } catch (err) {
    sendServerError(res, "Respond to DEBS follow-up failed:", err);
  }
});
headteacherRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "headteacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm15.eq)(schools3.id, schoolId)).limit(1);
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: school?.schoolName || "School Cohort",
      schoolIds: [schoolId],
      academicYear: String(req.query.academicYear ?? "").trim() || void 0,
      gradeLevel: String(req.query.gradeLevel ?? "").trim() || void 0,
      assessmentType: String(req.query.assessmentType ?? "Consolidated").trim()
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "Headteacher result comparison failed:", err);
  }
});

// src/routes/itRoutes.ts
var import_bcryptjs7 = __toESM(require("bcryptjs"), 1);
var import_drizzle_orm16 = require("drizzle-orm");
var import_express6 = require("express");
var itRouter = (0, import_express6.Router)();
itRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm16.eq)(schools3.id, schoolId)).limit(1);
    const plan = school?.pricingPlanId ? (await db.select().from(pricingPlans3).where((0, import_drizzle_orm16.eq)(pricingPlans3.id, school.pricingPlanId)).limit(1))[0] ?? null : null;
    const payments = await db.select().from(schoolPayments3).where((0, import_drizzle_orm16.eq)(schoolPayments3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.desc)(schoolPayments3.id));
    const submissions = await db.select().from(schoolPaymentSubmissions3).where((0, import_drizzle_orm16.eq)(schoolPaymentSubmissions3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.desc)(schoolPaymentSubmissions3.submittedAt));
    const [
      [{ value: gradesCount }],
      [{ value: classesCount }],
      [{ value: subjectsCount }],
      [{ value: teachersCount }],
      [{ value: studentsCount }],
      [{ value: parentsCount }],
      [{ value: assignmentsCount }],
      [{ value: assistantsCount }],
      [currentOfficer]
    ] = await Promise.all([
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(gradeLevels3).where((0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(classNames3).where((0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(subjects3).where((0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(teachers3).where((0, import_drizzle_orm16.eq)(teachers3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(students3).where((0, import_drizzle_orm16.eq)(students3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(parents3).where((0, import_drizzle_orm16.eq)(parents3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(teacherAssignments3).where((0, import_drizzle_orm16.eq)(teacherAssignments3.schoolId, schoolId)),
      db.select({ value: (0, import_drizzle_orm16.count)() }).from(schoolIt3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId), (0, import_drizzle_orm16.eq)(schoolIt3.roleType, "assistant"))),
      req.dbUser?.linkedEntityId ? db.select({
        id: schoolIt3.id,
        fullName: schoolIt3.fullName,
        roleType: schoolIt3.roleType
      }).from(schoolIt3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, req.dbUser.linkedEntityId), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId))).limit(1) : Promise.resolve([void 0])
    ]);
    res.json({
      school,
      currentOfficer: currentOfficer ?? null,
      pricingPlan: plan,
      billing: {
        totalDue: 0,
        totalPaid: 0,
        balance: 0,
        pendingSubmissions: 0
      },
      payments: [],
      submissions: [],
      counts: {
        grades: Number(gradesCount),
        classes: Number(classesCount),
        subjects: Number(subjectsCount),
        teachers: Number(teachersCount),
        students: Number(studentsCount),
        parents: Number(parentsCount),
        assignments: Number(assignmentsCount),
        assistants: Number(assistantsCount)
      }
    });
  } catch (err) {
    sendServerError(res, "IT dashboard failed:", err);
  }
});
itRouter.post("/payment-submissions", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [school] = await db.select({ isDemo: schools3.isDemo }).from(schools3).where((0, import_drizzle_orm16.eq)(schools3.id, schoolId)).limit(1);
    if (school?.isDemo === 1) {
      return res.status(403).json({
        error: "Demo school accounts cannot submit billing payment proofs. Contact the Super Admin for activation."
      });
    }
    const amount = Number(req.body?.amount);
    const transactionReference = String(req.body?.transactionReference ?? "").trim();
    const paymentMessage = String(req.body?.paymentMessage ?? "").trim() || null;
    const paymentDate = String(req.body?.paymentDate ?? "").trim() || null;
    const schoolPaymentId = Number(req.body?.schoolPaymentId || 0) || null;
    if (!Number.isFinite(amount) || amount <= 0 || !transactionReference) {
      return res.status(400).json({ error: "Valid amount and transaction reference are required." });
    }
    const [created] = await insertReturning(db, schoolPaymentSubmissions3, {
      schoolId,
      schoolPaymentId,
      amount,
      transactionReference,
      paymentMessage,
      paymentDate,
      submittedBy: req.dbUser.linkedEntityId,
      submittedRole: "school_it",
      verificationStatus: "pending"
    });
    res.status(201).json({ submission: created });
  } catch (err) {
    sendServerError(res, "IT payment submission failed:", err);
  }
});
itRouter.get("/setup/grades", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const rows = await db.select().from(gradeLevels3).where((0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId));
    rows.sort((a, b) => compareZambianGrades(a.gradeName, b.gradeName));
    res.json({ grades: rows });
  } catch (err) {
    sendServerError(res, "Fetch grades failed:", err);
  }
});
itRouter.post("/setup/grades", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const gradeName = String(req.body?.gradeName ?? "").trim();
    const rawCurriculum = String(req.body?.curriculumType ?? "").trim().toUpperCase();
    const curriculumType = rawCurriculum === "OBC" || rawCurriculum === "CBC" ? rawCurriculum : inferDefaultCurriculumForGrade(gradeName);
    const educationStage = String(req.body?.educationStage ?? "").trim() || inferEducationStage(gradeName, curriculumType);
    if (!gradeName) return res.status(400).json({ error: "Grade name is required." });
    const [existing] = await db.select().from(gradeLevels3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId), ciLike(gradeLevels3.gradeName, gradeName))).limit(1);
    if (existing) return res.status(409).json({ error: `Grade level '${gradeName}' already exists.` });
    const [created] = await insertReturning(db, gradeLevels3, {
      schoolId,
      gradeName,
      curriculumType,
      educationStage
    });
    await db.update(schools3).set({ gradeSetupDone: 1 }).where((0, import_drizzle_orm16.eq)(schools3.id, schoolId));
    res.status(201).json({ grade: created });
  } catch (err) {
    sendServerError(res, "Add grade failed:", err);
  }
});
itRouter.put("/setup/grades/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid grade ID." });
    const gradeName = String(req.body?.gradeName ?? "").trim();
    const rawCurriculum = String(req.body?.curriculumType ?? "").trim().toUpperCase();
    if (!gradeName) return res.status(400).json({ error: "Grade name is required." });
    const updates = { gradeName };
    if (rawCurriculum === "OBC" || rawCurriculum === "CBC") {
      updates.curriculumType = rawCurriculum;
      updates.educationStage = String(req.body?.educationStage ?? "").trim() || inferEducationStage(gradeName, rawCurriculum);
    }
    const [updated] = await updateReturning(
      db,
      gradeLevels3,
      updates,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(gradeLevels3.id, id), (0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId))
    );
    if (!updated) return res.status(404).json({ error: "Grade level not found." });
    res.json({ grade: updated });
  } catch (err) {
    sendServerError(res, "Update grade failed:", err);
  }
});
itRouter.delete("/setup/grades/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid grade ID." });
    const [deleted] = await deleteReturning(
      db,
      gradeLevels3,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(gradeLevels3.id, id), (0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: "Grade level not found." });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete grade failed:", err);
  }
});
itRouter.get("/setup/classes", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const rows = await db.select().from(classNames3).where((0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(classNames3.className));
    res.json({ classes: rows });
  } catch (err) {
    sendServerError(res, "Fetch classes failed:", err);
  }
});
itRouter.post("/setup/classes", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const className = String(req.body?.className ?? "").trim();
    if (!className) return res.status(400).json({ error: "Class name is required." });
    const [existing] = await db.select().from(classNames3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId), ciLike(classNames3.className, className))).limit(1);
    if (existing) return res.status(409).json({ error: `Class '${className}' already exists.` });
    const [created] = await insertReturning(db, classNames3, { schoolId, className });
    res.status(201).json({ classItem: created });
  } catch (err) {
    sendServerError(res, "Add class failed:", err);
  }
});
itRouter.put("/setup/classes/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid class ID." });
    const className = String(req.body?.className ?? "").trim();
    if (!className) return res.status(400).json({ error: "Class name is required." });
    const [updated] = await updateReturning(
      db,
      classNames3,
      { className },
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(classNames3.id, id), (0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId))
    );
    if (!updated) return res.status(404).json({ error: "Class not found." });
    res.json({ classItem: updated });
  } catch (err) {
    sendServerError(res, "Update class failed:", err);
  }
});
itRouter.delete("/setup/classes/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid class ID." });
    const [deleted] = await deleteReturning(
      db,
      classNames3,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(classNames3.id, id), (0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: "Class not found." });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete class failed:", err);
  }
});
itRouter.get("/setup/subjects", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const rows = await db.select().from(subjects3).where((0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(subjects3.subjectName));
    res.json({ subjects: rows });
  } catch (err) {
    sendServerError(res, "Fetch subjects failed:", err);
  }
});
itRouter.post("/setup/subjects", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const subjectName = String(req.body?.subjectName ?? "").trim();
    const shortName = String(req.body?.shortName ?? "").trim().toUpperCase() || subjectName.slice(0, 4).toUpperCase();
    const rawCurr = String(req.body?.curriculumType ?? "BOTH").trim().toUpperCase();
    const curriculumType = ["OBC", "CBC", "BOTH"].includes(rawCurr) ? rawCurr : "BOTH";
    const category = String(req.body?.category ?? "").trim() || null;
    const levelBand = String(req.body?.levelBand ?? "").trim() || null;
    if (!subjectName) return res.status(400).json({ error: "Subject name is required." });
    const [existing] = await db.select().from(subjects3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId), ciLike(subjects3.subjectName, subjectName))).limit(1);
    if (existing) return res.status(409).json({ error: `Subject '${subjectName}' already exists.` });
    const [created] = await insertReturning(db, subjects3, {
      schoolId,
      subjectName,
      shortName,
      curriculumType,
      category,
      levelBand
    });
    res.status(201).json({ subject: created });
  } catch (err) {
    sendServerError(res, "Add subject failed:", err);
  }
});
itRouter.put("/setup/subjects/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid subject ID." });
    const subjectName = String(req.body?.subjectName ?? "").trim();
    const shortName = String(req.body?.shortName ?? "").trim().toUpperCase();
    const rawCurr = String(req.body?.curriculumType ?? "").trim().toUpperCase();
    const category = req.body?.category !== void 0 ? String(req.body.category || "").trim() || null : void 0;
    const levelBand = req.body?.levelBand !== void 0 ? String(req.body.levelBand || "").trim() || null : void 0;
    if (!subjectName || !shortName) {
      return res.status(400).json({ error: "Subject name and short name are required." });
    }
    const updates = { subjectName, shortName };
    if (["OBC", "CBC", "BOTH"].includes(rawCurr)) updates.curriculumType = rawCurr;
    if (category !== void 0) updates.category = category;
    if (levelBand !== void 0) updates.levelBand = levelBand;
    const [updated] = await updateReturning(
      db,
      subjects3,
      updates,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(subjects3.id, id), (0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId))
    );
    if (!updated) return res.status(404).json({ error: "Subject not found." });
    res.json({ subject: updated });
  } catch (err) {
    sendServerError(res, "Update subject failed:", err);
  }
});
itRouter.delete("/setup/subjects/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid subject ID." });
    const [deleted] = await deleteReturning(
      db,
      subjects3,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(subjects3.id, id), (0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: "Subject not found." });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete subject failed:", err);
  }
});
itRouter.get("/setup/class-curricula", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const rows = await db.select().from(classCurriculumConfigs3).where((0, import_drizzle_orm16.eq)(classCurriculumConfigs3.schoolId, schoolId));
    rows.sort(
      (a, b) => compareZambianGrades(a.gradeLevel, b.gradeLevel) || a.className.localeCompare(b.className)
    );
    res.json({ configs: rows });
  } catch (err) {
    sendServerError(res, "Fetch class curriculum configurations failed:", err);
  }
});
itRouter.post("/setup/class-curricula", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const gradeLevel = String(req.body?.gradeLevel ?? "").trim();
    const className = String(req.body?.className ?? "").trim();
    const rawCurr = String(req.body?.curriculumType ?? "CBC").trim().toUpperCase();
    const curriculumType = rawCurr === "OBC" ? "OBC" : "CBC";
    const educationStage = String(req.body?.educationStage ?? "").trim() || inferEducationStage(gradeLevel, curriculumType);
    const cbcPathway = curriculumType === "CBC" ? String(req.body?.cbcPathway ?? "").trim() || null : null;
    const selectedSubjectsRaw = Array.isArray(req.body?.selectedSubjects) ? req.body.selectedSubjects.map((item) => String(item ?? "").trim()).filter(Boolean) : [];
    const selectedSubjectsJson = selectedSubjectsRaw.length > 0 ? JSON.stringify(selectedSubjectsRaw) : null;
    if (!gradeLevel || !className) {
      return res.status(400).json({ error: "Grade level and class name are required." });
    }
    const [existingGrade] = await db.select({ id: gradeLevels3.id }).from(gradeLevels3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId), ciLike(gradeLevels3.gradeName, gradeLevel))).limit(1);
    if (!existingGrade) {
      await db.insert(gradeLevels3).values({
        schoolId,
        gradeName: gradeLevel,
        curriculumType,
        educationStage
      });
    }
    const [existingClass] = await db.select({ id: classNames3.id }).from(classNames3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId), ciLike(classNames3.className, className))).limit(1);
    if (!existingClass) {
      await db.insert(classNames3).values({ schoolId, className });
    }
    const [existingCfg] = await db.select().from(classCurriculumConfigs3).where(
      (0, import_drizzle_orm16.and)(
        (0, import_drizzle_orm16.eq)(classCurriculumConfigs3.schoolId, schoolId),
        import_drizzle_orm16.sql`LOWER(${classCurriculumConfigs3.gradeLevel}) = LOWER(${gradeLevel})`,
        import_drizzle_orm16.sql`LOWER(${classCurriculumConfigs3.className}) = LOWER(${className})`
      )
    ).limit(1);
    let saved;
    if (existingCfg) {
      const [updated] = await updateReturning(
        db,
        classCurriculumConfigs3,
        {
          gradeLevel,
          className,
          curriculumType,
          educationStage,
          cbcPathway,
          selectedSubjectsJson,
          updatedAt: /* @__PURE__ */ new Date()
        },
        (0, import_drizzle_orm16.eq)(classCurriculumConfigs3.id, existingCfg.id)
      );
      saved = updated;
    } else {
      const [created] = await insertReturning(db, classCurriculumConfigs3, {
        schoolId,
        gradeLevel,
        className,
        curriculumType,
        educationStage,
        cbcPathway,
        selectedSubjectsJson
      });
      saved = created;
    }
    const pathwayObj = cbcPathway ? CBC_CAREER_PATHWAYS.find(
      (p) => p.id === cbcPathway || p.name.toLowerCase() === cbcPathway.toLowerCase()
    ) : void 0;
    const existingSubs = await db.select().from(subjects3).where((0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId));
    const existingNames = new Set(existingSubs.map((s) => s.subjectName.trim().toLowerCase()));
    const subsToCreate = [];
    if (pathwayObj) {
      for (const s of pathwayObj.compulsorySubjects) {
        if (!existingNames.has(s.subjectName.toLowerCase())) {
          existingNames.add(s.subjectName.toLowerCase());
          subsToCreate.push({
            schoolId,
            subjectName: s.subjectName,
            shortName: s.shortName,
            curriculumType: "CBC",
            category: pathwayObj.name,
            levelBand: "secondary_cbc"
          });
        }
      }
      for (const grp of pathwayObj.electiveGroups) {
        for (const opt of grp.options) {
          if (selectedSubjectsRaw.some((n) => n.toLowerCase() === opt.subjectName.toLowerCase()) && !existingNames.has(opt.subjectName.toLowerCase())) {
            existingNames.add(opt.subjectName.toLowerCase());
            subsToCreate.push({
              schoolId,
              subjectName: opt.subjectName,
              shortName: opt.shortName,
              curriculumType: "CBC",
              category: "Pathway Elective",
              levelBand: "secondary_cbc"
            });
          }
        }
      }
    }
    for (const subName of selectedSubjectsRaw) {
      if (!existingNames.has(subName.toLowerCase())) {
        existingNames.add(subName.toLowerCase());
        subsToCreate.push({
          schoolId,
          subjectName: subName,
          shortName: subName.replace(/[^A-Za-z0-9\s]/g, "").split(/\s+/).map((w) => w.slice(0, 3)).join("").slice(0, 6).toUpperCase() || "SUB",
          curriculumType,
          category: curriculumType === "CBC" ? pathwayObj?.name || "CBC Subject" : "OBC Subject",
          levelBand: educationStage
        });
      }
    }
    if (subsToCreate.length > 0) {
      await db.insert(subjects3).values(subsToCreate);
    }
    await db.update(studentEnrollments3).set({ curriculumType, cbcPathway }).where(
      (0, import_drizzle_orm16.and)(
        (0, import_drizzle_orm16.eq)(studentEnrollments3.schoolId, schoolId),
        ciLike(studentEnrollments3.gradeLevel, gradeLevel),
        ciLike(studentEnrollments3.className, className)
      )
    );
    await db.update(schools3).set({ gradeSetupDone: 1 }).where((0, import_drizzle_orm16.eq)(schools3.id, schoolId));
    res.status(201).json({
      config: saved,
      subjectsAddedCount: subsToCreate.length,
      message: `${gradeLevel} ${className} set to ${curriculumType}${cbcPathway ? ` (${pathwayObj?.name ?? cbcPathway})` : ""}.`
    });
  } catch (err) {
    sendServerError(res, "Save class curriculum config failed:", err);
  }
});
itRouter.delete("/setup/class-curricula/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid configuration ID." });
    const [deleted] = await deleteReturning(
      db,
      classCurriculumConfigs3,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(classCurriculumConfigs3.id, id), (0, import_drizzle_orm16.eq)(classCurriculumConfigs3.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: "Configuration not found." });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete class curriculum config failed:", err);
  }
});
itRouter.post("/setup/apply-zambian-preset", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const presetId = String(req.body?.presetId ?? "").trim();
    const defaultClassName = String(req.body?.defaultClassName ?? "A").trim() || "A";
    const pathwayId = String(req.body?.pathwayId ?? "").trim();
    const pack = CURRICULUM_PRESET_PACKS.find((p) => p.id === presetId);
    if (!pack) {
      return res.status(400).json({ error: "Unknown Zambian curriculum preset selected." });
    }
    const [existingGrades, existingSubjects, existingClasses] = await Promise.all([
      db.select().from(gradeLevels3).where((0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId)),
      db.select().from(subjects3).where((0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId)),
      db.select().from(classNames3).where((0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId))
    ]);
    const gradeSet = new Set(existingGrades.map((g) => g.gradeName.trim().toLowerCase()));
    const gradesAdded = [];
    for (const gName of pack.grades) {
      if (!gradeSet.has(gName.toLowerCase())) {
        gradeSet.add(gName.toLowerCase());
        await db.insert(gradeLevels3).values({
          schoolId,
          gradeName: gName,
          curriculumType: pack.curriculumType,
          educationStage: pack.stage
        });
        gradesAdded.push(gName);
      }
    }
    const classSet = new Set(existingClasses.map((c) => c.className.trim().toLowerCase()));
    if (!classSet.has(defaultClassName.toLowerCase())) {
      await db.insert(classNames3).values({ schoolId, className: defaultClassName });
    }
    const pathwayObj = pathwayId ? CBC_CAREER_PATHWAYS.find((p) => p.id === pathwayId) : void 0;
    const targetSubjects = pathwayObj ? [
      ...pathwayObj.compulsorySubjects.map((s) => ({
        subjectName: s.subjectName,
        shortName: s.shortName,
        curriculumType: "CBC",
        category: pathwayObj.name,
        levelBand: pack.stage
      }))
    ] : pack.subjects;
    const subSet = new Set(existingSubjects.map((s) => s.subjectName.trim().toLowerCase()));
    const subsAdded = [];
    for (const s of targetSubjects) {
      if (!subSet.has(s.subjectName.toLowerCase())) {
        subSet.add(s.subjectName.toLowerCase());
        await db.insert(subjects3).values({
          schoolId,
          subjectName: s.subjectName,
          shortName: s.shortName,
          curriculumType: s.curriculumType,
          category: s.category,
          levelBand: s.levelBand
        });
        subsAdded.push(s.subjectName);
      }
    }
    for (const gName of pack.grades) {
      const [existingCfg] = await db.select({ id: classCurriculumConfigs3.id }).from(classCurriculumConfigs3).where(
        (0, import_drizzle_orm16.and)(
          (0, import_drizzle_orm16.eq)(classCurriculumConfigs3.schoolId, schoolId),
          import_drizzle_orm16.sql`LOWER(${classCurriculumConfigs3.gradeLevel}) = LOWER(${gName})`,
          import_drizzle_orm16.sql`LOWER(${classCurriculumConfigs3.className}) = LOWER(${defaultClassName})`
        )
      ).limit(1);
      if (!existingCfg) {
        await db.insert(classCurriculumConfigs3).values({
          schoolId,
          gradeLevel: gName,
          className: defaultClassName,
          curriculumType: pack.curriculumType,
          educationStage: pack.stage,
          cbcPathway: pathwayObj?.id ?? null,
          selectedSubjectsJson: JSON.stringify(targetSubjects.map((t) => t.subjectName))
        });
      }
    }
    await db.update(schools3).set({ gradeSetupDone: 1 }).where((0, import_drizzle_orm16.eq)(schools3.id, schoolId));
    res.json({
      success: true,
      presetId: pack.id,
      gradesAdded,
      subjectsAdded: subsAdded,
      message: `Applied ${pack.label}: added ${gradesAdded.length} grade(s) and ${subsAdded.length} official Zambian curriculum subject(s).`
    });
  } catch (err) {
    sendServerError(res, "Apply Zambian curriculum preset failed:", err);
  }
});
itRouter.get("/teachers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [teacherRows, assignmentRows, subjectRows] = await Promise.all([
      db.select().from(teachers3).where((0, import_drizzle_orm16.eq)(teachers3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(teachers3.fullName)),
      db.select().from(teacherAssignments3).where((0, import_drizzle_orm16.eq)(teacherAssignments3.schoolId, schoolId)),
      db.select().from(subjects3).where((0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId))
    ]);
    const subMap = new Map(subjectRows.map((s) => [s.id, s]));
    const enriched = teacherRows.map((t) => {
      const myAssigns = assignmentRows.filter((a) => a.teacherId === t.id).map((a) => ({
        ...a,
        subjectName: subMap.get(a.subjectId)?.subjectName ?? "Unknown",
        shortName: subMap.get(a.subjectId)?.shortName ?? ""
      }));
      return {
        id: t.id,
        fullName: toUpperName(t.fullName),
        email: t.email,
        phoneNumber: t.phoneNumber,
        gender: t.gender,
        level: t.level,
        requiresReset: t.requiresReset,
        assignmentCount: myAssigns.length,
        assignments: myAssigns
      };
    });
    res.json({ teachers: enriched });
  } catch (err) {
    sendServerError(res, "Fetch IT teachers failed:", err);
  }
});
itRouter.post("/teachers", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const surname = toUpperName(req.body?.surname ?? "");
    const otherNames = toUpperName(req.body?.otherNames ?? "");
    const fullName = toUpperName(req.body?.fullName ?? `${surname} ${otherNames}`);
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "").trim();
    const level = String(req.body?.level ?? "secondary").trim();
    if (!fullName || !phoneNumber || !gender) {
      return res.status(400).json({ error: "Full name, phone number, and gender are required." });
    }
    const [dup] = await db.select({ id: teachers3.id }).from(teachers3).where(
      (0, import_drizzle_orm16.and)(
        (0, import_drizzle_orm16.eq)(teachers3.schoolId, schoolId),
        email ? (0, import_drizzle_orm16.or)((0, import_drizzle_orm16.eq)(teachers3.phoneNumber, phoneNumber), ciLike(teachers3.email, email)) : (0, import_drizzle_orm16.eq)(teachers3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dup) {
      return res.status(409).json({ error: "A teacher with this phone number or email already exists in this school." });
    }
    const passwordHash = await import_bcryptjs7.default.hash("123456", 10);
    const [created] = await insertReturning(db, teachers3, {
      schoolId,
      fullName,
      email,
      phoneNumber,
      gender,
      level,
      passwordHash,
      requiresReset: 1
    });
    res.status(201).json({
      teacher: created,
      message: "Teacher record added. Default password is set to 123456."
    });
  } catch (err) {
    sendServerError(res, "Create teacher failed:", err);
  }
});
itRouter.put("/teachers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid teacher ID." });
    const fullName = toUpperName(req.body?.fullName ?? "");
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const gender = String(req.body?.gender ?? "Male").trim() || "Male";
    const level = String(req.body?.level ?? "secondary").trim();
    const newPassword = String(req.body?.password ?? "");
    if (!fullName || !phoneNumber) {
      return res.status(400).json({ error: "Name and phone number are required." });
    }
    if (newPassword.trim() && newPassword.trim().length < 6) {
      return res.status(400).json({ error: "New password must be at least 6 characters." });
    }
    const updateData = {
      fullName,
      email,
      phoneNumber,
      gender,
      level
    };
    if (newPassword.trim()) {
      updateData.passwordHash = await import_bcryptjs7.default.hash(newPassword.trim(), 10);
    }
    const [updated] = await updateReturning(
      db,
      teachers3,
      updateData,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(teachers3.id, id), (0, import_drizzle_orm16.eq)(teachers3.schoolId, schoolId))
    );
    if (!updated) return res.status(404).json({ error: "Teacher not found in this school." });
    res.json({ teacher: updated });
  } catch (err) {
    sendServerError(res, "Update teacher failed:", err);
  }
});
itRouter.delete("/teachers/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid teacher ID." });
    const [deleted] = await deleteReturning(
      db,
      teachers3,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(teachers3.id, id), (0, import_drizzle_orm16.eq)(teachers3.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: "Teacher not found in this school." });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete teacher failed:", err);
  }
});
itRouter.get("/assignments", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [[school], teacherRows, gradeRows, classRows, subjectRows, assignRows] = await Promise.all([
      db.select({ schoolLevel: schools3.schoolLevel }).from(schools3).where((0, import_drizzle_orm16.eq)(schools3.id, schoolId)).limit(1),
      db.select().from(teachers3).where((0, import_drizzle_orm16.eq)(teachers3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(teachers3.fullName)),
      db.select().from(gradeLevels3).where((0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(gradeLevels3.gradeName)),
      db.select().from(classNames3).where((0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(classNames3.className)),
      db.select().from(subjects3).where((0, import_drizzle_orm16.eq)(subjects3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(subjects3.subjectName)),
      db.select().from(teacherAssignments3).where((0, import_drizzle_orm16.eq)(teacherAssignments3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.desc)(teacherAssignments3.createdAt))
    ]);
    const tMap = new Map(teacherRows.map((t) => [t.id, t]));
    const sMap = new Map(subjectRows.map((s) => [s.id, s.subjectName]));
    res.json({
      schoolLevel: school?.schoolLevel ?? "secondary",
      teachers: teacherRows.map((t) => ({
        ...t,
        fullName: toUpperName(t.fullName)
      })),
      grades: gradeRows,
      classes: classRows,
      subjects: subjectRows,
      assignments: assignRows.map((a) => ({
        ...a,
        teacherName: toUpperName(tMap.get(a.teacherId)?.fullName ?? "Unknown"),
        teacherLevel: tMap.get(a.teacherId)?.level ?? "secondary",
        subjectName: sMap.get(a.subjectId) ?? "Unknown"
      }))
    });
  } catch (err) {
    sendServerError(res, "Fetch assignments failed:", err);
  }
});
itRouter.post("/assignments", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = Number(req.body?.teacherId);
    const subjectId = Number(req.body?.subjectId);
    const gradeLevel = String(req.body?.gradeLevel ?? "").trim();
    const className = String(req.body?.className ?? "").trim();
    if (!teacherId || !subjectId || !gradeLevel || !className) {
      return res.status(400).json({ error: "Teacher, subject, grade level, and class are required." });
    }
    const [teacher] = await db.select().from(teachers3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(teachers3.id, teacherId), (0, import_drizzle_orm16.eq)(teachers3.schoolId, schoolId))).limit(1);
    if (!teacher) {
      return res.status(404).json({ error: "Selected teacher was not found in this school." });
    }
    const sectionError = validateTeacherGradeSection(teacher.level, gradeLevel);
    if (sectionError) {
      return res.status(400).json({ error: sectionError });
    }
    const [existing] = await db.select().from(teacherAssignments3).where(
      (0, import_drizzle_orm16.and)(
        (0, import_drizzle_orm16.eq)(teacherAssignments3.schoolId, schoolId),
        (0, import_drizzle_orm16.eq)(teacherAssignments3.teacherId, teacherId),
        (0, import_drizzle_orm16.eq)(teacherAssignments3.subjectId, subjectId),
        (0, import_drizzle_orm16.eq)(teacherAssignments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm16.eq)(teacherAssignments3.className, className)
      )
    ).limit(1);
    if (existing) {
      return res.status(409).json({ error: "This assignment already exists for the selected teacher." });
    }
    const [created] = await insertReturning(db, teacherAssignments3, {
      schoolId,
      teacherId,
      subjectId,
      gradeLevel,
      className
    });
    res.status(201).json({ assignment: created });
  } catch (err) {
    sendServerError(res, "Create assignment failed:", err);
  }
});
itRouter.delete("/assignments/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid assignment ID." });
    const [existing] = await db.select().from(teacherAssignments3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(teacherAssignments3.id, id), (0, import_drizzle_orm16.eq)(teacherAssignments3.schoolId, schoolId))).limit(1);
    if (!existing) {
      return res.status(404).json({ error: "Subject assignment not found." });
    }
    await db.delete(teacherAssignments3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(teacherAssignments3.id, id), (0, import_drizzle_orm16.eq)(teacherAssignments3.schoolId, schoolId)));
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete assignment failed:", err);
  }
});
itRouter.get("/students", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const previewYear = String(req.query.academicYear ?? "").trim() || String((/* @__PURE__ */ new Date()).getFullYear());
    await ensureSchoolStudentsHaveSystemIds(schoolId);
    const [studentRows, enrollmentRows, gradeRows, classRows, nextSystemId] = await Promise.all([
      db.select().from(students3).where((0, import_drizzle_orm16.eq)(students3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(students3.fullName)),
      db.select().from(studentEnrollments3).where((0, import_drizzle_orm16.eq)(studentEnrollments3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.desc)(studentEnrollments3.id)),
      db.select().from(gradeLevels3).where((0, import_drizzle_orm16.eq)(gradeLevels3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(gradeLevels3.gradeName)),
      db.select().from(classNames3).where((0, import_drizzle_orm16.eq)(classNames3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(classNames3.className)),
      previewNextStudentSystemIdForSchool(schoolId, previewYear)
    ]);
    const latestEnrollmentMap = /* @__PURE__ */ new Map();
    for (const enr of enrollmentRows) {
      if (!latestEnrollmentMap.has(enr.studentId)) {
        latestEnrollmentMap.set(enr.studentId, enr);
      }
    }
    const years = Array.from(new Set(enrollmentRows.map((e) => e.academicYear))).sort(
      (a, b) => b.localeCompare(a)
    );
    const list = studentRows.map((s) => {
      const enr = latestEnrollmentMap.get(s.id);
      return {
        ...s,
        fullName: toUpperName(s.fullName),
        enrollmentId: enr?.id ?? null,
        academicYear: enr?.academicYear ?? "",
        gradeLevel: enr?.gradeLevel ?? "",
        className: enr?.className ?? "",
        promotionStatus: enr?.promotionStatus ?? "Pending",
        verificationStatus: enr?.verificationStatus ?? "Verified"
      };
    });
    res.json({ students: list, grades: gradeRows, classes: classRows, years, nextSystemId });
  } catch (err) {
    sendServerError(res, "Fetch students failed:", err);
  }
});
itRouter.post("/students/enroll", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const result = await enrollSingleStudentForSchool({
      schoolId,
      fullName: String(req.body?.fullName ?? ""),
      gender: String(req.body?.gender ?? ""),
      dob: String(req.body?.dob ?? "").trim() || null,
      gradeLevel: String(req.body?.gradeLevel ?? ""),
      className: String(req.body?.className ?? ""),
      academicYear: String(req.body?.academicYear ?? (/* @__PURE__ */ new Date()).getFullYear())
    });
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, "Enroll student failed:", err);
  }
});
itRouter.post("/students/import", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const rawRows = Array.isArray(req.body?.rows) ? req.body.rows : [];
    const createdStudents = await importStudentsFromRowsForSchool(schoolId, rawRows);
    res.status(201).json({
      importedCount: createdStudents.length,
      students: createdStudents,
      message: `Successfully enrolled ${createdStudents.length} ${createdStudents.length === 1 ? "student" : "students"} and assigned System ID numbers.`
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({
        error: err.message,
        ...err.rowErrors ? { rowErrors: err.rowErrors } : {}
      });
    }
    sendServerError(res, "Bulk student Excel import failed:", err);
  }
});
itRouter.put("/students/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: "Invalid student ID." });
    const fullName = toUpperName(req.body?.fullName ?? "");
    const gender = String(req.body?.gender ?? "").trim();
    const dob = String(req.body?.dob ?? "").trim() || null;
    const gradeLevel = String(req.body?.gradeLevel ?? "").trim();
    const className = String(req.body?.className ?? "").trim();
    const academicYear = String(req.body?.academicYear ?? "").trim();
    if (!fullName || !gender) {
      return res.status(400).json({ error: "Student full name and gender are required." });
    }
    const [updatedStudent] = await updateReturning(
      db,
      students3,
      { fullName, gender, dob },
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(students3.id, studentId), (0, import_drizzle_orm16.eq)(students3.schoolId, schoolId))
    );
    if (!updatedStudent) {
      return res.status(404).json({ error: "Student not found in this school." });
    }
    if (gradeLevel && className && academicYear) {
      const [existingEnr] = await db.select().from(studentEnrollments3).where(
        (0, import_drizzle_orm16.and)(
          (0, import_drizzle_orm16.eq)(studentEnrollments3.studentId, studentId),
          (0, import_drizzle_orm16.eq)(studentEnrollments3.academicYear, academicYear),
          (0, import_drizzle_orm16.eq)(studentEnrollments3.schoolId, schoolId)
        )
      ).limit(1);
      if (existingEnr) {
        await db.update(studentEnrollments3).set({ gradeLevel, className }).where((0, import_drizzle_orm16.eq)(studentEnrollments3.id, existingEnr.id));
      } else {
        await db.insert(studentEnrollments3).values({
          studentId,
          schoolId,
          academicYear,
          gradeLevel,
          className,
          verificationStatus: "Verified"
        });
      }
    }
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Update student failed:", err);
  }
});
itRouter.post("/students/:id/promote", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: "Invalid student ID." });
    const nextGrade = String(req.body?.nextGrade ?? "").trim();
    const nextClass = String(req.body?.nextClass ?? "").trim();
    const nextYear = String(req.body?.nextYear ?? "").trim();
    const status = String(req.body?.status ?? "Promoted").trim();
    if (status !== "Graduated" && (!nextGrade || !nextClass || !nextYear)) {
      return res.status(400).json({ error: "Target grade, class, and academic year are required." });
    }
    const [studentRecord] = await db.select({ id: students3.id }).from(students3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(students3.id, studentId), (0, import_drizzle_orm16.eq)(students3.schoolId, schoolId))).limit(1);
    if (!studentRecord) {
      return res.status(404).json({ error: "Student not found in this school." });
    }
    const [latest] = await db.select().from(studentEnrollments3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(studentEnrollments3.studentId, studentId), (0, import_drizzle_orm16.eq)(studentEnrollments3.schoolId, schoolId))).orderBy((0, import_drizzle_orm16.desc)(studentEnrollments3.id)).limit(1);
    if (latest) {
      await db.update(studentEnrollments3).set({ promotionStatus: status }).where((0, import_drizzle_orm16.eq)(studentEnrollments3.id, latest.id));
    }
    await db.update(students3).set({ status: status === "Graduated" ? "graduated" : "active" }).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(students3.id, studentId), (0, import_drizzle_orm16.eq)(students3.schoolId, schoolId)));
    if (status !== "Graduated") {
      const [dup] = await db.select().from(studentEnrollments3).where(
        (0, import_drizzle_orm16.and)(
          (0, import_drizzle_orm16.eq)(studentEnrollments3.studentId, studentId),
          (0, import_drizzle_orm16.eq)(studentEnrollments3.academicYear, nextYear),
          (0, import_drizzle_orm16.eq)(studentEnrollments3.schoolId, schoolId)
        )
      ).limit(1);
      if (!dup) {
        await db.insert(studentEnrollments3).values({
          studentId,
          schoolId,
          academicYear: nextYear,
          gradeLevel: nextGrade,
          className: nextClass,
          promotionStatus: "Pending",
          verificationStatus: "Verified"
        });
      }
    }
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Promote student failed:", err);
  }
});
itRouter.delete("/students/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const studentId = parsePositiveInt(req.params.id);
    if (!studentId) return res.status(400).json({ error: "Invalid student ID." });
    const [deleted] = await deleteReturning(
      db,
      students3,
      (0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(students3.id, studentId), (0, import_drizzle_orm16.eq)(students3.schoolId, schoolId))
    );
    if (!deleted) return res.status(404).json({ error: "Student not found in this school." });
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Delete student failed:", err);
  }
});
itRouter.get("/parents", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [parentRows, linkRows, studentRows] = await Promise.all([
      db.select().from(parents3).where((0, import_drizzle_orm16.eq)(parents3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(parents3.fullName)),
      db.select().from(parentStudents3).where((0, import_drizzle_orm16.eq)(parentStudents3.schoolId, schoolId)),
      db.select().from(students3).where((0, import_drizzle_orm16.eq)(students3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(students3.fullName))
    ]);
    const studentMap = new Map(
      studentRows.map((s) => [s.id, { ...s, fullName: toUpperName(s.fullName) }])
    );
    res.json({
      parents: parentRows.map((p) => ({
        id: p.id,
        fullName: p.fullName,
        phoneNumber: p.phoneNumber,
        email: p.email,
        relationship: p.relationship,
        children: linkRows.filter((l) => l.parentId === p.id).map((l) => studentMap.get(l.studentId)).filter(Boolean)
      })),
      students: studentRows.map((s) => ({ ...s, fullName: toUpperName(s.fullName) }))
    });
  } catch (err) {
    sendServerError(res, "Fetch parents failed:", err);
  }
});
itRouter.post("/parents", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const fullName = String(req.body?.fullName ?? "").trim();
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const email = String(req.body?.email ?? "").trim() || null;
    const relationship = String(req.body?.relationship ?? "Parent/Guardian").trim();
    const studentId = Number(req.body?.studentId || 0);
    if (!fullName || !phoneNumber) {
      return res.status(400).json({ error: "Parent full name and phone number are required." });
    }
    const [dupParent] = await db.select({ id: parents3.id }).from(parents3).where(
      (0, import_drizzle_orm16.and)(
        (0, import_drizzle_orm16.eq)(parents3.schoolId, schoolId),
        email ? (0, import_drizzle_orm16.or)((0, import_drizzle_orm16.eq)(parents3.phoneNumber, phoneNumber), ciLike(parents3.email, email)) : (0, import_drizzle_orm16.eq)(parents3.phoneNumber, phoneNumber)
      )
    ).limit(1);
    if (dupParent) {
      return res.status(409).json({ error: "A parent/guardian with this phone number or email already exists." });
    }
    if (studentId > 0) {
      const [validChild] = await db.select({ id: students3.id }).from(students3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(students3.id, studentId), (0, import_drizzle_orm16.eq)(students3.schoolId, schoolId))).limit(1);
      if (!validChild) {
        return res.status(404).json({ error: "Selected student was not found in this school." });
      }
    }
    const passwordHash = await import_bcryptjs7.default.hash("123456", 10);
    const [created] = await insertReturning(db, parents3, {
      schoolId,
      fullName,
      phoneNumber,
      email,
      relationship,
      passwordHash
    });
    if (studentId > 0) {
      await db.insert(parentStudents3).values({ schoolId, parentId: created.id, studentId });
    }
    res.status(201).json({
      parent: created,
      message: "Parent/guardian registered with default password 123456."
    });
  } catch (err) {
    sendServerError(res, "Register parent failed:", err);
  }
});
itRouter.post("/parents/:id/link-student", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const parentId = parsePositiveInt(req.params.id);
    const studentId = parsePositiveInt(req.body?.studentId);
    if (!parentId || !studentId) {
      return res.status(400).json({ error: "Valid parent and student IDs are required." });
    }
    const [existing] = await db.select().from(parentStudents3).where(
      (0, import_drizzle_orm16.and)(
        (0, import_drizzle_orm16.eq)(parentStudents3.schoolId, schoolId),
        (0, import_drizzle_orm16.eq)(parentStudents3.parentId, parentId),
        (0, import_drizzle_orm16.eq)(parentStudents3.studentId, studentId)
      )
    ).limit(1);
    if (!existing) {
      await db.insert(parentStudents3).values({ schoolId, parentId, studentId });
    }
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Link parent student failed:", err);
  }
});
itRouter.get("/reports/filters", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const enrRows = await db.select().from(studentEnrollments3).where((0, import_drizzle_orm16.eq)(studentEnrollments3.schoolId, schoolId));
    const filteredEnr = enrRows.filter((e) => e.gradeLevel.trim() !== "77");
    const years = Array.from(new Set(filteredEnr.map((e) => e.academicYear))).sort(
      (a, b) => b.localeCompare(a)
    );
    const grades = Array.from(new Set(filteredEnr.map((e) => e.gradeLevel))).sort(
      compareZambianGrades
    );
    const classesByGrade = {};
    for (const e of filteredEnr) {
      if (!classesByGrade[e.gradeLevel]) classesByGrade[e.gradeLevel] = [];
      if (!classesByGrade[e.gradeLevel].includes(e.className)) {
        classesByGrade[e.gradeLevel].push(e.className);
      }
    }
    for (const k of Object.keys(classesByGrade)) classesByGrade[k].sort();
    res.json({ years, grades, classesByGrade });
  } catch (err) {
    sendServerError(res, "Report filters failed:", err);
  }
});
itRouter.get("/reports/reportcards", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const academicYear = String(req.query.academicYear ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const gradeLevel = String(req.query.gradeLevel ?? "");
    const className = String(req.query.className ?? "");
    if (!gradeLevel || !className) {
      return res.status(400).json({ error: "Grade level and class are required." });
    }
    const data = await buildClassAcademicData(schoolId, academicYear, term, gradeLevel, className);
    res.json({ ...data, academicYear, term, gradeLevel, className });
  } catch (err) {
    sendServerError(res, "Report cards generation failed:", err);
  }
});
itRouter.get("/reports/scoresheets", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const academicYear = String(req.query.academicYear ?? "2026");
    const term = String(req.query.term ?? "Term 1");
    const gradeLevel = String(req.query.gradeLevel ?? "");
    const className = String(req.query.className ?? "");
    if (!gradeLevel || !className) {
      return res.status(400).json({ error: "Grade level and class are required." });
    }
    const data = await buildClassAcademicData(schoolId, academicYear, term, gradeLevel, className);
    res.json({ ...data, academicYear, term, gradeLevel, className });
  } catch (err) {
    sendServerError(res, "Score sheet generation failed:", err);
  }
});
itRouter.get("/reports/analysis", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const academicYear = String(req.query.academicYear ?? "2026");
    const term = String(req.query.term ?? "");
    const gradeLevel = String(req.query.gradeLevel ?? "");
    const className = String(req.query.className ?? "");
    const assessmentType = String(req.query.assessmentType ?? "End of Term Test");
    if (!gradeLevel) {
      return res.status(400).json({ error: "Grade level is required." });
    }
    const report = await buildClassPerformanceAnalysis({
      schoolId,
      academicYear,
      term,
      gradeLevel,
      className,
      assessmentType
    });
    res.json(report);
  } catch (err) {
    sendServerError(res, "Performance analysis failed:", err);
  }
});
async function getCallerSchoolItRole(schoolId, entityId) {
  if (!entityId) return "assistant";
  const [row] = await db.select({ roleType: schoolIt3.roleType }).from(schoolIt3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, entityId), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId))).limit(1);
  return row?.roleType === "assistant" ? "assistant" : "primary";
}
itRouter.get("/assistants", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const currentOfficerId = req.dbUser.linkedEntityId ?? null;
    const rows = await db.select({
      id: schoolIt3.id,
      schoolId: schoolIt3.schoolId,
      fullName: schoolIt3.fullName,
      email: schoolIt3.email,
      phoneNumber: schoolIt3.phoneNumber,
      gender: schoolIt3.gender,
      roleType: schoolIt3.roleType,
      isActive: schoolIt3.isActive,
      requiresReset: schoolIt3.requiresReset,
      forcePasswordChange: schoolIt3.forcePasswordChange,
      createdAt: schoolIt3.createdAt
    }).from(schoolIt3).where((0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId)).orderBy((0, import_drizzle_orm16.asc)(schoolIt3.roleType), (0, import_drizzle_orm16.asc)(schoolIt3.fullName));
    const me = rows.find((r) => r.id === currentOfficerId);
    res.json({
      currentOfficerId,
      currentOfficerRoleType: me?.roleType === "assistant" ? "assistant" : "primary",
      officers: rows.map((r) => ({
        ...r,
        fullName: toUpperName(r.fullName),
        requiresReset: r.requiresReset || r.forcePasswordChange
      }))
    });
  } catch (err) {
    sendServerError(res, "Fetch School IT team failed:", err);
  }
});
itRouter.post("/assistants", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== "primary") {
      return res.status(403).json({
        error: "Only a Senior School IT Officer or Headteacher can register an Assistant IT Officer."
      });
    }
    const officer = await createSchoolItAccount({
      schoolId,
      fullName: String(req.body?.fullName ?? ""),
      phoneNumber: String(req.body?.phoneNumber ?? ""),
      email: String(req.body?.email ?? "").trim() || null,
      gender: String(req.body?.gender ?? "Male"),
      roleType: "assistant",
      password: String(req.body?.password ?? "")
    });
    res.status(201).json({
      officer,
      message: `Assistant IT "${officer.fullName}" added. Default password is ${req.body?.password ? "as configured" : "123456"} (password change enforced on first login).`
    });
  } catch (err) {
    if (err instanceof ServiceValidationError) {
      return res.status(err.status).json({ error: err.message });
    }
    sendServerError(res, "Create Assistant IT failed:", err);
  }
});
itRouter.patch("/assistants/:id/status", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== "primary") {
      return res.status(403).json({
        error: "Only a Senior School IT Officer or Headteacher can change Assistant IT status."
      });
    }
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid officer ID is required." });
    if (id === req.dbUser?.linkedEntityId) {
      return res.status(400).json({ error: "You cannot deactivate your own active account." });
    }
    const [target] = await db.select().from(schoolIt3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, id), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId))).limit(1);
    if (!target) return res.status(404).json({ error: "Assistant IT account not found." });
    if (target.roleType !== "assistant") {
      return res.status(403).json({ error: "Only Assistant IT accounts can be toggled here." });
    }
    const nextActive = target.isActive === 1 ? 0 : 1;
    await db.update(schoolIt3).set({ isActive: nextActive }).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, id), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId)));
    if (nextActive === 0) {
      await revokeSchoolItSession(id);
    }
    res.json({
      success: true,
      isActive: nextActive,
      message: `${target.fullName} is now ${nextActive === 1 ? "Active" : "Inactive"}.`
    });
  } catch (err) {
    sendServerError(res, "Toggle Assistant IT status failed:", err);
  }
});
itRouter.post("/assistants/:id/reset-password", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== "primary") {
      return res.status(403).json({
        error: "Only a Senior School IT Officer or Headteacher can reset Assistant IT passwords."
      });
    }
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid officer ID is required." });
    const [target] = await db.select().from(schoolIt3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, id), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId))).limit(1);
    if (!target || target.roleType !== "assistant") {
      return res.status(404).json({ error: "Assistant IT account not found in your school." });
    }
    const hash = await import_bcryptjs7.default.hash("123456", 10);
    await db.update(schoolIt3).set({ passwordHash: hash, requiresReset: 1, forcePasswordChange: 1 }).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, id), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId)));
    res.json({ success: true, message: `Reset ${target.fullName}'s password to 123456.` });
  } catch (err) {
    sendServerError(res, "Reset Assistant IT password failed:", err);
  }
});
itRouter.delete("/assistants/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const callerRole = await getCallerSchoolItRole(schoolId, req.dbUser?.linkedEntityId);
    if (callerRole !== "primary") {
      return res.status(403).json({
        error: "Only a Senior School IT Officer or Headteacher can remove an Assistant IT account."
      });
    }
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid officer ID is required." });
    if (id === req.dbUser?.linkedEntityId) {
      return res.status(400).json({ error: "You cannot delete your own active account." });
    }
    const [target] = await db.select().from(schoolIt3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, id), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId))).limit(1);
    if (!target || target.roleType !== "assistant") {
      return res.status(404).json({ error: "Assistant IT account not found in your school." });
    }
    await revokeSchoolItSession(id);
    await db.delete(schoolIt3).where((0, import_drizzle_orm16.and)((0, import_drizzle_orm16.eq)(schoolIt3.id, id), (0, import_drizzle_orm16.eq)(schoolIt3.schoolId, schoolId)));
    res.json({ success: true, message: `Removed Assistant IT ${target.fullName}.` });
  } catch (err) {
    sendServerError(res, "Delete Assistant School IT failed:", err);
  }
});
itRouter.get("/reports/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "school_it")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm16.eq)(schools3.id, schoolId)).limit(1);
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: school?.schoolName || "School Cohort",
      schoolIds: [schoolId],
      academicYear: String(req.query.academicYear ?? "").trim() || void 0,
      gradeLevel: String(req.query.gradeLevel ?? "").trim() || void 0,
      assessmentType: String(req.query.assessmentType ?? "Consolidated").trim()
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "School IT result comparison failed:", err);
  }
});

// src/routes/parentRoutes.ts
var import_drizzle_orm17 = require("drizzle-orm");
var import_express7 = require("express");
var parentRouter = (0, import_express7.Router)();
parentRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "parent")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const parentId = req.dbUser.linkedEntityId;
    const [parent] = await db.select().from(parents3).where((0, import_drizzle_orm17.and)((0, import_drizzle_orm17.eq)(parents3.id, parentId), (0, import_drizzle_orm17.eq)(parents3.schoolId, schoolId))).limit(1);
    if (!parent) return res.status(404).json({ error: "Parent profile not found." });
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm17.eq)(schools3.id, schoolId)).limit(1);
    const links = await db.select().from(parentStudents3).where((0, import_drizzle_orm17.and)((0, import_drizzle_orm17.eq)(parentStudents3.parentId, parentId), (0, import_drizzle_orm17.eq)(parentStudents3.schoolId, schoolId)));
    const childIds = links.map((l) => l.studentId);
    const childrenRows = childIds.length > 0 ? await db.select().from(students3).where((0, import_drizzle_orm17.inArray)(students3.id, childIds)) : [];
    const enrollments = childIds.length > 0 ? await db.select().from(studentEnrollments3).where((0, import_drizzle_orm17.inArray)(studentEnrollments3.studentId, childIds)).orderBy((0, import_drizzle_orm17.desc)(studentEnrollments3.academicYear)) : [];
    const requestedStudentId = Number(req.query.studentId || 0);
    const selectedStudentId = childrenRows.some((c) => c.id === requestedStudentId) ? requestedStudentId : childrenRows[0]?.id ?? 0;
    const selectedTerm = String(req.query.term ?? "Term 1").trim();
    const childEnrollments = enrollments.filter((e) => e.studentId === selectedStudentId);
    const availableYears = Array.from(
      new Set(childEnrollments.map((e) => e.academicYear))
    ).sort((a, b) => b.localeCompare(a));
    const requestedYear = String(req.query.academicYear ?? "").trim();
    const activeEnrollment = (requestedYear ? childEnrollments.find((e) => e.academicYear === requestedYear) : void 0) ?? childEnrollments[0];
    let reportCard = null;
    if (activeEnrollment && selectedStudentId) {
      const classData = await buildClassAcademicData(
        schoolId,
        activeEnrollment.academicYear,
        selectedTerm,
        activeEnrollment.gradeLevel,
        activeEnrollment.className
      );
      const childReport = classData.studentReports.find(
        (r) => r.studentId === selectedStudentId
      );
      if (childReport) {
        reportCard = {
          ...childReport,
          school: classData.school,
          term: selectedTerm
        };
      }
    }
    res.json({
      parent: {
        id: parent.id,
        fullName: parent.fullName,
        phoneNumber: parent.phoneNumber,
        email: parent.email,
        relationship: parent.relationship
      },
      school,
      children: childrenRows.map((c) => {
        const latest = enrollments.find((e) => e.studentId === c.id);
        return {
          ...c,
          fullName: toUpperName(c.fullName),
          gradeLevel: latest?.gradeLevel ?? "",
          className: latest?.className ?? "",
          academicYear: latest?.academicYear ?? ""
        };
      }),
      enrollments: childEnrollments,
      availableYears,
      activeYear: activeEnrollment?.academicYear ?? requestedYear ?? "2026",
      reportCard
    });
  } catch (err) {
    sendServerError(res, "Parent dashboard failed:", err);
  }
});
parentRouter.post("/link-child", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "parent")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const parentId = req.dbUser.linkedEntityId;
    const studentIdNumber = String(req.body?.studentIdNumber ?? "").trim();
    if (!studentIdNumber) {
      return res.status(400).json({ error: "Student ID number is required." });
    }
    const [student] = await db.select().from(students3).where(
      (0, import_drizzle_orm17.and)(
        (0, import_drizzle_orm17.eq)(students3.schoolId, schoolId),
        ciLike(students3.studentIdNumber, studentIdNumber)
      )
    ).limit(1);
    if (!student) {
      return res.status(404).json({ error: "No student found with that ID number in your school." });
    }
    const [existing] = await db.select().from(parentStudents3).where(
      (0, import_drizzle_orm17.and)(
        (0, import_drizzle_orm17.eq)(parentStudents3.schoolId, schoolId),
        (0, import_drizzle_orm17.eq)(parentStudents3.parentId, parentId),
        (0, import_drizzle_orm17.eq)(parentStudents3.studentId, student.id)
      )
    ).limit(1);
    if (!existing) {
      await db.insert(parentStudents3).values({ schoolId, parentId, studentId: student.id });
    }
    res.json({
      success: true,
      student: {
        ...student,
        fullName: toUpperName(student.fullName)
      }
    });
  } catch (err) {
    sendServerError(res, "Link child failed:", err);
  }
});
parentRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "parent")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const parentId = req.dbUser.linkedEntityId;
    const links = await db.select().from(parentStudents3).where((0, import_drizzle_orm17.and)((0, import_drizzle_orm17.eq)(parentStudents3.parentId, parentId), (0, import_drizzle_orm17.eq)(parentStudents3.schoolId, schoolId)));
    const childIds = links.map((l) => l.studentId);
    const requestedChildId = parsePositiveInt(req.query.studentId);
    const selectedStudentId = requestedChildId && childIds.includes(requestedChildId) ? requestedChildId : childIds[0] ?? null;
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm17.eq)(schools3.id, schoolId)).limit(1);
    const childEnr = selectedStudentId ? await db.select().from(studentEnrollments3).where(
      (0, import_drizzle_orm17.and)(
        (0, import_drizzle_orm17.eq)(studentEnrollments3.studentId, selectedStudentId),
        (0, import_drizzle_orm17.eq)(studentEnrollments3.schoolId, schoolId)
      )
    ).orderBy((0, import_drizzle_orm17.desc)(studentEnrollments3.academicYear)) : [];
    const academicYear = String(req.query.academicYear ?? "").trim() || childEnr[0]?.academicYear || void 0;
    const gradeLevel = String(req.query.gradeLevel ?? "").trim() || childEnr[0]?.gradeLevel || void 0;
    const assessmentType = String(req.query.assessmentType ?? "Consolidated").trim();
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: school?.schoolName || "Child School Cohort",
      schoolIds: [schoolId],
      studentId: selectedStudentId,
      academicYear,
      gradeLevel,
      assessmentType
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "Parent result comparison failed:", err);
  }
});

// src/routes/peoRoutes.ts
var import_drizzle_orm18 = require("drizzle-orm");
var import_express8 = require("express");
var peoRouter = (0, import_express8.Router)();
var r12 = roundToOneDecimal;
async function resolvePeoScope(req) {
  const officerId = req.dbUser?.linkedEntityId;
  if (!officerId) return null;
  const [officer] = await db.select().from(peoOfficers3).where((0, import_drizzle_orm18.and)((0, import_drizzle_orm18.eq)(peoOfficers3.id, officerId), (0, import_drizzle_orm18.eq)(peoOfficers3.isActive, 1))).limit(1);
  if (!officer) return null;
  const effectiveProvince = officer.province.trim();
  if (!effectiveProvince || effectiveProvince.toLowerCase() === "all provinces") {
    return null;
  }
  const [allSchools, allDebs] = await Promise.all([
    db.select().from(schools3).where((0, import_drizzle_orm18.and)((0, import_drizzle_orm18.eq)(schools3.isDeleted, 0), (0, import_drizzle_orm18.eq)(schools3.isDemo, officer.isDemo))).orderBy((0, import_drizzle_orm18.asc)(schools3.schoolName)),
    db.select().from(debsOfficers3).where((0, import_drizzle_orm18.and)((0, import_drizzle_orm18.eq)(debsOfficers3.isDemo, officer.isDemo), (0, import_drizzle_orm18.eq)(debsOfficers3.isActive, 1))).orderBy((0, import_drizzle_orm18.asc)(debsOfficers3.district))
  ]);
  const scopedSchools = allSchools.filter(
    (s) => (s.province || "").trim().toLowerCase() === effectiveProvince.toLowerCase()
  );
  const scopedDebs = allDebs.filter(
    (d) => (d.province || "").trim().toLowerCase() === effectiveProvince.toLowerCase()
  );
  const districtSet = /* @__PURE__ */ new Set();
  for (const s of scopedSchools) {
    if (s.district?.trim()) districtSet.add(s.district.trim());
  }
  for (const d of scopedDebs) {
    if (d.district?.trim() && d.district.trim().toLowerCase() !== "all districts") {
      districtSet.add(d.district.trim());
    }
  }
  return {
    officer,
    effectiveProvince,
    schools: scopedSchools,
    districts: Array.from(districtSet).sort(),
    debsList: scopedDebs
  };
}
async function getProvinceFilterOptions(scopedSchools) {
  const schoolIds = scopedSchools.map((s) => s.id);
  if (schoolIds.length === 0) {
    return {
      years: ["2026"],
      grades: [],
      periods: [{ academicYear: "2026", term: "Term 1" }]
    };
  }
  const [scopedEnr, scopedMarks] = await Promise.all([
    db.select({
      academicYear: studentEnrollments3.academicYear,
      gradeLevel: studentEnrollments3.gradeLevel
    }).from(studentEnrollments3).where((0, import_drizzle_orm18.inArray)(studentEnrollments3.schoolId, schoolIds)),
    db.select({
      academicYear: marks3.academicYear,
      term: marks3.term
    }).from(marks3).where((0, import_drizzle_orm18.inArray)(marks3.schoolId, schoolIds))
  ]);
  const years = Array.from(
    /* @__PURE__ */ new Set([...scopedEnr.map((e) => e.academicYear), ...scopedMarks.map((m) => m.academicYear)])
  ).sort((a, b) => b.localeCompare(a));
  const grades = Array.from(new Set(scopedEnr.map((e) => e.gradeLevel))).sort(
    compareZambianGrades
  );
  const periodKeys = Array.from(
    new Set(scopedMarks.map((m) => `${m.academicYear}|${m.term}`))
  ).sort();
  return {
    years: years.length ? years : ["2026"],
    grades,
    periods: periodKeys.length ? periodKeys.map((k) => {
      const [academicYear, term] = k.split("|");
      return { academicYear, term };
    }) : [{ academicYear: "2026", term: "Term 1" }]
  };
}
async function computeProvinceMetrics(scopedSchools, academicYear, term, assessmentType, gradeLevelFilter) {
  const results = await Promise.all(
    scopedSchools.map(
      (s) => computeSchoolPeriodMetrics({
        schoolId: s.id,
        academicYear,
        term,
        assessmentType,
        gradeLevelFilter
      })
    )
  );
  return results.filter((r) => r !== null);
}
function summarizeGenderDisparity(schoolMetrics) {
  const boysEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
  const girlsEnrolled = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
  const boysSat = schoolMetrics.reduce((s, m) => s + m.maleSat, 0);
  const girlsSat = schoolMetrics.reduce((s, m) => s + m.femaleSat, 0);
  const boysPassed = schoolMetrics.reduce((s, m) => s + m.malePassed, 0);
  const girlsPassed = schoolMetrics.reduce((s, m) => s + m.femalePassed, 0);
  const boysQuality = schoolMetrics.reduce((s, m) => s + m.maleQuality, 0);
  const girlsQuality = schoolMetrics.reduce((s, m) => s + m.femaleQuality, 0);
  const boysScoreSum = schoolMetrics.reduce((s, m) => s + m.maleScoreSum, 0);
  const girlsScoreSum = schoolMetrics.reduce((s, m) => s + m.femaleScoreSum, 0);
  const boysAbsentCount = schoolMetrics.reduce((s, m) => s + m.absentM, 0);
  const girlsAbsentCount = schoolMetrics.reduce((s, m) => s + m.absentF, 0);
  const boysPassRate = boysSat > 0 ? r12(boysPassed / boysSat * 100) : 0;
  const girlsPassRate = girlsSat > 0 ? r12(girlsPassed / girlsSat * 100) : 0;
  const boysQualityRate = boysSat > 0 ? r12(boysQuality / boysSat * 100) : 0;
  const girlsQualityRate = girlsSat > 0 ? r12(girlsQuality / girlsSat * 100) : 0;
  return {
    boysEnrolled,
    girlsEnrolled,
    boysSat,
    girlsSat,
    boysPassRate,
    girlsPassRate,
    passGap: r12(girlsPassRate - boysPassRate),
    boysQualityRate,
    girlsQualityRate,
    qualityGap: r12(girlsQualityRate - boysQualityRate),
    boysMeanScore: boysSat > 0 ? r12(boysScoreSum / boysSat) : 0,
    girlsMeanScore: girlsSat > 0 ? r12(girlsScoreSum / girlsSat) : 0,
    boysAbsentCount,
    girlsAbsentCount,
    boysAbsentRate: boysSat + boysAbsentCount > 0 ? r12(boysAbsentCount / (boysSat + boysAbsentCount) * 100) : 0,
    girlsAbsentRate: girlsSat + girlsAbsentCount > 0 ? r12(girlsAbsentCount / (girlsSat + girlsAbsentCount) * 100) : 0,
    absentGap: r12(
      (girlsSat + girlsAbsentCount > 0 ? r12(girlsAbsentCount / (girlsSat + girlsAbsentCount) * 100) : 0) - (boysSat + boysAbsentCount > 0 ? r12(boysAbsentCount / (boysSat + boysAbsentCount) * 100) : 0)
    )
  };
}
function buildDistrictLeagueTable(districts, scopedSchools, schoolMetrics) {
  const items = districts.map((dist) => {
    const distSchools = scopedSchools.filter(
      (s) => (s.district || "").trim().toLowerCase() === dist.toLowerCase()
    );
    const distMetrics = schoolMetrics.filter(
      (m) => (m.school.district || "").trim().toLowerCase() === dist.toLowerCase()
    );
    const enrolledM = distMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const enrolledF = distMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const satEntries = distMetrics.reduce((s, m) => s + m.satEntries, 0);
    const absentEntries = distMetrics.reduce((s, m) => s + m.absentEntries, 0);
    const boysSat = distMetrics.reduce((s, m) => s + m.maleSat, 0);
    const girlsSat = distMetrics.reduce((s, m) => s + m.femaleSat, 0);
    const boysPassed = distMetrics.reduce((s, m) => s + m.malePassed, 0);
    const girlsPassed = distMetrics.reduce((s, m) => s + m.femalePassed, 0);
    const overallPassRate = satEntries > 0 ? r12(distMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries / 100, 0) / satEntries * 100) : 0;
    const qualityPassRate = satEntries > 0 ? r12(distMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries / 100, 0) / satEntries * 100) : 0;
    const meanScore = satEntries > 0 ? r12(distMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0) / satEntries) : 0;
    const boysPassRate = boysSat > 0 ? r12(boysPassed / boysSat * 100) : 0;
    const girlsPassRate = girlsSat > 0 ? r12(girlsPassed / girlsSat * 100) : 0;
    const absentRate = satEntries + absentEntries > 0 ? r12(absentEntries / (satEntries + absentEntries) * 100) : 0;
    const allCov = distMetrics.flatMap((m) => m.assessmentCoverage);
    const recTotal = allCov.reduce((s, c) => s + c.recordedMarks, 0);
    const expTotal = allCov.reduce((s, c) => s + c.expectedMarks, 0);
    const assessmentCompletionRate = expTotal > 0 ? Math.min(100, r12(recTotal / expTotal * 100)) : 0;
    const poorSubjectsCount = distMetrics.reduce((s, m) => s + m.poorSubjectsCount, 0);
    const priorityLevel = satEntries === 0 || overallPassRate < 50 || absentRate >= 10 ? "Priority Intervention" : overallPassRate >= 70 && absentRate < 5 ? "Strong" : "Monitor";
    return {
      rank: 0,
      district: dist,
      schoolsCount: distSchools.length,
      activeSchoolsCount: distSchools.filter((s) => s.isSuspended === 0).length,
      suspendedSchoolsCount: distSchools.filter((s) => s.isSuspended === 1).length,
      teachersCount: distMetrics.reduce((s, m) => s + m.teachersCount, 0),
      enrolledM,
      enrolledF,
      enrolledTotal: enrolledM + enrolledF,
      satEntries,
      absentEntries,
      absentRate,
      boysSat,
      girlsSat,
      boysPassRate,
      girlsPassRate,
      genderParityGap: r12(girlsPassRate - boysPassRate),
      qualityPassRate,
      overallPassRate,
      meanScore,
      assessmentCompletionRate,
      poorSubjectsCount,
      priorityLevel
    };
  });
  items.sort((a, b) => b.overallPassRate - a.overallPassRate || b.meanScore - a.meanScore);
  return items.map((item, idx) => ({ ...item, rank: idx + 1 }));
}
peoRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const assessmentType = String(req.query.assessmentType ?? "Consolidated").trim();
    const districtFilter = String(req.query.district ?? "").trim();
    const activeSchools = districtFilter ? scope.schools.filter(
      (s) => (s.district || "").trim().toLowerCase() === districtFilter.toLowerCase()
    ) : scope.schools;
    const [filterOptions, schoolMetrics, directives, followups, comparisonPreview] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(activeSchools, academicYear, term, assessmentType),
      db.select().from(peoDirectives3).where((0, import_drizzle_orm18.eq)(peoDirectives3.province, scope.effectiveProvince)).orderBy((0, import_drizzle_orm18.desc)(peoDirectives3.createdAt)),
      scope.schools.length > 0 ? db.select().from(debsFollowups3).where((0, import_drizzle_orm18.inArray)(debsFollowups3.schoolId, scope.schools.map((s) => s.id))).orderBy((0, import_drizzle_orm18.desc)(debsFollowups3.createdAt)) : Promise.resolve([]),
      buildResultComparisonAnalysis({
        scopeLabel: `${scope.effectiveProvince} Province`,
        schoolIds: activeSchools.map((s) => s.id),
        academicYear,
        assessmentType
      })
    ]);
    const enrolledM = schoolMetrics.reduce((s, m) => s + m.enrolledM, 0);
    const enrolledF = schoolMetrics.reduce((s, m) => s + m.enrolledF, 0);
    const satEntries = schoolMetrics.reduce((s, m) => s + m.satEntries, 0);
    const absentEntries = schoolMetrics.reduce((s, m) => s + m.absentEntries, 0);
    const overallPassRate = satEntries > 0 ? r12(schoolMetrics.reduce((s, m) => s + m.overallPassRate * m.satEntries / 100, 0) / satEntries * 100) : 0;
    const qualityPassRate = satEntries > 0 ? r12(schoolMetrics.reduce((s, m) => s + m.qualityPassRate * m.satEntries / 100, 0) / satEntries * 100) : 0;
    const meanScore = satEntries > 0 ? r12(schoolMetrics.reduce((s, m) => s + m.meanScore * m.satEntries, 0) / satEntries) : 0;
    const allCov = schoolMetrics.flatMap((m) => m.assessmentCoverage);
    const totalRec = allCov.reduce((s, c) => s + c.recordedMarks, 0);
    const totalExp = allCov.reduce((s, c) => s + c.expectedMarks, 0);
    const assessmentCompletionRate = totalExp > 0 ? Math.min(100, r12(totalRec / totalExp * 100)) : 0;
    const primaryGradeSummaries = schoolMetrics.flatMap(
      (m) => m.gradeSummaries.filter((g) => g.isPrimary)
    );
    const secondaryGradeSummaries = schoolMetrics.flatMap(
      (m) => m.gradeSummaries.filter((g) => !g.isPrimary)
    );
    const aggSection = (items) => {
      const eM = items.reduce((s, g) => s + g.enrolledM, 0);
      const eF = items.reduce((s, g) => s + g.enrolledF, 0);
      const sat = items.reduce((s, g) => s + g.satEntries, 0);
      const abs = items.reduce((s, g) => s + g.absentEntries, 0);
      const passedWeighted = items.reduce((s, g) => s + g.overallPassRate * g.satEntries / 100, 0);
      const meanWeighted = items.reduce((s, g) => s + g.meanScore * g.satEntries, 0);
      return {
        enrolledM: eM,
        enrolledF: eF,
        enrolledTotal: eM + eF,
        satEntries: sat,
        absentEntries: abs,
        overallPassRate: sat > 0 ? r12(passedWeighted / sat * 100) : 0,
        meanScore: sat > 0 ? r12(meanWeighted / sat) : 0
      };
    };
    const genderDisparity = summarizeGenderDisparity(schoolMetrics);
    const yearlyYears = filterOptions.years.slice(0, 3).sort((a, b) => a.localeCompare(b));
    const genderDisparityByYear = await Promise.all(
      yearlyYears.map(async (yr) => {
        const preferredTerm = yr === academicYear ? term : yr === "2025" ? "Term 3" : "Term 1";
        const yrMetrics = await computeProvinceMetrics(activeSchools, yr, preferredTerm, assessmentType);
        return {
          academicYear: yr,
          term: preferredTerm,
          breakdown: summarizeGenderDisparity(yrMetrics)
        };
      })
    );
    const districtComparison = buildDistrictLeagueTable(
      scope.districts,
      scope.schools,
      districtFilter ? await computeProvinceMetrics(scope.schools, academicYear, term, assessmentType) : schoolMetrics
    );
    res.json({
      officer: {
        id: scope.officer.id,
        fullName: toUpperName(scope.officer.fullName),
        email: scope.officer.email,
        province: scope.effectiveProvince,
        officeTitle: scope.officer.officeTitle,
        isDemo: scope.officer.isDemo === 1
      },
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      filterOptions,
      period: { academicYear, term, assessmentType, district: districtFilter },
      overview: {
        totalDistricts: scope.districts.length,
        debsOfficersActive: scope.debsList.length,
        totalSchools: activeSchools.length,
        activeSchools: activeSchools.filter((s) => s.isSuspended === 0).length,
        suspendedSchools: activeSchools.filter((s) => s.isSuspended === 1).length,
        primarySchools: activeSchools.filter((s) => s.schoolLevel === "primary").length,
        secondarySchools: activeSchools.filter((s) => s.schoolLevel === "secondary").length,
        combinedSchools: activeSchools.filter((s) => isCombinedSchoolLevel(s.schoolLevel)).length,
        totalTeachers: schoolMetrics.reduce((s, m) => s + m.teachersCount, 0),
        enrolledM,
        enrolledF,
        totalStudents: enrolledM + enrolledF,
        satEntries,
        absentEntries,
        absentRate: satEntries + absentEntries > 0 ? r12(absentEntries / (satEntries + absentEntries) * 100) : 0,
        overallPassRate,
        qualityPassRate,
        meanScore,
        assessmentCompletionRate,
        openDirectivesCount: directives.filter((d) => d.status !== "resolved").length,
        openDebsFollowupsCount: followups.filter((f) => f.status !== "resolved").length
      },
      levelSplit: {
        primary: aggSection(primaryGradeSummaries),
        secondary: aggSection(secondaryGradeSummaries)
      },
      genderDisparity,
      genderDisparityByYear,
      districtComparison,
      comparisonHighlights: {
        yearNarrative: comparisonPreview.yearNarrative,
        yearGuidance: comparisonPreview.yearGuidance,
        periodDelta: comparisonPreview.periodDelta,
        yearComparison: comparisonPreview.yearComparison
      },
      schoolComparison: schoolMetrics.map((m) => ({
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        isSuspended: m.school.isSuspended,
        enrolledTotal: m.enrolledTotal,
        satEntries: m.satEntries,
        absentRate: m.absentRate,
        overallPassRate: m.overallPassRate,
        qualityPassRate: m.qualityPassRate,
        meanScore: m.meanScore,
        overallAssessmentStatus: m.overallAssessmentStatus,
        poorSubjectsCount: m.poorSubjectsCount
      })),
      directives: directives.slice(0, 6)
    });
  } catch (err) {
    sendServerError(res, "PEO dashboard failed:", err);
  }
});
peoRouter.get("/districts", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const assessmentType = String(req.query.assessmentType ?? "Consolidated").trim();
    const selectedDistrict = String(req.query.district ?? "").trim() || scope.districts[0] || "";
    const [filterOptions, allMetrics] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(scope.schools, academicYear, term, assessmentType)
    ]);
    const districtLeague = buildDistrictLeagueTable(scope.districts, scope.schools, allMetrics);
    const districtDetails = scope.districts.map((dist) => {
      const debs = scope.debsList.find(
        (d) => d.district.trim().toLowerCase() === dist.toLowerCase()
      );
      const distSchools = allMetrics.filter(
        (m) => (m.school.district || "").trim().toLowerCase() === dist.toLowerCase()
      );
      const subAgg = /* @__PURE__ */ new Map();
      for (const m of distSchools) {
        for (const sub of m.subjectSummaries) {
          const cur = subAgg.get(sub.subjectName) ?? {
            subjectName: sub.subjectName,
            shortName: sub.shortName,
            sat: 0,
            passed: 0,
            scoreSum: 0
          };
          const subSat = sub.mSat + sub.fSat;
          cur.sat += subSat;
          cur.passed += sub.pass2Count;
          cur.scoreSum += sub.meanScore * subSat;
          subAgg.set(sub.subjectName, cur);
        }
      }
      const subjectsSummary = Array.from(subAgg.values()).map((s) => ({
        subjectName: s.subjectName,
        shortName: s.shortName,
        sat: s.sat,
        passRate: s.sat > 0 ? r12(s.passed / s.sat * 100) : 0,
        meanScore: s.sat > 0 ? r12(s.scoreSum / s.sat) : 0
      })).sort((a, b) => a.passRate - b.passRate);
      return {
        district: dist,
        debsOfficer: debs ? { fullName: toUpperName(debs.fullName), email: debs.email, phoneNumber: debs.phoneNumber } : null,
        league: districtLeague.find((l) => l.district === dist) ?? null,
        schools: distSchools.map((m) => ({
          schoolId: m.school.id,
          schoolName: m.school.schoolName,
          schoolCode: m.school.schoolCode,
          schoolLevel: m.school.schoolLevel,
          isSuspended: m.school.isSuspended,
          enrolledTotal: m.enrolledTotal,
          satEntries: m.satEntries,
          absentRate: m.absentRate,
          malePassRate: m.malePassRate,
          femalePassRate: m.femalePassRate,
          overallPassRate: m.overallPassRate,
          qualityPassRate: m.qualityPassRate,
          meanScore: m.meanScore,
          overallAssessmentStatus: m.overallAssessmentStatus,
          poorSubjectsCount: m.poorSubjectsCount
        })),
        weakestSubjects: subjectsSummary.slice(0, 4)
      };
    });
    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      selectedDistrict,
      filterOptions,
      districtLeague,
      districtDetails
    });
  } catch (err) {
    sendServerError(res, "PEO districts comparison failed:", err);
  }
});
peoRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const districtFilter = String(req.query.district ?? "").trim();
    const selectedSchoolId = parsePositiveInt(req.query.schoolId);
    const academicYear = String(req.query.academicYear ?? "").trim() || void 0;
    const gradeLevel = String(req.query.gradeLevel ?? "").trim() || void 0;
    const assessmentType = String(req.query.assessmentType ?? "Consolidated").trim();
    const districtSchools = districtFilter ? scope.schools.filter(
      (s) => (s.district || "").trim().toLowerCase() === districtFilter.toLowerCase()
    ) : scope.schools;
    const validSchoolId = selectedSchoolId && districtSchools.some((s) => s.id === selectedSchoolId) ? selectedSchoolId : null;
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: validSchoolId ? districtSchools.find((s) => s.id === validSchoolId)?.schoolName || `${scope.effectiveProvince} Province` : districtFilter ? `${districtFilter} District (${scope.effectiveProvince})` : `${scope.effectiveProvince} Province (All Districts)`,
      schoolIds: districtSchools.map((s) => s.id),
      selectedSchoolId: validSchoolId,
      academicYear,
      gradeLevel,
      assessmentType,
      schoolOptions: districtSchools.map((s) => ({ id: s.id, schoolName: s.schoolName }))
    });
    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      selectedDistrict: districtFilter,
      ...comparison
    });
  } catch (err) {
    sendServerError(res, "PEO result comparison failed:", err);
  }
});
peoRouter.get("/subjects", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const assessmentType = String(req.query.assessmentType ?? "Consolidated").trim();
    const districtFilter = String(req.query.district ?? "").trim();
    const activeSchools = districtFilter ? scope.schools.filter(
      (s) => (s.district || "").trim().toLowerCase() === districtFilter.toLowerCase()
    ) : scope.schools;
    const [filterOptions, schoolMetrics] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(activeSchools, academicYear, term, assessmentType)
    ]);
    const subMap = /* @__PURE__ */ new Map();
    for (const m of schoolMetrics) {
      for (const s of m.subjectSummaries) {
        const cur = subMap.get(s.subjectName) ?? {
          subjectName: s.subjectName,
          shortName: s.shortName,
          schoolsCount: 0,
          sat: 0,
          absent: 0,
          mSat: 0,
          fSat: 0,
          pass1Count: 0,
          pass2Count: 0,
          meanWeighted: 0,
          weakCampuses: []
        };
        const subSat = s.mSat + s.fSat;
        const subAbs = s.mAbs + s.fAbs;
        cur.schoolsCount += 1;
        cur.sat += subSat;
        cur.absent += subAbs;
        cur.mSat += s.mSat;
        cur.fSat += s.fSat;
        cur.pass1Count += s.pass1Count;
        cur.pass2Count += s.pass2Count;
        cur.meanWeighted += s.meanScore * subSat;
        if (subSat > 0 && s.pass2Rate < 65) {
          cur.weakCampuses.push({
            schoolId: m.school.id,
            schoolName: m.school.schoolName,
            district: m.school.district || "Unassigned",
            passRate: s.pass2Rate,
            meanScore: s.meanScore
          });
        }
        subMap.set(s.subjectName, cur);
      }
    }
    const benchmarks = Array.from(subMap.values()).map((s) => ({
      subjectName: s.subjectName,
      shortName: s.shortName,
      schoolsCount: s.schoolsCount,
      sat: s.sat,
      absent: s.absent,
      mSat: s.mSat,
      fSat: s.fSat,
      qualityPassRate: s.sat > 0 ? r12(s.pass1Count / s.sat * 100) : 0,
      overallPassRate: s.sat > 0 ? r12(s.pass2Count / s.sat * 100) : 0,
      meanScore: s.sat > 0 ? r12(s.meanWeighted / s.sat) : 0,
      weakCampusesCount: s.weakCampuses.length,
      weakCampuses: s.weakCampuses.sort((a, b) => a.passRate - b.passRate)
    })).sort((a, b) => a.overallPassRate - b.overallPassRate);
    const hotspots = benchmarks.flatMap(
      (b) => b.weakCampuses.map((c) => ({
        subjectName: b.subjectName,
        shortName: b.shortName,
        ...c
      }))
    );
    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      filterOptions,
      benchmarks,
      hotspots: hotspots.sort((a, b) => a.passRate - b.passRate)
    });
  } catch (err) {
    sendServerError(res, "PEO subject benchmarks failed:", err);
  }
});
peoRouter.get("/compliance", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const districtFilter = String(req.query.district ?? "").trim();
    const activeSchools = districtFilter ? scope.schools.filter(
      (s) => (s.district || "").trim().toLowerCase() === districtFilter.toLowerCase()
    ) : scope.schools;
    const [filterOptions, schoolMetrics] = await Promise.all([
      getProvinceFilterOptions(scope.schools),
      computeProvinceMetrics(activeSchools, academicYear, term, "Consolidated")
    ]);
    const complianceRows = schoolMetrics.map((m) => {
      const test1 = m.assessmentCoverage.find((a) => a.assessmentType === ASSESSMENT_TYPES[0]);
      const test2 = m.assessmentCoverage.find((a) => a.assessmentType === ASSESSMENT_TYPES[1]);
      const eot = m.assessmentCoverage.find((a) => a.assessmentType === ASSESSMENT_TYPES[2]);
      return {
        schoolId: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        district: m.school.district || "Unassigned",
        schoolLevel: m.school.schoolLevel,
        isSuspended: m.school.isSuspended === 1,
        gradeSetupDone: m.school.gradeSetupDone === 1,
        complianceStatus: m.school.complianceStatus,
        enrolledM: m.enrolledM,
        enrolledF: m.enrolledF,
        absentM: m.absentM,
        absentF: m.absentF,
        absentRate: m.absentRate,
        overallAssessmentStatus: m.overallAssessmentStatus,
        test1Completion: test1?.completionRate ?? 0,
        test2Completion: test2?.completionRate ?? 0,
        eotCompletion: eot?.completionRate ?? 0
      };
    });
    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      filterOptions,
      summary: {
        totalSchools: complianceRows.length,
        administeredCount: complianceRows.filter((r) => r.overallAssessmentStatus === "Administered").length,
        partialCount: complianceRows.filter((r) => r.overallAssessmentStatus === "Partial").length,
        notAdministeredCount: complianceRows.filter((r) => r.overallAssessmentStatus === "Not Administered").length,
        setupCompleteCount: complianceRows.filter((r) => r.gradeSetupDone).length,
        suspendedCount: complianceRows.filter((r) => r.isSuspended).length
      },
      schools: complianceRows
    });
  } catch (err) {
    sendServerError(res, "PEO compliance audit failed:", err);
  }
});
peoRouter.get("/schools", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const districtFilter = String(req.query.district ?? "").trim();
    const levelFilter = String(req.query.schoolLevel ?? "").trim();
    const statusFilter = String(req.query.status ?? "").trim();
    const filteredSchools = scope.schools.filter((s) => {
      if (districtFilter && (s.district || "").trim().toLowerCase() !== districtFilter.toLowerCase()) {
        return false;
      }
      if (levelFilter && s.schoolLevel !== levelFilter) return false;
      if (statusFilter === "active" && s.isSuspended !== 0) return false;
      if (statusFilter === "suspended" && s.isSuspended !== 1) return false;
      return true;
    });
    const schoolMetrics = await computeProvinceMetrics(
      filteredSchools,
      academicYear,
      term,
      "Consolidated"
    );
    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      schools: schoolMetrics.map((m) => ({
        id: m.school.id,
        schoolName: m.school.schoolName,
        schoolCode: m.school.schoolCode,
        schoolLevel: m.school.schoolLevel,
        district: m.school.district,
        province: m.school.province,
        isSuspended: m.school.isSuspended,
        complianceStatus: m.school.complianceStatus,
        gradeSetupDone: m.school.gradeSetupDone === 1,
        enrolledM: m.enrolledM,
        enrolledF: m.enrolledF,
        enrolledTotal: m.enrolledTotal,
        teachersCount: m.teachersCount,
        subjectsConfiguredCount: m.subjectsConfiguredCount,
        overallAssessmentStatus: m.overallAssessmentStatus,
        overallPassRate: m.overallPassRate,
        meanScore: m.meanScore,
        absentRate: m.absentRate
      }))
    });
  } catch (err) {
    sendServerError(res, "PEO schools registry failed:", err);
  }
});
peoRouter.get("/directives", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const schoolMap = new Map(scope.schools.map((s) => [s.id, s]));
    const schoolIds = scope.schools.map((s) => s.id);
    const [directivesRows, districtFollowups] = await Promise.all([
      db.select().from(peoDirectives3).where((0, import_drizzle_orm18.eq)(peoDirectives3.province, scope.effectiveProvince)).orderBy((0, import_drizzle_orm18.desc)(peoDirectives3.createdAt)),
      schoolIds.length > 0 ? db.select().from(debsFollowups3).where((0, import_drizzle_orm18.inArray)(debsFollowups3.schoolId, schoolIds)).orderBy((0, import_drizzle_orm18.desc)(debsFollowups3.createdAt)) : Promise.resolve([])
    ]);
    res.json({
      effectiveProvince: scope.effectiveProvince,
      districts: scope.districts,
      schools: scope.schools.map((s) => ({
        id: s.id,
        schoolName: s.schoolName,
        district: s.district
      })),
      directives: directivesRows.map((d) => ({
        ...d,
        schoolName: d.targetSchoolId ? schoolMap.get(d.targetSchoolId)?.schoolName ?? null : null
      })),
      districtFollowups: districtFollowups.map((f) => ({
        ...f,
        schoolName: schoolMap.get(f.schoolId)?.schoolName ?? "School"
      }))
    });
  } catch (err) {
    sendServerError(res, "Fetch PEO directives failed:", err);
  }
});
peoRouter.post("/directives", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const targetDistrict = String(req.body?.targetDistrict ?? "").trim() || null;
    const rawSchoolId = req.body?.targetSchoolId ? Number(req.body.targetSchoolId) : null;
    const targetSchool = rawSchoolId ? scope.schools.find((s) => s.id === rawSchoolId) : void 0;
    if (rawSchoolId && !targetSchool) {
      return res.status(400).json({ error: "Selected school does not belong to your province." });
    }
    const academicYear = String(req.body?.academicYear ?? "2026").trim();
    const term = String(req.body?.term ?? "Term 1").trim();
    const category = String(req.body?.category ?? "policy_implementation").trim();
    const title = String(req.body?.title ?? "").trim();
    const priority = String(req.body?.priority ?? "high").trim();
    const directiveText = String(req.body?.directiveText ?? "").trim();
    const dueDate = String(req.body?.dueDate ?? "").trim() || null;
    if (!title || !directiveText) {
      return res.status(400).json({ error: "Directive title and policy instructions are required." });
    }
    const [created] = await insertReturning(db, peoDirectives3, {
      peoOfficerId: scope.officer.id,
      province: scope.effectiveProvince,
      targetDistrict: targetSchool?.district || targetDistrict,
      targetSchoolId: targetSchool?.id ?? null,
      academicYear,
      term,
      category,
      title,
      priority,
      status: "issued",
      directiveText,
      dueDate
    });
    res.status(201).json({ directive: created });
  } catch (err) {
    sendServerError(res, "Create PEO directive failed:", err);
  }
});
peoRouter.patch("/directives/:id", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "peo")) return;
  try {
    const scope = await resolvePeoScope(req);
    if (!scope) return res.status(403).json({ error: "PEO provincial officer scope unavailable." });
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Valid directive ID is required." });
    const status = String(req.body?.status ?? "").trim();
    const responseText = req.body?.responseText !== void 0 ? String(req.body.responseText ?? "").trim() || null : void 0;
    if (!["issued", "acknowledged", "resolved"].includes(status)) {
      return res.status(400).json({ error: "Invalid directive status." });
    }
    const [existing] = await db.select().from(peoDirectives3).where((0, import_drizzle_orm18.eq)(peoDirectives3.id, id)).limit(1);
    if (!existing || existing.province.trim().toLowerCase() !== scope.effectiveProvince.toLowerCase()) {
      return res.status(404).json({ error: "Policy directive not found in your province." });
    }
    const [updated] = await updateReturning(
      db,
      peoDirectives3,
      {
        status,
        ...responseText !== void 0 ? { responseText } : {},
        resolvedAt: status === "resolved" ? /* @__PURE__ */ new Date() : null
      },
      (0, import_drizzle_orm18.eq)(peoDirectives3.id, id)
    );
    res.json({ directive: updated });
  } catch (err) {
    sendServerError(res, "Update PEO directive failed:", err);
  }
});

// src/routes/publicRoutes.ts
var import_drizzle_orm19 = require("drizzle-orm");
var import_express9 = require("express");
var publicRouter = (0, import_express9.Router)();
async function buildLocationsPayload() {
  await ensureSeeded();
  const rows = await db.select().from(zambiaDistricts3).orderBy((0, import_drizzle_orm19.asc)(zambiaDistricts3.province), (0, import_drizzle_orm19.asc)(zambiaDistricts3.districtName));
  const map = {};
  for (const p of ZAMBIA_PROVINCE_NAMES) {
    map[p] = /* @__PURE__ */ new Set();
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
    if (!map[p]) map[p] = /* @__PURE__ */ new Set();
    map[p].add(d);
  }
  const provinces = [
    ...ZAMBIA_PROVINCE_NAMES,
    ...Object.keys(map).filter((p) => !ZAMBIA_PROVINCE_NAMES.includes(p)).sort((a, b) => a.localeCompare(b))
  ];
  const districtsByProvince = {};
  for (const p of provinces) {
    districtsByProvince[p] = Array.from(map[p] || []).sort((a, b) => a.localeCompare(b));
  }
  return { provinces, districtsByProvince };
}
publicRouter.get("/locations", async (_req, res) => {
  try {
    const payload = await buildLocationsPayload();
    res.json(payload);
  } catch (err) {
    sendServerError(res, "Locations directory fetch failed:", err);
  }
});
publicRouter.post("/locations/districts", requireAuth, async (req, res) => {
  try {
    const role = req.dbUser?.linkedRole;
    if (!role || !["admin", "district_admin", "peo", "debs", "headteacher", "school_it"].includes(role)) {
      return res.status(403).json({ error: "Only authorized administrators can add districts." });
    }
    const rawProvince = String(req.body?.province ?? "").trim();
    const rawDistrict = String(req.body?.districtName ?? req.body?.district ?? "").trim();
    const matchedProvince = ZAMBIA_PROVINCE_NAMES.find(
      (p) => p.toLowerCase() === rawProvince.toLowerCase()
    );
    const province = matchedProvince || rawProvince;
    if (!province || province.length < 3 || province.length > 60) {
      return res.status(400).json({ error: "Please select a valid Zambian province." });
    }
    if (!rawDistrict || rawDistrict.length < 2 || rawDistrict.length > 80) {
      return res.status(400).json({ error: "District name must be between 2 and 80 characters." });
    }
    if (!/^[a-zA-Z0-9\s'-]+$/.test(rawDistrict)) {
      return res.status(400).json({
        error: "District name contains invalid characters. Use letters, spaces, hyphens, or apostrophes."
      });
    }
    await ensureSeeded();
    const [existing] = await db.select().from(zambiaDistricts3).where(
      (0, import_drizzle_orm19.and)(
        import_drizzle_orm19.sql`LOWER(${zambiaDistricts3.province}) = LOWER(${province})`,
        import_drizzle_orm19.sql`LOWER(${zambiaDistricts3.districtName}) = LOWER(${rawDistrict})`
      )
    ).limit(1);
    if (!existing) {
      await insertIgnore(db, zambiaDistricts3, {
        province,
        districtName: rawDistrict,
        isCustom: 1
      });
    }
    const payload = await buildLocationsPayload();
    return res.status(existing ? 200 : 201).json({
      success: true,
      province,
      districtName: existing ? existing.districtName : rawDistrict,
      alreadyExisted: Boolean(existing),
      ...payload
    });
  } catch (err) {
    sendServerError(res, "Add district failed:", err);
  }
});
publicRouter.get("/landing", async (_req, res) => {
  try {
    await ensureSeeded();
    const [partnerSchools, demoSchools, plans] = await Promise.all([
      db.select({
        id: schools3.id,
        schoolName: schools3.schoolName,
        schoolCode: schools3.schoolCode,
        schoolLevel: schools3.schoolLevel,
        district: schools3.district,
        province: schools3.province,
        isSuspended: schools3.isSuspended
      }).from(schools3).where((0, import_drizzle_orm19.and)((0, import_drizzle_orm19.eq)(schools3.isDeleted, 0), (0, import_drizzle_orm19.eq)(schools3.isDemo, 0))).orderBy((0, import_drizzle_orm19.asc)(schools3.schoolName)),
      db.select({
        id: schools3.id,
        schoolName: schools3.schoolName,
        schoolCode: schools3.schoolCode,
        schoolLevel: schools3.schoolLevel,
        district: schools3.district,
        province: schools3.province,
        isSuspended: schools3.isSuspended
      }).from(schools3).where((0, import_drizzle_orm19.and)((0, import_drizzle_orm19.eq)(schools3.isDeleted, 0), (0, import_drizzle_orm19.eq)(schools3.isDemo, 1))).orderBy((0, import_drizzle_orm19.asc)(schools3.schoolName)),
      db.select().from(pricingPlans3).where((0, import_drizzle_orm19.eq)(pricingPlans3.isActive, 1)).orderBy((0, import_drizzle_orm19.asc)(pricingPlans3.sortOrder))
    ]);
    res.json({
      partnerSchools,
      demoSchools,
      pricingPlans: plans,
      adminContact: {
        name: "Super Admin",
        email: "admin@edulincore.com",
        supportEmail: "support@edulincore.com",
        phoneNumber: "+260 977 323 918"
      }
    });
  } catch (err) {
    sendServerError(res, "Public landing fetch failed:", err);
  }
});
publicRouter.post("/demo-version-request", async (req, res) => {
  try {
    await ensureSeeded();
    const requesterName = String(req.body?.requesterName ?? "").trim();
    const organizationName = String(req.body?.organizationName ?? "").trim();
    const organizationType = String(req.body?.organizationType ?? "school_secondary").trim();
    const district = String(req.body?.district ?? "").trim() || null;
    const email = String(req.body?.email ?? "").trim() || null;
    const phoneNumber = String(req.body?.phoneNumber ?? "").trim();
    const demoRoleUsed = String(req.body?.demoRoleUsed ?? "").trim() || null;
    const message = String(req.body?.message ?? "").trim() || null;
    if (!requesterName || !organizationName || !phoneNumber) {
      return res.status(400).json({
        error: "Your name, school or office name, and phone number are required."
      });
    }
    const allowedTypes = /* @__PURE__ */ new Set([
      "school_primary",
      "school_secondary",
      "school_combined",
      "debs_district",
      "district_admin_office",
      "peo_province"
    ]);
    const cleanType = allowedTypes.has(organizationType) ? organizationType : "school_secondary";
    const [created] = await insertReturning(db, demoVersionRequests3, {
      requesterName,
      organizationName,
      organizationType: cleanType,
      district,
      email,
      phoneNumber,
      demoRoleUsed,
      message,
      status: "new"
    });
    res.status(201).json({
      success: true,
      request: created,
      message: "Your request for the full version has been sent to the Super Admin. You can also reach us directly on +260 977 323 918 or admin@edulincore.com."
    });
  } catch (err) {
    sendServerError(res, "Demo version request submission failed:", err);
  }
});

// src/routes/studentRoutes.ts
var import_drizzle_orm20 = require("drizzle-orm");
var import_express10 = require("express");
var studentRouter = (0, import_express10.Router)();
studentRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "student")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const studentId = req.dbUser.linkedEntityId;
    const [student] = await db.select().from(students3).where((0, import_drizzle_orm20.and)((0, import_drizzle_orm20.eq)(students3.id, studentId), (0, import_drizzle_orm20.eq)(students3.schoolId, schoolId))).limit(1);
    if (!student) return res.status(404).json({ error: "Student not found." });
    const enrollments = await db.select().from(studentEnrollments3).where(
      (0, import_drizzle_orm20.and)(
        (0, import_drizzle_orm20.eq)(studentEnrollments3.studentId, studentId),
        (0, import_drizzle_orm20.eq)(studentEnrollments3.schoolId, schoolId)
      )
    ).orderBy((0, import_drizzle_orm20.desc)(studentEnrollments3.academicYear));
    const hasExplicitYear = typeof req.query.academicYear === "string" && req.query.academicYear.trim() !== "";
    const selectedYear = hasExplicitYear ? String(req.query.academicYear).trim() : enrollments[0]?.academicYear ?? "2026";
    const selectedTerm = String(req.query.term ?? "Term 1");
    const activeEnrollment = hasExplicitYear ? enrollments.find((e) => e.academicYear === selectedYear) : enrollments[0];
    let reportCard = null;
    if (activeEnrollment) {
      const classData = await buildClassAcademicData(
        schoolId,
        activeEnrollment.academicYear,
        selectedTerm,
        activeEnrollment.gradeLevel,
        activeEnrollment.className
      );
      const myReport = classData.studentReports.find((r) => r.studentId === studentId);
      if (myReport) {
        reportCard = {
          ...myReport,
          school: classData.school,
          term: selectedTerm
        };
      }
    }
    res.json({
      student: {
        ...student,
        fullName: toUpperName(student.fullName)
      },
      enrollments,
      reportCard
    });
  } catch (err) {
    sendServerError(res, "Student dashboard failed:", err);
  }
});
studentRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "student")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const studentId = req.dbUser.linkedEntityId;
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm20.eq)(schools3.id, schoolId)).limit(1);
    const enrollments = await db.select().from(studentEnrollments3).where((0, import_drizzle_orm20.and)((0, import_drizzle_orm20.eq)(studentEnrollments3.studentId, studentId), (0, import_drizzle_orm20.eq)(studentEnrollments3.schoolId, schoolId))).orderBy((0, import_drizzle_orm20.desc)(studentEnrollments3.academicYear));
    const academicYear = String(req.query.academicYear ?? "").trim() || enrollments[0]?.academicYear || void 0;
    const gradeLevel = String(req.query.gradeLevel ?? "").trim() || enrollments[0]?.gradeLevel || void 0;
    const assessmentType = String(req.query.assessmentType ?? "Consolidated").trim();
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: school?.schoolName || "My School Cohort",
      schoolIds: [schoolId],
      studentId,
      academicYear,
      gradeLevel,
      assessmentType
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "Student result comparison failed:", err);
  }
});

// src/routes/teacherRoutes.ts
var import_drizzle_orm21 = require("drizzle-orm");
var import_express11 = require("express");
var teacherRouter = (0, import_express11.Router)();
teacherRouter.get("/dashboard", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const [[teacher], [school], assignRows, yearRows] = await Promise.all([
      db.select().from(teachers3).where((0, import_drizzle_orm21.and)((0, import_drizzle_orm21.eq)(teachers3.id, teacherId), (0, import_drizzle_orm21.eq)(teachers3.schoolId, schoolId))).limit(1),
      db.select().from(schools3).where((0, import_drizzle_orm21.eq)(schools3.id, schoolId)).limit(1),
      db.select({
        id: teacherAssignments3.id,
        gradeLevel: teacherAssignments3.gradeLevel,
        className: teacherAssignments3.className,
        subjectId: subjects3.id,
        subjectName: subjects3.subjectName,
        shortName: subjects3.shortName
      }).from(teacherAssignments3).innerJoin(subjects3, (0, import_drizzle_orm21.eq)(teacherAssignments3.subjectId, subjects3.id)).where(
        (0, import_drizzle_orm21.and)(
          (0, import_drizzle_orm21.eq)(teacherAssignments3.teacherId, teacherId),
          (0, import_drizzle_orm21.eq)(teacherAssignments3.schoolId, schoolId)
        )
      ).orderBy((0, import_drizzle_orm21.asc)(teacherAssignments3.gradeLevel), (0, import_drizzle_orm21.asc)(teacherAssignments3.className)),
      db.selectDistinct({ academicYear: studentEnrollments3.academicYear }).from(studentEnrollments3).where((0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, schoolId))
    ]);
    const years = yearRows.map((e) => e.academicYear).filter(Boolean).sort((a, b) => b.localeCompare(a));
    let operatingLevel = "primary";
    if (school?.schoolLevel === "secondary") operatingLevel = "secondary";
    else if (school?.schoolLevel === "primary") operatingLevel = "primary";
    else operatingLevel = teacher?.level === "secondary" || teacher?.level === "primary" ? teacher.level : assignRows.some((a) => !isPrimaryGrade(a.gradeLevel)) ? "secondary" : "primary";
    res.json({
      teacher: {
        id: teacher?.id,
        fullName: teacher?.fullName ? toUpperName(teacher.fullName) : void 0,
        phoneNumber: teacher?.phoneNumber,
        gender: teacher?.gender,
        level: teacher?.level
      },
      school,
      operatingLevel,
      assignments: assignRows.map((a) => ({
        ...a,
        section: getSectionForGrade(a.gradeLevel)
      })),
      years: years.length > 0 ? years : [String((/* @__PURE__ */ new Date()).getFullYear())]
    });
  } catch (err) {
    sendServerError(res, "Teacher dashboard failed:", err);
  }
});
teacherRouter.get("/marks", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const assessmentType = String(req.query.assessmentType ?? "Test 1").trim();
    const gradeLevel = String(req.query.gradeLevel ?? "").trim();
    const className = String(req.query.className ?? "").trim();
    const subjectId = Number(req.query.subjectId || 0);
    await ensureSchoolStudentsHaveSystemIds(schoolId);
    const [[assigned], stuRows, classYearRows] = await Promise.all([
      db.select().from(teacherAssignments3).where(
        (0, import_drizzle_orm21.and)(
          (0, import_drizzle_orm21.eq)(teacherAssignments3.schoolId, schoolId),
          (0, import_drizzle_orm21.eq)(teacherAssignments3.teacherId, teacherId),
          (0, import_drizzle_orm21.eq)(teacherAssignments3.gradeLevel, gradeLevel),
          (0, import_drizzle_orm21.eq)(teacherAssignments3.className, className),
          (0, import_drizzle_orm21.eq)(teacherAssignments3.subjectId, subjectId)
        )
      ).limit(1),
      db.select({
        enrollmentId: studentEnrollments3.id,
        studentId: students3.id,
        studentIdNumber: students3.studentIdNumber,
        fullName: students3.fullName,
        gender: students3.gender
      }).from(studentEnrollments3).innerJoin(students3, (0, import_drizzle_orm21.eq)(studentEnrollments3.studentId, students3.id)).where(
        (0, import_drizzle_orm21.and)(
          (0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, schoolId),
          (0, import_drizzle_orm21.eq)(studentEnrollments3.academicYear, academicYear),
          (0, import_drizzle_orm21.eq)(studentEnrollments3.gradeLevel, gradeLevel),
          (0, import_drizzle_orm21.eq)(studentEnrollments3.className, className)
        )
      ).orderBy((0, import_drizzle_orm21.asc)(students3.fullName)),
      db.selectDistinct({ academicYear: studentEnrollments3.academicYear }).from(studentEnrollments3).where(
        (0, import_drizzle_orm21.and)(
          (0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, schoolId),
          (0, import_drizzle_orm21.eq)(studentEnrollments3.gradeLevel, gradeLevel),
          (0, import_drizzle_orm21.eq)(studentEnrollments3.className, className)
        )
      )
    ]);
    if (!assigned) {
      return res.status(403).json({ error: "You are not assigned to this class and subject." });
    }
    const availableYearsForClass = classYearRows.map((r) => r.academicYear).filter(Boolean).sort((a, b) => b.localeCompare(a));
    const existingMarks = stuRows.length > 0 ? await db.select().from(marks3).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(marks3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(marks3.subjectId, subjectId),
        (0, import_drizzle_orm21.eq)(marks3.term, term),
        (0, import_drizzle_orm21.eq)(marks3.academicYear, academicYear),
        (0, import_drizzle_orm21.eq)(marks3.assessmentType, assessmentType),
        (0, import_drizzle_orm21.inArray)(
          marks3.enrollmentId,
          stuRows.map((s) => s.enrollmentId)
        )
      )
    ) : [];
    const markMap = new Map(existingMarks.map((m) => [m.enrollmentId, m]));
    res.json({
      availableYearsForClass,
      students: stuRows.map((s) => {
        const m = markMap.get(s.enrollmentId);
        return {
          ...s,
          fullName: toUpperName(s.fullName),
          score: m ? m.absent === 1 ? "" : String(m.score) : "",
          absent: m ? m.absent === 1 : false
        };
      })
    });
  } catch (err) {
    sendServerError(res, "Fetch teacher marks failed:", err);
  }
});
teacherRouter.get("/students/lookup", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const q = String(req.query.q ?? "").trim();
    const preferredYear = String(req.query.academicYear ?? "").trim();
    if (!q) {
      return res.json({ results: [] });
    }
    await ensureSchoolStudentsHaveSystemIds(schoolId);
    const pattern = `%${q}%`;
    const matchedRows = await db.select({
      enrollmentId: studentEnrollments3.id,
      studentId: students3.id,
      studentIdNumber: students3.studentIdNumber,
      fullName: students3.fullName,
      gender: students3.gender,
      academicYear: studentEnrollments3.academicYear,
      gradeLevel: studentEnrollments3.gradeLevel,
      className: studentEnrollments3.className,
      subjectId: subjects3.id,
      subjectName: subjects3.subjectName
    }).from(teacherAssignments3).innerJoin(subjects3, (0, import_drizzle_orm21.eq)(teacherAssignments3.subjectId, subjects3.id)).innerJoin(
      studentEnrollments3,
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, teacherAssignments3.schoolId),
        import_drizzle_orm21.sql`LOWER(${studentEnrollments3.gradeLevel}) = LOWER(${teacherAssignments3.gradeLevel})`,
        import_drizzle_orm21.sql`LOWER(${studentEnrollments3.className}) = LOWER(${teacherAssignments3.className})`
      )
    ).innerJoin(students3, (0, import_drizzle_orm21.eq)(studentEnrollments3.studentId, students3.id)).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(teacherAssignments3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.teacherId, teacherId),
        (0, import_drizzle_orm21.or)(ciLike(students3.studentIdNumber, pattern), ciLike(students3.fullName, pattern))
      )
    ).orderBy((0, import_drizzle_orm21.asc)(students3.fullName), (0, import_drizzle_orm21.asc)(subjects3.subjectName)).limit(60);
    const qUpper = q.toUpperCase();
    const sorted = matchedRows.sort((a, b) => {
      const aExactId = a.studentIdNumber.toUpperCase() === qUpper ? 0 : 1;
      const bExactId = b.studentIdNumber.toUpperCase() === qUpper ? 0 : 1;
      if (aExactId !== bExactId) return aExactId - bExactId;
      const aPrefId = a.studentIdNumber.toUpperCase().startsWith(qUpper) ? 0 : 1;
      const bPrefId = b.studentIdNumber.toUpperCase().startsWith(qUpper) ? 0 : 1;
      if (aPrefId !== bPrefId) return aPrefId - bPrefId;
      if (preferredYear) {
        const aYr = a.academicYear === preferredYear ? 0 : 1;
        const bYr = b.academicYear === preferredYear ? 0 : 1;
        if (aYr !== bYr) return aYr - bYr;
      }
      return a.fullName.localeCompare(b.fullName);
    }).slice(0, 25);
    res.json({
      results: sorted.map((r) => ({
        ...r,
        fullName: toUpperName(r.fullName)
      }))
    });
  } catch (err) {
    sendServerError(res, "Teacher student System ID lookup failed:", err);
  }
});
teacherRouter.post("/marks/batch", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const academicYear = String(req.body?.academicYear ?? "").trim();
    const term = String(req.body?.term ?? "").trim();
    const assessmentType = String(req.body?.assessmentType ?? "").trim();
    const gradeLevel = String(req.body?.gradeLevel ?? "").trim();
    const className = String(req.body?.className ?? "").trim();
    const subjectId = Number(req.body?.subjectId || 0);
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : [];
    if (!academicYear || !term || !assessmentType || !gradeLevel || !className || !subjectId) {
      return res.status(400).json({ error: "Incomplete mark batch parameters." });
    }
    if (entries.length === 0) {
      return res.json({ success: true, savedCount: 0, deletedCount: 0 });
    }
    const MAX_BATCH_ENTRIES = 20;
    if (entries.length > MAX_BATCH_ENTRIES) {
      return res.status(400).json({
        error: `Maximum ${MAX_BATCH_ENTRIES} marks allowed per batch save request. Split larger classes into batches of ${MAX_BATCH_ENTRIES}.`
      });
    }
    const [[assigned], [teacher], validEnrollments] = await withDbRetry(
      () => Promise.all([
        db.select().from(teacherAssignments3).where(
          (0, import_drizzle_orm21.and)(
            (0, import_drizzle_orm21.eq)(teacherAssignments3.schoolId, schoolId),
            (0, import_drizzle_orm21.eq)(teacherAssignments3.teacherId, teacherId),
            (0, import_drizzle_orm21.eq)(teacherAssignments3.gradeLevel, gradeLevel),
            (0, import_drizzle_orm21.eq)(teacherAssignments3.className, className),
            (0, import_drizzle_orm21.eq)(teacherAssignments3.subjectId, subjectId)
          )
        ).limit(1),
        db.select({ level: teachers3.level }).from(teachers3).where((0, import_drizzle_orm21.and)((0, import_drizzle_orm21.eq)(teachers3.id, teacherId), (0, import_drizzle_orm21.eq)(teachers3.schoolId, schoolId))).limit(1),
        db.select({
          enrollmentId: studentEnrollments3.id,
          studentId: students3.id,
          studentIdNumber: students3.studentIdNumber,
          className: studentEnrollments3.className
        }).from(studentEnrollments3).innerJoin(students3, (0, import_drizzle_orm21.eq)(studentEnrollments3.studentId, students3.id)).where(
          (0, import_drizzle_orm21.and)(
            (0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, schoolId),
            (0, import_drizzle_orm21.eq)(studentEnrollments3.academicYear, academicYear),
            (0, import_drizzle_orm21.eq)(studentEnrollments3.gradeLevel, gradeLevel),
            (0, import_drizzle_orm21.eq)(studentEnrollments3.className, className)
          )
        )
      ])
    );
    if (!assigned) {
      return res.status(403).json({ error: "Unauthorized class/subject mark submission." });
    }
    const sectionErr = validateTeacherGradeSection(teacher?.level, gradeLevel);
    if (sectionErr) {
      return res.status(403).json({ error: sectionErr });
    }
    const enrollmentMap = new Map(validEnrollments.map((e) => [e.enrollmentId, e]));
    const normalizedMap = /* @__PURE__ */ new Map();
    for (const item of entries) {
      const enrollmentId = Number(item.enrollmentId);
      const validEnr = enrollmentId ? enrollmentMap.get(enrollmentId) : void 0;
      if (!validEnr) {
        return res.status(400).json({
          error: `One or more student records do not belong to ${gradeLevel} ${className} (${academicYear}).`
        });
      }
      const isAbsent = Boolean(item.absent);
      const rawScore = String(item.score ?? "").trim();
      let numericScore = 0;
      if (!isAbsent && rawScore !== "") {
        numericScore = Number(rawScore);
        if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
          return res.status(400).json({
            error: `Invalid score '${rawScore}'. Marks must be between 0 and 100.`
          });
        }
      }
      normalizedMap.set(enrollmentId, { validEnr, isAbsent, rawScore, numericScore });
    }
    const orderedItems = Array.from(normalizedMap.entries()).sort(([a], [b]) => a - b).map(([, val]) => val);
    const deleteEnrollmentIds = [];
    const upsertRows = [];
    for (const item of orderedItems) {
      if (!item.isAbsent && item.rawScore === "") {
        deleteEnrollmentIds.push(item.validEnr.enrollmentId);
      } else {
        upsertRows.push({
          schoolId,
          enrollmentId: item.validEnr.enrollmentId,
          studentId: item.validEnr.studentId,
          studentIdNumber: item.validEnr.studentIdNumber,
          teacherId,
          subjectId,
          className: item.validEnr.className,
          academicYear,
          term,
          assessmentType,
          score: item.numericScore,
          absent: item.isAbsent ? 1 : 0,
          enteredBy: teacherId
        });
      }
    }
    const CHUNK_SIZE = 20;
    await withDbRetry(async () => {
      await db.transaction(async (tx) => {
        if (deleteEnrollmentIds.length > 0) {
          for (let i = 0; i < deleteEnrollmentIds.length; i += CHUNK_SIZE) {
            const chunkIds = deleteEnrollmentIds.slice(i, i + CHUNK_SIZE);
            await tx.delete(marks3).where(
              (0, import_drizzle_orm21.and)(
                (0, import_drizzle_orm21.eq)(marks3.schoolId, schoolId),
                (0, import_drizzle_orm21.eq)(marks3.subjectId, subjectId),
                (0, import_drizzle_orm21.eq)(marks3.term, term),
                (0, import_drizzle_orm21.eq)(marks3.academicYear, academicYear),
                (0, import_drizzle_orm21.eq)(marks3.assessmentType, assessmentType),
                (0, import_drizzle_orm21.inArray)(marks3.enrollmentId, chunkIds)
              )
            );
          }
        }
        if (upsertRows.length > 0) {
          for (let i = 0; i < upsertRows.length; i += CHUNK_SIZE) {
            const chunk = upsertRows.slice(i, i + CHUNK_SIZE);
            await upsertMarksChunk(tx, marks3, chunk);
          }
        }
      });
    });
    res.json({
      success: true,
      savedCount: upsertRows.length,
      deletedCount: deleteEnrollmentIds.length
    });
  } catch (err) {
    sendServerError(res, "Batch mark save failed:", err);
  }
});
teacherRouter.delete("/marks/reset", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const academicYear = String(req.body?.academicYear ?? "").trim();
    const term = String(req.body?.term ?? "").trim();
    const assessmentType = String(req.body?.assessmentType ?? "").trim();
    const gradeLevel = String(req.body?.gradeLevel ?? "").trim();
    const className = String(req.body?.className ?? "").trim();
    const subjectId = Number(req.body?.subjectId || 0);
    if (!academicYear || !term || !assessmentType || !gradeLevel || !className || !subjectId) {
      return res.status(400).json({ error: "All filter fields are required to reset marks." });
    }
    const [assigned] = await db.select().from(teacherAssignments3).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(teacherAssignments3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.teacherId, teacherId),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.className, className),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.subjectId, subjectId)
      )
    ).limit(1);
    if (!assigned) {
      return res.status(403).json({ error: "You are not assigned to reset this class or subject." });
    }
    const classEnrollments = await db.select({ id: studentEnrollments3.id }).from(studentEnrollments3).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.academicYear, academicYear),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.className, className)
      )
    );
    if (classEnrollments.length === 0) {
      return res.json({ success: true, deletedCount: 0 });
    }
    await db.delete(marks3).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(marks3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(marks3.academicYear, academicYear),
        (0, import_drizzle_orm21.eq)(marks3.term, term),
        (0, import_drizzle_orm21.eq)(marks3.subjectId, subjectId),
        (0, import_drizzle_orm21.eq)(marks3.assessmentType, assessmentType),
        (0, import_drizzle_orm21.inArray)(
          marks3.enrollmentId,
          classEnrollments.map((e) => e.id)
        )
      )
    );
    res.json({ success: true });
  } catch (err) {
    sendServerError(res, "Reset teacher marks failed:", err);
  }
});
teacherRouter.get("/progress", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const gradeLevel = String(req.query.gradeLevel ?? "").trim();
    const className = String(req.query.className ?? "").trim();
    const subjectId = Number(req.query.subjectId || 0);
    const assessmentType = String(req.query.assessmentType ?? "Test 1").trim();
    const [assigned] = await db.select().from(teacherAssignments3).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(teacherAssignments3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.teacherId, teacherId),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.className, className),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.subjectId, subjectId)
      )
    ).limit(1);
    if (!assigned) {
      return res.status(403).json({ error: "Not assigned to this class/subject." });
    }
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm21.eq)(schools3.id, schoolId)).limit(1);
    const [teacher] = await db.select().from(teachers3).where((0, import_drizzle_orm21.eq)(teachers3.id, teacherId)).limit(1);
    const [subject] = await db.select().from(subjects3).where((0, import_drizzle_orm21.eq)(subjects3.id, subjectId)).limit(1);
    const stuRows = await db.select({
      enrollmentId: studentEnrollments3.id,
      studentId: students3.id,
      studentIdNumber: students3.studentIdNumber,
      fullName: students3.fullName,
      gender: students3.gender
    }).from(studentEnrollments3).innerJoin(students3, (0, import_drizzle_orm21.eq)(studentEnrollments3.studentId, students3.id)).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.academicYear, academicYear),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.className, className)
      )
    ).orderBy((0, import_drizzle_orm21.asc)(students3.fullName));
    const allMarks = stuRows.length > 0 ? await db.select().from(marks3).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(marks3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(marks3.subjectId, subjectId),
        (0, import_drizzle_orm21.eq)(marks3.term, term),
        (0, import_drizzle_orm21.eq)(marks3.academicYear, academicYear),
        (0, import_drizzle_orm21.inArray)(
          marks3.enrollmentId,
          stuRows.map((s) => s.enrollmentId)
        )
      )
    ) : [];
    const administered = ASSESSMENT_TYPES.filter(
      (a) => allMarks.some((m) => m.assessmentType === a)
    );
    const activeAssessments = administered.length > 0 ? [...administered] : ["End of Term Test"];
    const isPrimary = isPrimaryGrade(gradeLevel);
    const rows = stuRows.map((s) => {
      const sMarks = allMarks.filter((m) => m.enrollmentId === s.enrollmentId);
      const map = {};
      for (const m of sMarks) {
        map[m.assessmentType] = {
          score: m.score,
          absent: m.absent,
          assessmentType: m.assessmentType
        };
      }
      const singleMark = map[assessmentType];
      const singleScoreDisplay = !singleMark ? "-" : singleMark.absent === 1 ? "ABS" : String(singleMark.score ?? "-");
      let singleGrade = "-";
      let singleRemark = "-";
      if (singleMark?.absent === 1) {
        singleRemark = "Absent";
      } else if (singleMark && singleMark.score !== null) {
        const sc = Number(singleMark.score);
        if (isPrimary) {
          if (sc >= 75) {
            singleGrade = "Div 1";
            singleRemark = "Excellent";
          } else if (sc >= 60) {
            singleGrade = "Div 2";
            singleRemark = "Very Good";
          } else if (sc >= 50) {
            singleGrade = "Div 3";
            singleRemark = "Good";
          } else if (sc >= 40) {
            singleGrade = "Div 4";
            singleRemark = "Average";
          } else {
            singleGrade = "Fail";
            singleRemark = "Below Average";
          }
        } else {
          const secInfo = getGradeAndPoint(sc, false);
          singleGrade = secInfo.point;
          singleRemark = secInfo.grade;
        }
      }
      const average = calculateSubjectAverage(map, activeAssessments);
      const gradeInfo = getGradeAndPoint(average, isPrimary);
      return {
        ...s,
        test1: formatAssessmentMark(map["Test 1"]),
        test2: formatAssessmentMark(map["Test 2"]),
        endOfTerm: formatAssessmentMark(map["End of Term Test"]),
        singleScoreDisplay,
        singleGrade,
        singleRemark,
        average,
        ...gradeInfo
      };
    });
    const boys = rows.filter((r) => !r.gender.toLowerCase().startsWith("f"));
    const girls = rows.filter((r) => r.gender.toLowerCase().startsWith("f"));
    const calcStats = (list) => {
      const sat = list.filter((r) => typeof r.average === "number");
      const passed = sat.filter((r) => r.passed);
      return {
        enrolled: list.length,
        sat: sat.length,
        passed: passed.length,
        passRate: sat.length > 0 ? Math.round(passed.length / sat.length * 1e3) / 10 : 0,
        mean: sat.length > 0 ? Math.round(
          sat.reduce((a, b) => a + Number(b.average), 0) / sat.length * 10
        ) / 10 : 0
      };
    };
    res.json({
      school: {
        schoolName: school?.schoolName ?? "School",
        district: school?.district ?? ""
      },
      teacherName: toUpperName(teacher?.fullName ?? ""),
      subjectName: subject?.subjectName ?? "",
      isPrimary,
      activeAssessments,
      rows: rows.map((r) => ({
        ...r,
        fullName: toUpperName(r.fullName)
      })),
      summary: {
        overall: calcStats(rows),
        boys: calcStats(boys),
        girls: calcStats(girls)
      }
    });
  } catch (err) {
    sendServerError(res, "Teacher progress fetch failed:", err);
  }
});
teacherRouter.get("/analysis", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const academicYear = String(req.query.academicYear ?? "2026").trim();
    const term = String(req.query.term ?? "Term 1").trim();
    const gradeLevel = String(req.query.gradeLevel ?? "").trim();
    const className = String(req.query.className ?? "").trim();
    const assessmentType = String(req.query.assessmentType ?? "Test 1").trim();
    if (!gradeLevel || !className) {
      return res.status(400).json({ error: "Grade level and class stream are required." });
    }
    const scheme = getTeacherAnalysisScheme(gradeLevel);
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm21.eq)(schools3.id, schoolId)).limit(1);
    const [teacher] = await db.select().from(teachers3).where((0, import_drizzle_orm21.eq)(teachers3.id, teacherId)).limit(1);
    const assignedSubjects = await db.select({
      subjectId: subjects3.id,
      subjectName: subjects3.subjectName,
      shortName: subjects3.shortName
    }).from(teacherAssignments3).innerJoin(subjects3, (0, import_drizzle_orm21.eq)(teacherAssignments3.subjectId, subjects3.id)).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(teacherAssignments3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.teacherId, teacherId),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm21.eq)(teacherAssignments3.className, className)
      )
    ).orderBy((0, import_drizzle_orm21.asc)(subjects3.subjectName));
    const classStudents = await db.select({
      enrollmentId: studentEnrollments3.id,
      gender: students3.gender
    }).from(studentEnrollments3).innerJoin(students3, (0, import_drizzle_orm21.eq)(studentEnrollments3.studentId, students3.id)).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(studentEnrollments3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.academicYear, academicYear),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.gradeLevel, gradeLevel),
        (0, import_drizzle_orm21.eq)(studentEnrollments3.className, className)
      )
    );
    const enrMap = new Map(classStudents.map((s) => [s.enrollmentId, s]));
    const mEntered = classStudents.filter((s) => !s.gender.toLowerCase().startsWith("f")).length;
    const fEntered = classStudents.filter((s) => s.gender.toLowerCase().startsWith("f")).length;
    const subIds = assignedSubjects.map((s) => s.subjectId);
    const enrIds = classStudents.map((s) => s.enrollmentId);
    const markRows = subIds.length > 0 && enrIds.length > 0 ? await db.select().from(marks3).where(
      (0, import_drizzle_orm21.and)(
        (0, import_drizzle_orm21.eq)(marks3.schoolId, schoolId),
        (0, import_drizzle_orm21.eq)(marks3.academicYear, academicYear),
        (0, import_drizzle_orm21.eq)(marks3.term, term),
        (0, import_drizzle_orm21.eq)(marks3.assessmentType, assessmentType),
        (0, import_drizzle_orm21.inArray)(marks3.subjectId, subIds),
        (0, import_drizzle_orm21.inArray)(marks3.enrollmentId, enrIds)
      )
    ) : [];
    const rows = assignedSubjects.map((sub) => {
      const subMarks = markRows.filter((m) => m.subjectId === sub.subjectId);
      const dist = {};
      for (const lbl of scheme.labels) dist[lbl] = { m: 0, f: 0 };
      let mSat = 0;
      let fSat = 0;
      for (const mk of subMarks) {
        const enr = enrMap.get(mk.enrollmentId);
        if (!enr || mk.score === null || isAbsentMark(mk.score, mk.absent)) continue;
        const gen = enr.gender.toLowerCase().startsWith("f") ? "f" : "m";
        if (gen === "f") fSat++;
        else mSat++;
        const score = Math.max(0, Math.min(100, Math.round(Number(mk.score))));
        for (const lbl of scheme.labels) {
          const [minS, maxS] = scheme.ranges[lbl];
          if (score >= minS && score <= maxS) {
            dist[lbl][gen]++;
            break;
          }
        }
      }
      const mAbs = Math.max(0, mEntered - mSat);
      const fAbs = Math.max(0, fEntered - fSat);
      const totalSat = mSat + fSat;
      let p1 = 0;
      let p2 = 0;
      scheme.labels.forEach((lbl, idx) => {
        const sum = dist[lbl].m + dist[lbl].f;
        if (idx < scheme.limit1) p1 += sum;
        if (idx < scheme.limit2) p2 += sum;
      });
      return {
        subjectId: sub.subjectId,
        subjectName: sub.subjectName,
        shortName: sub.shortName,
        mEnt: mEntered,
        fEnt: fEntered,
        mSat,
        fSat,
        mAbs,
        fAbs,
        dist,
        pass1Count: p1,
        pass2Count: p2,
        pass1Rate: totalSat > 0 ? Math.round(p1 / totalSat * 1e3) / 10 : 0,
        pass2Rate: totalSat > 0 ? Math.round(p2 / totalSat * 1e3) / 10 : 0
      };
    });
    res.json({
      school: {
        schoolName: school?.schoolName ?? "School",
        district: school?.district ?? ""
      },
      teacherName: toUpperName(teacher?.fullName ?? ""),
      scheme: {
        labels: scheme.labels,
        passLabel1: scheme.passLabel1,
        passLabel2: scheme.passLabel2
      },
      rows
    });
  } catch (err) {
    sendServerError(res, "Teacher analysis fetch failed:", err);
  }
});
teacherRouter.get("/analytics/comparison", requireAuth, async (req, res) => {
  if (!requireRole(req, res, "teacher")) return;
  try {
    const schoolId = req.dbUser.linkedSchoolId;
    const teacherId = req.dbUser.linkedEntityId;
    const [school] = await db.select().from(schools3).where((0, import_drizzle_orm21.eq)(schools3.id, schoolId)).limit(1);
    const comparison = await buildResultComparisonAnalysis({
      scopeLabel: `${school?.schoolName || "School"} \xB7 My Assigned Classes`,
      schoolIds: [schoolId],
      teacherId,
      academicYear: String(req.query.academicYear ?? "").trim() || void 0,
      gradeLevel: String(req.query.gradeLevel ?? "").trim() || void 0,
      assessmentType: String(req.query.assessmentType ?? "Consolidated").trim()
    });
    res.json(comparison);
  } catch (err) {
    sendServerError(res, "Teacher result comparison failed:", err);
  }
});

// src/app.ts
import_dotenv.default.config();
function createApiApp() {
  const app = (0, import_express12.default)();
  app.set("trust proxy", 1);
  app.use(import_express12.default.json({ limit: "2mb" }));
  app.get("/api", (_req, res) => {
    res.json({ status: "ok", service: "edulincore", dialect: DB_DIALECT });
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "edulincore", dialect: DB_DIALECT });
  });
  app.get("/api/health/db", async (_req, res) => {
    try {
      await ensureSeeded();
      const result = await withDbRetry(
        () => executeRawSql(
          isMysqlDialect() ? "SELECT CAST(COUNT(*) AS UNSIGNED) AS table_count FROM information_schema.tables WHERE table_schema = DATABASE()" : "SELECT COUNT(*)::int AS table_count FROM information_schema.tables WHERE table_schema = 'public'"
        )
      );
      const tableCount = Number(result.rows?.[0]?.table_count ?? 0);
      res.json({
        status: "ok",
        service: "edulincore",
        dialect: DB_DIALECT,
        database: "connected",
        tableCount
      });
    } catch (err) {
      console.error("Database health check failed:", err);
      res.status(503).json({
        status: "error",
        service: "edulincore",
        dialect: DB_DIALECT,
        database: "disconnected",
        error: "Cloud database is not configured or unreachable."
      });
    }
  });
  app.get("/edulincore-deploy-bundle.zip", (_req, res) => {
    const zipPath = import_path2.default.resolve(process.cwd(), "downloads", "edulincore-deploy-bundle.zip");
    if (!import_fs2.default.existsSync(zipPath)) {
      return res.status(404).json({ error: "Deployment bundle not generated yet." });
    }
    return res.download(zipPath, "edulincore-deploy-bundle.zip");
  });
  app.use("/api/public", publicRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/admin", adminRouter);
  app.use("/api/district-admin", districtAdminRouter);
  app.use("/api/peo", peoRouter);
  app.use("/api/debs", debsRouter);
  app.use("/api/headteacher", headteacherRouter);
  app.use("/api/it", itRouter);
  app.use("/api/teacher", teacherRouter);
  app.use("/api/student", studentRouter);
  app.use("/api/parent", parentRouter);
  app.use(
    (err, _req, res, _next) => {
      console.error("Unhandled Express error:", err);
      if (!res.headersSent) {
        res.status(500).json({ error: "An unexpected server error occurred." });
      }
    }
  );
  return app;
}

// src/vercel-entry.ts
var cachedApp = null;
function getApp() {
  if (!cachedApp) {
    cachedApp = createApiApp();
  }
  return cachedApp;
}
function sanitizeErrorMessage(err) {
  const raw = err instanceof Error ? err.message : String(err ?? "Unknown error");
  return raw.replace(/(postgres(?:ql)?|mysql2?):\/\/[^@\s]+@/gi, "$1://***:***@");
}
function normalizeVercelRequestUrl(req) {
  const rawUrl = req.url || "/";
  const qIndex = rawUrl.indexOf("?");
  if (qIndex === -1) return;
  const pathname = rawUrl.slice(0, qIndex);
  const queryString = rawUrl.slice(qIndex + 1);
  const params = new URLSearchParams(queryString);
  const rewrittenPath = params.get("__vercel_path");
  if (!rewrittenPath) return;
  params.delete("__vercel_path");
  const remainingQuery = params.toString();
  const targetPath = pathname === "/api" || pathname === "/api/" || pathname === "/api/index" || pathname === "/api/index.js" ? `/api/${rewrittenPath.replace(/^\/+/, "")}` : pathname;
  req.url = remainingQuery ? `${targetPath}?${remainingQuery}` : targetPath;
}
function handler(req, res) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    if (res.writableEnded) {
      finish();
      return;
    }
    res.once("finish", finish);
    res.once("close", finish);
    try {
      normalizeVercelRequestUrl(req);
      const app = getApp();
      app(req, res);
    } catch (err) {
      cachedApp = null;
      console.error("Unhandled API handler error:", err);
      const code = err && typeof err === "object" && "code" in err ? String(err.code || "") : "";
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(
          JSON.stringify({
            error: "An unexpected server error occurred. Verify DATABASE_URL / MYSQL_URL environment variables.",
            code: code || void 0,
            details: sanitizeErrorMessage(err)
          })
        );
      } else if (!res.writableEnded) {
        res.end();
      }
      finish();
    }
  });
}
