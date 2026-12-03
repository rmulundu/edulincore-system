-- EduLinCore Cloud PostgreSQL Schema & Starter Data (Vercel Storage / Neon / Supabase)
-- Matches src/db/schema.ts (all 25 tables) 1-to-1.
-- Note: On Vercel, `scripts/vercel-db-sync.mjs` runs `drizzle-kit push` automatically during build.
-- You can also paste this file into the Neon or Supabase SQL Editor if you want to create & seed tables manually.

BEGIN;

CREATE TABLE IF NOT EXISTS "users" (
  "id" SERIAL PRIMARY KEY,
  "uid" TEXT NOT NULL UNIQUE,
  "email" TEXT NOT NULL,
  "display_name" TEXT,
  "linked_role" TEXT,
  "linked_school_id" INTEGER,
  "linked_entity_id" INTEGER,
  "created_at" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "pricing_plans" (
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
);

CREATE TABLE IF NOT EXISTS "admins" (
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
);

CREATE TABLE IF NOT EXISTS "trusted_devices" (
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
);
CREATE INDEX IF NOT EXISTS "trusted_devices_token_hash_idx" ON "trusted_devices" ("device_token_hash");
CREATE INDEX IF NOT EXISTS "trusted_devices_role_entity_idx" ON "trusted_devices" ("role", "entity_id");

CREATE TABLE IF NOT EXISTS "social_links" (
  "id" SERIAL PRIMARY KEY,
  "firebase_uid" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT 'google',
  "email" TEXT NOT NULL,
  "display_name" TEXT,
  "role" TEXT NOT NULL,
  "school_id" INTEGER,
  "entity_id" INTEGER NOT NULL,
  "created_at" TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "social_links_uid_idx" ON "social_links" ("firebase_uid");
CREATE INDEX IF NOT EXISTS "social_links_email_idx" ON "social_links" ("email");
CREATE INDEX IF NOT EXISTS "social_links_role_entity_idx" ON "social_links" ("role", "entity_id");

CREATE TABLE IF NOT EXISTS "schools" (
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
);
CREATE UNIQUE INDEX IF NOT EXISTS "schools_school_code_uq" ON "schools" (LOWER("school_code")) WHERE "is_deleted" = 0 AND "school_code" IS NOT NULL AND TRIM("school_code") <> '';

CREATE TABLE IF NOT EXISTS "zambia_districts" (
  "id" SERIAL PRIMARY KEY,
  "province" TEXT NOT NULL,
  "district_name" TEXT NOT NULL,
  "is_custom" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS "zambia_districts_prov_dist_uq" ON "zambia_districts" (LOWER("province"), LOWER("district_name"));

CREATE TABLE IF NOT EXISTS "headteachers" (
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
);
CREATE INDEX IF NOT EXISTS "headteachers_school_idx" ON "headteachers" ("school_id");

CREATE TABLE IF NOT EXISTS "school_it" (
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
);
CREATE INDEX IF NOT EXISTS "school_it_school_idx" ON "school_it" ("school_id");

CREATE TABLE IF NOT EXISTS "teachers" (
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
);
CREATE INDEX IF NOT EXISTS "teachers_school_idx" ON "teachers" ("school_id");

CREATE TABLE IF NOT EXISTS "students" (
  "id" SERIAL PRIMARY KEY,
  "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
  "student_id_number" TEXT NOT NULL,
  "full_name" TEXT NOT NULL,
  "gender" TEXT NOT NULL,
  "dob" TEXT,
  "status" TEXT NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "students_school_id_num_idx" ON "students" ("school_id", "student_id_number");

CREATE TABLE IF NOT EXISTS "parents" (
  "id" SERIAL PRIMARY KEY,
  "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
  "full_name" TEXT NOT NULL,
  "email" TEXT,
  "phone_number" TEXT NOT NULL,
  "relationship" TEXT NOT NULL DEFAULT 'Parent/Guardian',
  "password_hash" TEXT NOT NULL,
  "requires_reset" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "parents_school_idx" ON "parents" ("school_id");

CREATE TABLE IF NOT EXISTS "parent_students" (
  "id" SERIAL PRIMARY KEY,
  "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
  "parent_id" INTEGER NOT NULL REFERENCES "parents"("id") ON DELETE CASCADE,
  "student_id" INTEGER NOT NULL REFERENCES "students"("id") ON DELETE CASCADE,
  "created_at" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "student_enrollments" (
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
);
CREATE INDEX IF NOT EXISTS "enrollments_school_year_grade_class_idx" ON "student_enrollments" ("school_id", "academic_year", "grade_level", "class_name");
CREATE INDEX IF NOT EXISTS "enrollments_school_student_idx" ON "student_enrollments" ("school_id", "student_id");

CREATE TABLE IF NOT EXISTS "grade_levels" (
  "id" SERIAL PRIMARY KEY,
  "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
  "grade_name" TEXT NOT NULL,
  "curriculum_type" TEXT NOT NULL DEFAULT 'CBC',
  "education_stage" TEXT,
  "created_at" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "class_names" (
  "id" SERIAL PRIMARY KEY,
  "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
  "class_name" TEXT NOT NULL,
  "created_at" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "class_curriculum_configs" (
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
);
CREATE INDEX IF NOT EXISTS "class_curriculum_school_idx" ON "class_curriculum_configs" ("school_id");
CREATE UNIQUE INDEX IF NOT EXISTS "class_curriculum_unique_idx" ON "class_curriculum_configs" ("school_id", LOWER("grade_level"), LOWER("class_name"));

CREATE TABLE IF NOT EXISTS "subjects" (
  "id" SERIAL PRIMARY KEY,
  "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
  "subject_name" TEXT NOT NULL,
  "short_name" TEXT NOT NULL,
  "curriculum_type" TEXT NOT NULL DEFAULT 'BOTH',
  "category" TEXT,
  "level_band" TEXT,
  "created_at" TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "teacher_assignments" (
  "id" SERIAL PRIMARY KEY,
  "school_id" INTEGER NOT NULL REFERENCES "schools"("id") ON DELETE CASCADE,
  "teacher_id" INTEGER NOT NULL REFERENCES "teachers"("id") ON DELETE CASCADE,
  "subject_id" INTEGER NOT NULL REFERENCES "subjects"("id") ON DELETE CASCADE,
  "grade_level" TEXT NOT NULL,
  "class_name" TEXT NOT NULL,
  "created_at" TIMESTAMP DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS "assignments_lookup_idx" ON "teacher_assignments" ("school_id", "teacher_id", "grade_level", "class_name", "subject_id");

CREATE TABLE IF NOT EXISTS "marks" (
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
);
CREATE UNIQUE INDEX IF NOT EXISTS "marks_unique_assessment_idx" ON "marks" ("enrollment_id", "subject_id", "term", "academic_year", "assessment_type", "school_id");
CREATE INDEX IF NOT EXISTS "marks_school_period_subject_idx" ON "marks" ("school_id", "academic_year", "term", "assessment_type", "subject_id");
CREATE INDEX IF NOT EXISTS "marks_school_student_idx" ON "marks" ("school_id", "student_id");

CREATE TABLE IF NOT EXISTS "school_payments" (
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
);

CREATE TABLE IF NOT EXISTS "school_payment_submissions" (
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
);

CREATE TABLE IF NOT EXISTS "admin_audit_logs" (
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
);

CREATE TABLE IF NOT EXISTS "district_admins" (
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
);

CREATE TABLE IF NOT EXISTS "debs_officers" (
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
);

CREATE TABLE IF NOT EXISTS "demo_version_requests" (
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
);

CREATE TABLE IF NOT EXISTS "debs_followups" (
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
);

CREATE TABLE IF NOT EXISTS "peo_officers" (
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
);

CREATE TABLE IF NOT EXISTS "peo_directives" (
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
);

-- Starter Seed Data (Super Admin + Pricing Plans; full school/demo seed also runs automatically on first API call)
INSERT INTO "pricing_plans" ("plan_name", "plan_code", "price", "billing_period", "extra_months", "description", "is_active", "sort_order")
VALUES
  ('Primary School Termly', 'PRI-TERM', 450, 'term', 0, 'Full primary school marks, report cards, and class analytics.', 1, 1),
  ('Secondary School Termly', 'SEC-TERM', 850, 'term', 0, 'Complete secondary grading, Best-6 aggregate, score sheets & analytics.', 1, 2),
  ('Combined Institution Annual', 'COMB-ANNUAL', 2800, 'annual', 1, 'Unified primary + secondary campus license with priority support.', 1, 3)
ON CONFLICT ("plan_code") DO NOTHING;

INSERT INTO "admins" ("full_name", "email", "phone_number", "password_hash", "role_label", "requires_reset", "is_default_seeded", "setup_completed")
VALUES
  ('Mulundu Minarm', 'admin@edulincore.com', '0977323918', '$2b$10$8R1YbvSwgokQiaTFVEp.pO0QoKgFfvlWTzlHHnNAJH6BvhotgzVra', 'Super Admin', 0, 1, 0)
ON CONFLICT ("email") DO NOTHING;

COMMIT;
