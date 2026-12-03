-- ============================================================================
-- EduLinCore Student Results Management System
-- Complete MySQL / MariaDB Database Schema & Starter Seed Data
-- Compatible with: XAMPP (MariaDB 10.4+), MySQL 8.0+, and PHP cPanel Hosting
-- Target Live Host: edulincore.site
--
-- XAMPP Import Instructions:
--   1. Open XAMPP Control Panel and start Apache + MySQL.
--   2. Open http://localhost/phpmyadmin
--   3. Click "Import" -> Choose this file -> Click "Go".
--   (On shared cPanel hosting where the database already exists, select your
--    database first and remove/comment the CREATE DATABASE / USE lines below.)
-- ============================================================================

SET NAMES utf8mb4;
SET SQL_MODE = 'NO_AUTO_VALUE_ON_ZERO';
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `edulincore_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `edulincore_db`;

-- ----------------------------------------------------------------------------
-- 1. Core Identity Mapping (optional Firebase/OAuth session linkage)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `uid` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `display_name` VARCHAR(191) DEFAULT NULL,
  `linked_role` VARCHAR(64) DEFAULT NULL,
  `linked_school_id` INT DEFAULT NULL,
  `linked_entity_id` INT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_uid_unique` (`uid`),
  KEY `users_email_idx` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. Institutional Pricing Plans (Tier 1: Super Admin Authority)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pricing_plans` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `plan_name` VARCHAR(191) NOT NULL,
  `plan_code` VARCHAR(64) NOT NULL,
  `price` DOUBLE NOT NULL DEFAULT 0,
  `billing_period` VARCHAR(32) NOT NULL DEFAULT 'term',
  `extra_months` INT NOT NULL DEFAULT 0,
  `description` TEXT DEFAULT NULL,
  `is_active` TINYINT NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `pricing_plans_code_unique` (`plan_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. Super Admins (Tier 1: Highest National Governance)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) DEFAULT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role_label` VARCHAR(120) NOT NULL DEFAULT 'Super Admin',
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `is_default_seeded` TINYINT NOT NULL DEFAULT 0,
  `setup_completed` TINYINT NOT NULL DEFAULT 0,
  `secret_code_hash` VARCHAR(255) DEFAULT NULL,
  `secret_code_updated_at` DATETIME DEFAULT NULL,
  `secret_verify_attempts` INT NOT NULL DEFAULT 0,
  `secret_locked_until` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `admins_email_unique` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `trusted_devices` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `device_token_hash` VARCHAR(191) NOT NULL,
  `role` VARCHAR(64) NOT NULL,
  `school_id` INT DEFAULT NULL,
  `entity_id` INT NOT NULL,
  `display_name` VARCHAR(191) NOT NULL,
  `identity_label` VARCHAR(191) NOT NULL,
  `school_name` VARCHAR(191) DEFAULT NULL,
  `school_code` VARCHAR(64) DEFAULT NULL,
  `stay_signed_in` TINYINT NOT NULL DEFAULT 1,
  `last_used_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `trusted_devices_token_hash_idx` (`device_token_hash`),
  KEY `trusted_devices_role_entity_idx` (`role`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `social_links` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `firebase_uid` VARCHAR(191) NOT NULL,
  `provider` VARCHAR(32) NOT NULL DEFAULT 'google',
  `email` VARCHAR(191) NOT NULL,
  `display_name` VARCHAR(191) DEFAULT NULL,
  `role` VARCHAR(64) NOT NULL,
  `school_id` INT DEFAULT NULL,
  `entity_id` INT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `social_links_uid_idx` (`firebase_uid`),
  KEY `social_links_email_idx` (`email`),
  KEY `social_links_role_entity_idx` (`role`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. Schools Registry
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `schools` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `pricing_plan_id` INT DEFAULT NULL,
  `school_name` VARCHAR(191) NOT NULL,
  `school_code` VARCHAR(64) DEFAULT NULL,
  `school_level` VARCHAR(32) NOT NULL DEFAULT 'secondary',
  `curriculum_mode` VARCHAR(16) NOT NULL DEFAULT 'DUAL',
  `district` VARCHAR(120) DEFAULT NULL,
  `province` VARCHAR(120) DEFAULT NULL,
  `class_naming_system` VARCHAR(64) DEFAULT NULL,
  `class_naming_type` VARCHAR(64) DEFAULT NULL,
  `class_naming_custom` VARCHAR(191) DEFAULT NULL,
  `grade_setup_done` TINYINT NOT NULL DEFAULT 0,
  `is_deleted` TINYINT NOT NULL DEFAULT 0,
  `is_suspended` TINYINT NOT NULL DEFAULT 0,
  `suspension_reason` TEXT DEFAULT NULL,
  `suspended_at` DATETIME DEFAULT NULL,
  `compliance_status` VARCHAR(64) NOT NULL DEFAULT 'compliant',
  `compliance_notes` TEXT DEFAULT NULL,
  `last_checked_at` DATETIME DEFAULT NULL,
  `is_demo` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `schools_name_idx` (`school_name`),
  KEY `schools_code_idx` (`school_code`),
  KEY `schools_district_idx` (`district`),
  KEY `schools_province_idx` (`province`),
  KEY `schools_pricing_plan_idx` (`pricing_plan_id`),
  CONSTRAINT `fk_schools_pricing_plan` FOREIGN KEY (`pricing_plan_id`) REFERENCES `pricing_plans` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `zambia_districts` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `province` VARCHAR(120) NOT NULL,
  `district_name` VARCHAR(120) NOT NULL,
  `is_custom` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `zambia_districts_prov_dist_uq` (`province`, `district_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Provincial Education Office - PEO (Tier 2: Provincial Oversight)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `peo_officers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) DEFAULT NULL,
  `province` VARCHAR(120) NOT NULL,
  `office_title` VARCHAR(191) NOT NULL DEFAULT 'Provincial Education Officer (PEO)',
  `password_hash` VARCHAR(255) NOT NULL,
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `is_active` TINYINT NOT NULL DEFAULT 1,
  `is_demo` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `peo_officers_email_unique` (`email`),
  KEY `peo_officers_province_idx` (`province`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `peo_directives` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `peo_officer_id` INT DEFAULT NULL,
  `province` VARCHAR(120) NOT NULL,
  `target_district` VARCHAR(120) DEFAULT NULL,
  `target_school_id` INT DEFAULT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `term` VARCHAR(32) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `priority` VARCHAR(32) NOT NULL DEFAULT 'high',
  `status` VARCHAR(32) NOT NULL DEFAULT 'issued',
  `directive_text` TEXT NOT NULL,
  `response_text` TEXT DEFAULT NULL,
  `due_date` VARCHAR(32) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `peo_directives_province_idx` (`province`),
  KEY `peo_directives_officer_idx` (`peo_officer_id`),
  KEY `peo_directives_school_idx` (`target_school_id`),
  CONSTRAINT `fk_peo_directives_officer` FOREIGN KEY (`peo_officer_id`) REFERENCES `peo_officers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_peo_directives_school` FOREIGN KEY (`target_school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. District System Admins (Tier 3: District Technical & Provisioning Ops)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `district_admins` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) DEFAULT NULL,
  `district` VARCHAR(120) NOT NULL,
  `province` VARCHAR(120) DEFAULT NULL,
  `office_title` VARCHAR(191) NOT NULL DEFAULT 'District System Administrator',
  `password_hash` VARCHAR(255) NOT NULL,
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `is_active` TINYINT NOT NULL DEFAULT 1,
  `is_demo` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `district_admins_email_unique` (`email`),
  KEY `district_admins_district_idx` (`district`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. DEBS Officers & Follow-Ups (Tier 4: District Academic & Inspection)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `debs_officers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) DEFAULT NULL,
  `district` VARCHAR(120) NOT NULL,
  `province` VARCHAR(120) DEFAULT NULL,
  `office_title` VARCHAR(191) NOT NULL DEFAULT 'District Education Board Secretary',
  `password_hash` VARCHAR(255) NOT NULL,
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `is_active` TINYINT NOT NULL DEFAULT 1,
  `is_demo` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `debs_officers_email_unique` (`email`),
  KEY `debs_officers_district_idx` (`district`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `debs_followups` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `debs_officer_id` INT DEFAULT NULL,
  `school_id` INT NOT NULL,
  `district` VARCHAR(120) NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `term` VARCHAR(32) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `subject_or_grade` VARCHAR(120) DEFAULT NULL,
  `priority` VARCHAR(32) NOT NULL DEFAULT 'high',
  `status` VARCHAR(32) NOT NULL DEFAULT 'open',
  `notes` TEXT NOT NULL,
  `school_response` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `debs_followups_school_idx` (`school_id`),
  KEY `debs_followups_district_idx` (`district`),
  CONSTRAINT `fk_debs_followups_officer` FOREIGN KEY (`debs_officer_id`) REFERENCES `debs_officers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_debs_followups_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. School Staff & Leadership (Tier 5: Headteachers, School IT, Teachers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `headteachers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `gender` VARCHAR(16) NOT NULL DEFAULT 'Male',
  `password_hash` VARCHAR(255) NOT NULL,
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `must_change_password` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `headteachers_school_idx` (`school_id`),
  CONSTRAINT `fk_headteachers_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `school_it` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `gender` VARCHAR(16) NOT NULL DEFAULT 'Male',
  `role_type` VARCHAR(32) NOT NULL DEFAULT 'primary',
  `is_active` TINYINT NOT NULL DEFAULT 1,
  `password_hash` VARCHAR(255) NOT NULL,
  `force_password_change` TINYINT NOT NULL DEFAULT 0,
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `school_it_school_idx` (`school_id`),
  CONSTRAINT `fk_school_it_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `teachers` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `gender` VARCHAR(16) NOT NULL DEFAULT 'Male',
  `level` VARCHAR(32) NOT NULL DEFAULT 'secondary',
  `password_hash` VARCHAR(255) NOT NULL,
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `teachers_school_idx` (`school_id`),
  CONSTRAINT `fk_teachers_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. Students, Parents, Enrollments & Curriculum Setup
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `students` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `student_id_number` VARCHAR(64) NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `gender` VARCHAR(16) NOT NULL,
  `dob` VARCHAR(32) DEFAULT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `students_school_id_num_idx` (`school_id`, `student_id_number`),
  CONSTRAINT `fk_students_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parents` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `relationship` VARCHAR(64) NOT NULL DEFAULT 'Parent/Guardian',
  `password_hash` VARCHAR(255) NOT NULL,
  `requires_reset` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `parents_school_idx` (`school_id`),
  CONSTRAINT `fk_parents_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parent_students` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `parent_id` INT NOT NULL,
  `student_id` INT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `parent_students_school_idx` (`school_id`),
  KEY `parent_students_parent_idx` (`parent_id`),
  KEY `parent_students_student_idx` (`student_id`),
  CONSTRAINT `fk_parent_students_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_parent_students_parent` FOREIGN KEY (`parent_id`) REFERENCES `parents` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_parent_students_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_enrollments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `student_id` INT NOT NULL,
  `school_id` INT NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `grade_level` VARCHAR(64) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `curriculum_type` VARCHAR(16) DEFAULT NULL,
  `cbc_pathway` VARCHAR(120) DEFAULT NULL,
  `promotion_status` VARCHAR(32) NOT NULL DEFAULT 'Pending',
  `verification_status` VARCHAR(32) NOT NULL DEFAULT 'Verified',
  `enrolled_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `enrollments_school_year_grade_class_idx` (`school_id`, `academic_year`, `grade_level`, `class_name`),
  KEY `enrollments_school_student_idx` (`school_id`, `student_id`),
  CONSTRAINT `fk_enrollments_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_enrollments_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `grade_levels` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `grade_name` VARCHAR(64) NOT NULL,
  `curriculum_type` VARCHAR(16) NOT NULL DEFAULT 'CBC',
  `education_stage` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `grade_levels_school_idx` (`school_id`),
  CONSTRAINT `fk_grade_levels_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `class_names` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `class_names_school_idx` (`school_id`),
  CONSTRAINT `fk_class_names_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `class_curriculum_configs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `grade_level` VARCHAR(64) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `curriculum_type` VARCHAR(16) NOT NULL DEFAULT 'CBC',
  `education_stage` VARCHAR(64) DEFAULT NULL,
  `cbc_pathway` VARCHAR(120) DEFAULT NULL,
  `selected_subjects_json` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `class_curriculum_school_idx` (`school_id`),
  UNIQUE KEY `class_curriculum_unique_idx` (`school_id`, `grade_level`, `class_name`),
  CONSTRAINT `fk_class_curriculum_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subjects` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `subject_name` VARCHAR(120) NOT NULL,
  `short_name` VARCHAR(32) NOT NULL,
  `curriculum_type` VARCHAR(16) NOT NULL DEFAULT 'BOTH',
  `category` VARCHAR(64) DEFAULT NULL,
  `level_band` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `subjects_school_idx` (`school_id`),
  CONSTRAINT `fk_subjects_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `teacher_assignments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `teacher_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `grade_level` VARCHAR(64) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `assignments_lookup_idx` (`school_id`, `teacher_id`, `grade_level`, `class_name`, `subject_id`),
  CONSTRAINT `fk_assignments_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assignments_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_assignments_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marks` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `enrollment_id` INT NOT NULL,
  `student_id` INT NOT NULL,
  `student_id_number` VARCHAR(64) DEFAULT NULL,
  `teacher_id` INT DEFAULT NULL,
  `subject_id` INT NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `term` VARCHAR(32) NOT NULL,
  `assessment_type` VARCHAR(64) NOT NULL,
  `score` DOUBLE NOT NULL DEFAULT 0,
  `absent` TINYINT NOT NULL DEFAULT 0,
  `entered_by` INT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `marks_unique_assessment_idx` (`enrollment_id`, `subject_id`, `term`, `academic_year`, `assessment_type`, `school_id`),
  KEY `marks_school_period_subject_idx` (`school_id`, `academic_year`, `term`, `assessment_type`, `subject_id`),
  KEY `marks_school_student_idx` (`school_id`, `student_id`),
  CONSTRAINT `fk_marks_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_marks_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_marks_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_marks_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_marks_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. Billing, Audit Logs & Demo Version Requests
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `school_payments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `pricing_plan_id` INT DEFAULT NULL,
  `billing_period` VARCHAR(64) NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `term_name` VARCHAR(32) DEFAULT NULL,
  `amount_due` DOUBLE NOT NULL DEFAULT 0,
  `amount_paid` DOUBLE NOT NULL DEFAULT 0,
  `payment_status` VARCHAR(32) NOT NULL DEFAULT 'pending',
  `payment_date` VARCHAR(32) DEFAULT NULL,
  `payment_method` VARCHAR(64) DEFAULT NULL,
  `payment_reference` VARCHAR(120) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `school_payments_school_idx` (`school_id`),
  CONSTRAINT `fk_school_payments_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_school_payments_plan` FOREIGN KEY (`pricing_plan_id`) REFERENCES `pricing_plans` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `school_payment_submissions` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `school_payment_id` INT DEFAULT NULL,
  `amount` DOUBLE NOT NULL,
  `transaction_reference` VARCHAR(120) NOT NULL,
  `payment_message` TEXT DEFAULT NULL,
  `payment_date` VARCHAR(32) DEFAULT NULL,
  `submitted_by` INT DEFAULT NULL,
  `submitted_role` VARCHAR(64) NOT NULL,
  `submitted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `verification_status` VARCHAR(32) NOT NULL DEFAULT 'pending',
  `verification_notes` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `payment_submissions_school_idx` (`school_id`),
  CONSTRAINT `fk_payment_submissions_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_payment_submissions_payment` FOREIGN KEY (`school_payment_id`) REFERENCES `school_payments` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_audit_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `admin_id` INT DEFAULT NULL,
  `admin_name` VARCHAR(191) NOT NULL,
  `actor_role` VARCHAR(64) NOT NULL DEFAULT 'admin',
  `scope_district` VARCHAR(120) DEFAULT NULL,
  `action` VARCHAR(120) NOT NULL,
  `target_type` VARCHAR(64) NOT NULL,
  `target_id` INT DEFAULT NULL,
  `target_name` VARCHAR(191) DEFAULT NULL,
  `details` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `audit_logs_actor_role_idx` (`actor_role`),
  KEY `audit_logs_scope_district_idx` (`scope_district`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `demo_version_requests` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `requester_name` VARCHAR(191) NOT NULL,
  `organization_name` VARCHAR(191) NOT NULL,
  `organization_type` VARCHAR(64) NOT NULL DEFAULT 'school_secondary',
  `district` VARCHAR(120) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `demo_role_used` VARCHAR(64) DEFAULT NULL,
  `message` TEXT DEFAULT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'new',
  `admin_notes` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- STARTER & DEMO SEED DATA (Idempotent INSERT IGNORE)
-- Default Passwords:
--   Super Admin (admin@edulincore.com): admin123
--   All Demo Accounts (demo.*):        demo123
--   Live Staff Accounts:               123456
-- ============================================================================

INSERT IGNORE INTO `pricing_plans`
  (`id`, `plan_name`, `plan_code`, `price`, `billing_period`, `extra_months`, `description`, `is_active`, `sort_order`)
VALUES
  (1, 'Primary School Termly', 'PRI-TERM', 450, 'term', 0, 'Full primary school marks, report cards, and class analytics.', 1, 1),
  (2, 'Secondary School Termly', 'SEC-TERM', 850, 'term', 0, 'Complete secondary grading, Best-6 aggregate, score sheets & analytics.', 1, 2),
  (3, 'Combined Institution Annual', 'COMB-ANNUAL', 2800, 'annual', 1, 'Unified primary + secondary campus license with priority support.', 1, 3);

INSERT IGNORE INTO `admins`
  (`id`, `full_name`, `email`, `phone_number`, `password_hash`, `role_label`, `requires_reset`, `is_default_seeded`, `setup_completed`)
VALUES
  (1, 'Mulundu Minarm', 'admin@edulincore.com', '0977323918', '$2b$10$8R1YbvSwgokQiaTFVEp.pO0QoKgFfvlWTzlHHnNAJH6BvhotgzVra', 'Super Admin', 0, 1, 0);

INSERT IGNORE INTO `schools`
  (`id`, `pricing_plan_id`, `school_name`, `school_code`, `school_level`, `district`, `province`, `class_naming_system`, `class_naming_type`, `grade_setup_done`, `is_demo`)
VALUES
  (1, 2, 'Mansa Secondary School', 'MNS-001', 'secondary', 'Mansa', 'Luapula', 'Alphabetical', 'Letters', 1, 0),
  (2, 1, 'Mansa Basic School', 'MNB-002', 'primary', 'Mansa', 'Luapula', 'Numeric', 'Numbers', 1, 0),
  (3, 3, 'EduLinCore Demo Combined School', 'DEMO-001', 'combined', 'Demo District', 'Demo Province', 'Alphabetical', 'Letters', 1, 1);

INSERT IGNORE INTO `peo_officers`
  (`id`, `full_name`, `email`, `phone_number`, `province`, `office_title`, `password_hash`, `requires_reset`, `is_active`, `is_demo`)
VALUES
  (1, 'CHANDA Mutale', 'peo@luapula.edu.zm', '0977900900', 'Luapula', 'Provincial Education Officer (PEO)', '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O', 0, 1, 0),
  (2, 'MUSONDA Kapembwa (Demo PEO)', 'demo.peo@edulincore.com', '0970000050', 'Demo Province', 'Provincial Education Officer (Demo)', '$2b$10$olao8Wtb2.nCFaii3dHzFOMjTPHTyjH0EFRhh6doMhnRKKYfj0y3K', 0, 1, 1);

INSERT IGNORE INTO `district_admins`
  (`id`, `full_name`, `email`, `phone_number`, `district`, `province`, `office_title`, `password_hash`, `requires_reset`, `is_active`, `is_demo`)
VALUES
  (1, 'PHIRI Emmanuel', 'districtadmin@mansa.edu.zm', '0977850850', 'Mansa', 'Luapula', 'District System Administrator', '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O', 0, 1, 0),
  (2, 'KABWE Esther', 'districtadmin@samfya.edu.zm', '0977850860', 'Samfya', 'Luapula', 'District System Administrator', '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O', 0, 1, 0),
  (3, 'TEMBO Mwila (Demo District Admin)', 'demo.districtadmin@edulincore.com', '0970000040', 'Demo District', 'Demo Province', 'District System Administrator (Demo)', '$2b$10$olao8Wtb2.nCFaii3dHzFOMjTPHTyjH0EFRhh6doMhnRKKYfj0y3K', 0, 1, 1);

INSERT IGNORE INTO `debs_officers`
  (`id`, `full_name`, `email`, `phone_number`, `district`, `province`, `office_title`, `password_hash`, `requires_reset`, `is_active`, `is_demo`)
VALUES
  (1, 'KALUBA Mwape', 'debs@mansa.edu.zm', '0977800800', 'Mansa', 'Luapula', 'District Education Board Secretary (DEBS)', '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O', 0, 1, 0),
  (2, 'MWAMBA Chileshe (Demo DEBS)', 'demo.debs@edulincore.com', '0970000030', 'Demo District', 'Demo Province', 'District Education Board Secretary (Demo)', '$2b$10$olao8Wtb2.nCFaii3dHzFOMjTPHTyjH0EFRhh6doMhnRKKYfj0y3K', 0, 1, 1);

INSERT IGNORE INTO `headteachers`
  (`id`, `school_id`, `full_name`, `email`, `phone_number`, `gender`, `password_hash`, `requires_reset`, `must_change_password`)
VALUES
  (1, 1, 'BWALYA Chomba', 'head@mansasec.edu.zm', '0977100100', 'Male', '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O', 0, 0),
  (2, 3, 'MULENGA Chanda (Demo Head)', 'demo.head@edulincore.com', '0970000001', 'Male', '$2b$10$olao8Wtb2.nCFaii3dHzFOMjTPHTyjH0EFRhh6doMhnRKKYfj0y3K', 0, 0);

INSERT IGNORE INTO `school_it`
  (`id`, `school_id`, `full_name`, `email`, `phone_number`, `gender`, `role_type`, `is_active`, `password_hash`)
VALUES
  (1, 1, 'KASONGO Beatrice', 'it@mansasec.edu.zm', '0977200200', 'Female', 'primary', 1, '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O'),
  (2, 3, 'TEMBO Mutale (Demo IT)', 'demo.it@edulincore.com', '0970000002', 'Female', 'primary', 1, '$2b$10$olao8Wtb2.nCFaii3dHzFOMjTPHTyjH0EFRhh6doMhnRKKYfj0y3K');

INSERT IGNORE INTO `teachers`
  (`id`, `school_id`, `full_name`, `email`, `phone_number`, `gender`, `level`, `password_hash`)
VALUES
  (1, 1, 'LUNGU Moses', 'teacher@mansasec.edu.zm', '0977300300', 'Male', 'secondary', '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O'),
  (2, 3, 'BANDA Kelvin (Demo Teacher)', 'demo.teacher@edulincore.com', '0970000003', 'Male', 'secondary', '$2b$10$olao8Wtb2.nCFaii3dHzFOMjTPHTyjH0EFRhh6doMhnRKKYfj0y3K');

INSERT IGNORE INTO `grade_levels` (`id`, `school_id`, `grade_name`) VALUES
  (1, 1, 'Form 1'), (2, 1, 'Form 2'), (3, 1, 'Form 3'),
  (4, 3, 'Grade 7'), (5, 3, 'Form 1'), (6, 3, 'Form 3');

INSERT IGNORE INTO `class_names` (`id`, `school_id`, `class_name`) VALUES
  (1, 1, 'A'), (2, 1, 'B'),
  (3, 3, 'A'), (4, 3, 'B');

INSERT IGNORE INTO `subjects` (`id`, `school_id`, `subject_name`, `short_name`) VALUES
  (1, 1, 'Mathematics', 'MATH'),
  (2, 1, 'English Language', 'ENG'),
  (3, 1, 'Physics', 'PHY'),
  (4, 3, 'Mathematics', 'MATH'),
  (5, 3, 'English Language', 'ENG');

INSERT IGNORE INTO `teacher_assignments`
  (`id`, `school_id`, `teacher_id`, `subject_id`, `grade_level`, `class_name`)
VALUES
  (1, 1, 1, 1, 'Form 3', 'A'),
  (2, 1, 1, 2, 'Form 3', 'A'),
  (3, 3, 2, 4, 'Form 3', 'A'),
  (4, 3, 2, 5, 'Form 3', 'A');

INSERT IGNORE INTO `students`
  (`id`, `school_id`, `student_id_number`, `full_name`, `gender`, `dob`, `status`)
VALUES
  (1, 1, '2610001', 'CHALWE AGGNESS', 'Female', '2009-04-12', 'active'),
  (2, 1, '2610002', 'MWANSA DAVID', 'Male', '2009-08-21', 'active'),
  (3, 3, '2630001', 'PHIRI NATASHA', 'Female', '2009-06-15', 'active');

INSERT IGNORE INTO `student_enrollments`
  (`id`, `student_id`, `school_id`, `academic_year`, `grade_level`, `class_name`, `promotion_status`, `verification_status`)
VALUES
  (1, 1, 1, '2025', 'Form 2', 'A', 'Promoted', 'Verified'),
  (2, 1, 1, '2026', 'Form 3', 'A', 'Pending', 'Verified'),
  (3, 2, 1, '2026', 'Form 3', 'A', 'Pending', 'Verified'),
  (4, 3, 3, '2026', 'Form 3', 'A', 'Pending', 'Verified');

INSERT IGNORE INTO `parents`
  (`id`, `school_id`, `full_name`, `email`, `phone_number`, `relationship`, `password_hash`)
VALUES
  (1, 1, 'CHALWE Mary', 'parent@mansasec.edu.zm', '0977500500', 'Mother', '$2b$10$03Mw9sOJgbfRGmsc4VLasu0p88kFiEidzxfGvyj8YrKgbl56ohA/O'),
  (2, 3, 'PHIRI Grace (Demo Parent)', 'demo.parent@edulincore.com', '0970000010', 'Parent/Guardian', '$2b$10$olao8Wtb2.nCFaii3dHzFOMjTPHTyjH0EFRhh6doMhnRKKYfj0y3K');

INSERT IGNORE INTO `parent_students` (`id`, `school_id`, `parent_id`, `student_id`) VALUES
  (1, 1, 1, 1),
  (2, 3, 2, 3);

INSERT IGNORE INTO `marks`
  (`id`, `school_id`, `enrollment_id`, `student_id`, `student_id_number`, `teacher_id`, `subject_id`, `class_name`, `academic_year`, `term`, `assessment_type`, `score`, `absent`, `entered_by`)
VALUES
  (1, 1, 1, 1, '2610001', 1, 1, 'A', '2025', 'Term 1', 'End of Term Test', 74, 0, 1),
  (2, 1, 2, 1, '2610001', 1, 1, 'A', '2026', 'Term 1', 'End of Term Test', 82, 0, 1),
  (3, 1, 2, 1, '2610001', 1, 2, 'A', '2026', 'Term 1', 'End of Term Test', 79, 0, 1),
  (4, 1, 3, 2, '2610002', 1, 1, 'A', '2026', 'Term 1', 'End of Term Test', 68, 0, 1),
  (5, 3, 4, 3, '2630001', 2, 4, 'A', '2026', 'Term 1', 'End of Term Test', 85, 0, 2);

SET FOREIGN_KEY_CHECKS = 1;
