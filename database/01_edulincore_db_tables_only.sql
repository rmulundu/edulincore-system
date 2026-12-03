-- phpMyAdmin / MySQL SQL Dump (Schema-Only Backup)
-- Database Name: `edulincore_db`
-- Target Host: Local XAMPP (MariaDB 10.4+ / MySQL 8.0+) & PHP Hosting (edulincore.site)
-- Import Rule: Keep table order or keep FOREIGN_KEY_CHECKS = 0 during restore.

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `edulincore_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `edulincore_db`;

START TRANSACTION;

-- 1. Core Users
DROP TABLE IF EXISTS `class_curriculum_configs`;
DROP TABLE IF EXISTS `zambia_districts`;
DROP TABLE IF EXISTS `peo_directives`;
DROP TABLE IF EXISTS `debs_followups`;
DROP TABLE IF EXISTS `school_payment_submissions`;
DROP TABLE IF EXISTS `school_payments`;
DROP TABLE IF EXISTS `marks`;
DROP TABLE IF EXISTS `teacher_assignments`;
DROP TABLE IF EXISTS `subjects`;
DROP TABLE IF EXISTS `class_names`;
DROP TABLE IF EXISTS `grade_levels`;
DROP TABLE IF EXISTS `student_enrollments`;
DROP TABLE IF EXISTS `parent_students`;
DROP TABLE IF EXISTS `parents`;
DROP TABLE IF EXISTS `students`;
DROP TABLE IF EXISTS `teachers`;
DROP TABLE IF EXISTS `school_it`;
DROP TABLE IF EXISTS `headteachers`;
DROP TABLE IF EXISTS `schools`;
DROP TABLE IF EXISTS `demo_version_requests`;
DROP TABLE IF EXISTS `admin_audit_logs`;
DROP TABLE IF EXISTS `debs_officers`;
DROP TABLE IF EXISTS `district_admins`;
DROP TABLE IF EXISTS `peo_officers`;
DROP TABLE IF EXISTS `social_links`;
DROP TABLE IF EXISTS `trusted_devices`;
DROP TABLE IF EXISTS `admins`;
DROP TABLE IF EXISTS `pricing_plans`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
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

-- 2. Pricing Plans (Super Admin Tier)
CREATE TABLE `pricing_plans` (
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

-- 3. Super Admins (Tier 1)
CREATE TABLE `admins` (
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

CREATE TABLE `trusted_devices` (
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

CREATE TABLE `social_links` (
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

-- 4. Provincial Education Officers - PEO (Tier 2)
CREATE TABLE `peo_officers` (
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

-- 5. District System Admins (Tier 3)
CREATE TABLE `district_admins` (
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

-- 6. DEBS Officers (Tier 4)
CREATE TABLE `debs_officers` (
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

-- 7. Audit Logs & Demo Requests
CREATE TABLE `admin_audit_logs` (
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

CREATE TABLE `demo_version_requests` (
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

-- 8. Schools (Parent to all Tier 5 School Tables)
CREATE TABLE `schools` (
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

CREATE TABLE `zambia_districts` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `province` VARCHAR(120) NOT NULL,
  `district_name` VARCHAR(120) NOT NULL,
  `is_custom` TINYINT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `zambia_districts_prov_dist_uq` (`province`, `district_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. School Leadership & Staff (Headteachers, School IT, Teachers)
CREATE TABLE `headteachers` (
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

CREATE TABLE `school_it` (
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

CREATE TABLE `teachers` (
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

-- 10. Students, Parents & Enrollments
CREATE TABLE `students` (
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

CREATE TABLE `parents` (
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

CREATE TABLE `parent_students` (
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

CREATE TABLE `student_enrollments` (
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

-- 11. Curriculum Setup & Marks
CREATE TABLE `grade_levels` (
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

CREATE TABLE `class_names` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `class_names_school_idx` (`school_id`),
  CONSTRAINT `fk_class_names_school` FOREIGN KEY (`school_id`) REFERENCES `schools` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `class_curriculum_configs` (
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

CREATE TABLE `subjects` (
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

CREATE TABLE `teacher_assignments` (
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

CREATE TABLE `marks` (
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

-- 12. Billing & Directives
CREATE TABLE `school_payments` (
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

CREATE TABLE `school_payment_submissions` (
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

CREATE TABLE `debs_followups` (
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

CREATE TABLE `peo_directives` (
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

SET FOREIGN_KEY_CHECKS = 1;
COMMIT;
