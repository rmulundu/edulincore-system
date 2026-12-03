import { executeRawSql, isMysqlDialect } from './index.ts';

let schemaPromise: Promise<void> | null = null;

const PG_SCHEMA_STATEMENTS = [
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
  )`,
];

const PG_UPGRADE_STATEMENTS = [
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
  `CREATE UNIQUE INDEX IF NOT EXISTS "schools_school_code_uq" ON "schools" (LOWER("school_code")) WHERE "school_code" IS NOT NULL AND TRIM("school_code") <> '' AND "is_deleted" = 0`,
];

const MYSQL_SCHEMA_STATEMENTS = [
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

const MYSQL_COLUMN_UPGRADES: Array<{
  table: string;
  column: string;
  ddl: string;
}> = [
  {
    table: 'schools',
    column: 'curriculum_mode',
    ddl: "ALTER TABLE `schools` ADD COLUMN `curriculum_mode` VARCHAR(64) NOT NULL DEFAULT 'DUAL'",
  },
  {
    table: 'student_enrollments',
    column: 'curriculum_type',
    ddl: 'ALTER TABLE `student_enrollments` ADD COLUMN `curriculum_type` VARCHAR(64) NULL',
  },
  {
    table: 'student_enrollments',
    column: 'cbc_pathway',
    ddl: 'ALTER TABLE `student_enrollments` ADD COLUMN `cbc_pathway` VARCHAR(128) NULL',
  },
  {
    table: 'grade_levels',
    column: 'curriculum_type',
    ddl: "ALTER TABLE `grade_levels` ADD COLUMN `curriculum_type` VARCHAR(64) NOT NULL DEFAULT 'CBC'",
  },
  {
    table: 'grade_levels',
    column: 'education_stage',
    ddl: 'ALTER TABLE `grade_levels` ADD COLUMN `education_stage` VARCHAR(64) NULL',
  },
  {
    table: 'subjects',
    column: 'curriculum_type',
    ddl: "ALTER TABLE `subjects` ADD COLUMN `curriculum_type` VARCHAR(64) NOT NULL DEFAULT 'BOTH'",
  },
  {
    table: 'subjects',
    column: 'category',
    ddl: 'ALTER TABLE `subjects` ADD COLUMN `category` VARCHAR(64) NULL',
  },
  {
    table: 'subjects',
    column: 'level_band',
    ddl: 'ALTER TABLE `subjects` ADD COLUMN `level_band` VARCHAR(64) NULL',
  },
  {
    table: 'admins',
    column: 'is_default_seeded',
    ddl: 'ALTER TABLE `admins` ADD COLUMN `is_default_seeded` INT NOT NULL DEFAULT 0',
  },
  {
    table: 'admins',
    column: 'setup_completed',
    ddl: 'ALTER TABLE `admins` ADD COLUMN `setup_completed` INT NOT NULL DEFAULT 0',
  },
  {
    table: 'admins',
    column: 'secret_code_hash',
    ddl: 'ALTER TABLE `admins` ADD COLUMN `secret_code_hash` TEXT NULL',
  },
  {
    table: 'admins',
    column: 'secret_code_updated_at',
    ddl: 'ALTER TABLE `admins` ADD COLUMN `secret_code_updated_at` TIMESTAMP NULL DEFAULT NULL',
  },
  {
    table: 'admins',
    column: 'secret_verify_attempts',
    ddl: 'ALTER TABLE `admins` ADD COLUMN `secret_verify_attempts` INT NOT NULL DEFAULT 0',
  },
  {
    table: 'admins',
    column: 'secret_locked_until',
    ddl: 'ALTER TABLE `admins` ADD COLUMN `secret_locked_until` TIMESTAMP NULL DEFAULT NULL',
  },
];

async function ensurePostgresSchemaReady(): Promise<void> {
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
  const row = check.rows?.[0] as
    | {
        cfg: string | null;
        zd: string | null;
        td: string | null;
        sl: string | null;
        has_school_mode: boolean;
        has_subject_curric: boolean;
        has_admin_setup: boolean;
      }
    | undefined;

  if (!row?.cfg || !row?.zd || !row?.td || !row?.sl) {
    for (const stmt of PG_SCHEMA_STATEMENTS) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const pgErr = err as { code?: string };
        if (pgErr?.code === '42501') {
          break;
        }
        throw err;
      }
    }
  }

  if (
    !row?.cfg ||
    !row?.zd ||
    !row?.td ||
    !row?.sl ||
    !row?.has_school_mode ||
    !row?.has_subject_curric ||
    !row?.has_admin_setup
  ) {
    for (const stmt of PG_UPGRADE_STATEMENTS) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const pgErr = err as { code?: string };
        if (pgErr?.code === '42501') {
          // Managed Cloud SQL runtime users do not own tables; Drizzle/UpdateSchema manages DDL.
          break;
        }
        throw err;
      }
    }
  } else {
    // Best-effort index/constraint sync when runtime user owns the tables (e.g., Neon Postgres)
    for (const stmt of [
      PG_UPGRADE_STATEMENTS[0],
      PG_UPGRADE_STATEMENTS[1],
      PG_UPGRADE_STATEMENTS[PG_UPGRADE_STATEMENTS.length - 1],
    ]) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const pgErr = err as { code?: string };
        if (pgErr?.code === '42501') {
          break;
        }
        throw err;
      }
    }
  }
}

async function ensureMysqlSchemaReady(): Promise<void> {
  const existingTablesResult = await executeRawSql(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
  `);
  const existingTables = new Set(
    existingTablesResult.rows.map((r) => String(r.table_name ?? r.TABLE_NAME ?? '').toLowerCase())
  );

  const requiredMarkerTables = [
    'users',
    'schools',
    'class_curriculum_configs',
    'zambia_districts',
    'trusted_devices',
    'social_links',
    'peo_directives',
  ];

  const needsCreate = requiredMarkerTables.some((name) => !existingTables.has(name));
  if (needsCreate) {
    for (const stmt of MYSQL_SCHEMA_STATEMENTS) {
      try {
        await executeRawSql(stmt);
      } catch (err) {
        const code = (err as { code?: string })?.code;
        if (code === 'ER_TABLEACCESS_DENIED_ERROR' || code === 'ER_DBACCESS_DENIED_ERROR') {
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
      (r) =>
        `${String(r.table_name ?? r.TABLE_NAME ?? '').toLowerCase()}.${String(
          r.column_name ?? r.COLUMN_NAME ?? ''
        ).toLowerCase()}`
    )
  );

  for (const upgrade of MYSQL_COLUMN_UPGRADES) {
    const key = `${upgrade.table}.${upgrade.column}`;
    if (columnKeys.has(key)) continue;
    try {
      await executeRawSql(upgrade.ddl);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (
        code === 'ER_DUP_FIELDNAME' ||
        code === 'ER_TABLEACCESS_DENIED_ERROR' ||
        code === 'ER_DBACCESS_DENIED_ERROR'
      ) {
        continue;
      }
      throw err;
    }
  }
}

export async function ensureSchemaReady(): Promise<void> {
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
