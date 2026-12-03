-- EduLinCore Complete MySQL 8+ / MariaDB Schema
-- Compatible with MySQL 5.7+, MySQL 8.0+, MariaDB 10.4+, PlanetScale, Aiven, AWS RDS, and cPanel phpMyAdmin.
-- Usage: CREATE DATABASE IF NOT EXISTS edulincore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; USE edulincore;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `uid` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `display_name` VARCHAR(191) NULL,
  `linked_role` VARCHAR(64) NULL,
  `linked_school_id` INT NULL,
  `linked_entity_id` INT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `users_uid_uq` (`uid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pricing_plans` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `plan_name` VARCHAR(191) NOT NULL,
  `plan_code` VARCHAR(128) NOT NULL,
  `price` DOUBLE NOT NULL DEFAULT 0,
  `billing_period` VARCHAR(64) NOT NULL DEFAULT 'term',
  `extra_months` INT NOT NULL DEFAULT 0,
  `description` TEXT NULL,
  `is_active` INT NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `pricing_plans_code_uq` (`plan_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) NULL,
  `password_hash` TEXT NOT NULL,
  `role_label` VARCHAR(128) NOT NULL DEFAULT 'Super Admin',
  `requires_reset` INT NOT NULL DEFAULT 0,
  `is_default_seeded` INT NOT NULL DEFAULT 0,
  `setup_completed` INT NOT NULL DEFAULT 0,
  `secret_code_hash` TEXT NULL,
  `secret_code_updated_at` TIMESTAMP NULL DEFAULT NULL,
  `secret_verify_attempts` INT NOT NULL DEFAULT 0,
  `secret_locked_until` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `admins_email_uq` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `trusted_devices` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `device_token_hash` VARCHAR(191) NOT NULL,
  `role` VARCHAR(64) NOT NULL,
  `school_id` INT NULL,
  `entity_id` INT NOT NULL,
  `display_name` VARCHAR(191) NOT NULL,
  `identity_label` VARCHAR(191) NOT NULL,
  `school_name` VARCHAR(191) NULL,
  `school_code` VARCHAR(64) NULL,
  `stay_signed_in` INT NOT NULL DEFAULT 1,
  `last_used_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `trusted_devices_token_hash_idx` (`device_token_hash`),
  INDEX `trusted_devices_role_entity_idx` (`role`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `social_links` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `firebase_uid` VARCHAR(191) NOT NULL,
  `provider` VARCHAR(64) NOT NULL DEFAULT 'google',
  `email` VARCHAR(191) NOT NULL,
  `display_name` VARCHAR(191) NULL,
  `role` VARCHAR(64) NOT NULL,
  `school_id` INT NULL,
  `entity_id` INT NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `social_links_uid_idx` (`firebase_uid`),
  INDEX `social_links_email_idx` (`email`),
  INDEX `social_links_role_entity_idx` (`role`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `zambia_districts` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `province` VARCHAR(128) NOT NULL,
  `district_name` VARCHAR(128) NOT NULL,
  `is_custom` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `zambia_districts_prov_dist_uq` (`province`, `district_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `schools` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `pricing_plan_id` INT NULL,
  `school_name` VARCHAR(191) NOT NULL,
  `school_code` VARCHAR(64) NULL,
  `school_level` VARCHAR(64) NOT NULL DEFAULT 'secondary',
  `curriculum_mode` VARCHAR(64) NOT NULL DEFAULT 'DUAL',
  `district` VARCHAR(128) NULL,
  `province` VARCHAR(128) NULL,
  `class_naming_system` VARCHAR(64) NULL,
  `class_naming_type` VARCHAR(64) NULL,
  `class_naming_custom` VARCHAR(191) NULL,
  `grade_setup_done` INT NOT NULL DEFAULT 0,
  `is_deleted` INT NOT NULL DEFAULT 0,
  `is_suspended` INT NOT NULL DEFAULT 0,
  `suspension_reason` TEXT NULL,
  `suspended_at` TIMESTAMP NULL DEFAULT NULL,
  `compliance_status` VARCHAR(64) NOT NULL DEFAULT 'compliant',
  `compliance_notes` TEXT NULL,
  `last_checked_at` TIMESTAMP NULL DEFAULT NULL,
  `is_demo` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `schools_school_code_idx` (`school_code`),
  CONSTRAINT `schools_pricing_plan_fk` FOREIGN KEY (`pricing_plan_id`) REFERENCES `pricing_plans`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `headteachers` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `gender` VARCHAR(32) NOT NULL DEFAULT 'Male',
  `password_hash` TEXT NOT NULL,
  `requires_reset` INT NOT NULL DEFAULT 0,
  `must_change_password` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `headteachers_school_idx` (`school_id`),
  CONSTRAINT `headteachers_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `school_it` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `gender` VARCHAR(32) NOT NULL DEFAULT 'Male',
  `role_type` VARCHAR(64) NOT NULL DEFAULT 'primary',
  `is_active` INT NOT NULL DEFAULT 1,
  `password_hash` TEXT NOT NULL,
  `force_password_change` INT NOT NULL DEFAULT 0,
  `requires_reset` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `school_it_school_idx` (`school_id`),
  CONSTRAINT `school_it_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `teachers` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `gender` VARCHAR(32) NOT NULL DEFAULT 'Male',
  `level` VARCHAR(64) NOT NULL DEFAULT 'secondary',
  `password_hash` TEXT NOT NULL,
  `requires_reset` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `teachers_school_idx` (`school_id`),
  CONSTRAINT `teachers_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `students` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `student_id_number` VARCHAR(64) NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `gender` VARCHAR(32) NOT NULL,
  `dob` VARCHAR(64) NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'active',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `students_school_id_num_idx` (`school_id`, `student_id_number`),
  CONSTRAINT `students_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parents` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `relationship` VARCHAR(64) NOT NULL DEFAULT 'Parent/Guardian',
  `password_hash` TEXT NOT NULL,
  `requires_reset` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `parents_school_idx` (`school_id`),
  CONSTRAINT `parents_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `parent_students` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `parent_id` INT NOT NULL,
  `student_id` INT NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `parent_students_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE,
  CONSTRAINT `parent_students_parent_fk` FOREIGN KEY (`parent_id`) REFERENCES `parents`(`id`) ON DELETE CASCADE,
  CONSTRAINT `parent_students_student_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `student_enrollments` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `student_id` INT NOT NULL,
  `school_id` INT NOT NULL,
  `academic_year` VARCHAR(32) NOT NULL,
  `grade_level` VARCHAR(64) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `curriculum_type` VARCHAR(64) NULL,
  `cbc_pathway` VARCHAR(128) NULL,
  `promotion_status` VARCHAR(64) NOT NULL DEFAULT 'Pending',
  `verification_status` VARCHAR(64) NOT NULL DEFAULT 'Verified',
  `enrolled_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `enrollments_school_year_grade_class_idx` (`school_id`, `academic_year`, `grade_level`, `class_name`),
  INDEX `enrollments_school_student_idx` (`school_id`, `student_id`),
  CONSTRAINT `student_enrollments_student_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `student_enrollments_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `grade_levels` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `grade_name` VARCHAR(64) NOT NULL,
  `curriculum_type` VARCHAR(64) NOT NULL DEFAULT 'CBC',
  `education_stage` VARCHAR(64) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `grade_levels_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `class_names` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `class_names_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `class_curriculum_configs` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `grade_level` VARCHAR(64) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `curriculum_type` VARCHAR(64) NOT NULL DEFAULT 'CBC',
  `education_stage` VARCHAR(64) NULL,
  `cbc_pathway` VARCHAR(128) NULL,
  `selected_subjects_json` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `class_curriculum_school_idx` (`school_id`),
  UNIQUE KEY `class_curriculum_configs_school_grade_class_uq` (`school_id`, `grade_level`, `class_name`),
  CONSTRAINT `class_curriculum_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `subjects` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `subject_name` VARCHAR(191) NOT NULL,
  `short_name` VARCHAR(64) NOT NULL,
  `curriculum_type` VARCHAR(64) NOT NULL DEFAULT 'BOTH',
  `category` VARCHAR(64) NULL,
  `level_band` VARCHAR(64) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `subjects_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `teacher_assignments` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `teacher_id` INT NOT NULL,
  `subject_id` INT NOT NULL,
  `grade_level` VARCHAR(64) NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `assignments_lookup_idx` (`school_id`, `teacher_id`, `grade_level`, `class_name`, `subject_id`),
  CONSTRAINT `teacher_assignments_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE,
  CONSTRAINT `teacher_assignments_teacher_fk` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `teacher_assignments_subject_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `marks` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `enrollment_id` INT NOT NULL,
  `student_id` INT NOT NULL,
  `student_id_number` VARCHAR(64) NULL,
  `teacher_id` INT NULL,
  `subject_id` INT NOT NULL,
  `class_name` VARCHAR(64) NOT NULL,
  `academic_year` VARCHAR(32) NOT NULL,
  `term` VARCHAR(32) NOT NULL,
  `assessment_type` VARCHAR(64) NOT NULL,
  `score` DOUBLE NOT NULL DEFAULT 0,
  `absent` INT NOT NULL DEFAULT 0,
  `entered_by` INT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `marks_unique_assessment_idx` (`enrollment_id`, `subject_id`, `term`, `academic_year`, `assessment_type`, `school_id`),
  INDEX `marks_school_period_subject_idx` (`school_id`, `academic_year`, `term`, `assessment_type`, `subject_id`),
  INDEX `marks_school_student_idx` (`school_id`, `student_id`),
  CONSTRAINT `marks_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE,
  CONSTRAINT `marks_enrollment_fk` FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments`(`id`) ON DELETE CASCADE,
  CONSTRAINT `marks_student_fk` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
  CONSTRAINT `marks_teacher_fk` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `marks_subject_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `school_payments` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `pricing_plan_id` INT NULL,
  `billing_period` VARCHAR(64) NOT NULL,
  `academic_year` VARCHAR(32) NOT NULL,
  `term_name` VARCHAR(64) NULL,
  `amount_due` DOUBLE NOT NULL DEFAULT 0,
  `amount_paid` DOUBLE NOT NULL DEFAULT 0,
  `payment_status` VARCHAR(64) NOT NULL DEFAULT 'pending',
  `payment_date` VARCHAR(64) NULL,
  `payment_method` VARCHAR(64) NULL,
  `payment_reference` VARCHAR(191) NULL,
  `notes` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `school_payments_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE,
  CONSTRAINT `school_payments_plan_fk` FOREIGN KEY (`pricing_plan_id`) REFERENCES `pricing_plans`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `school_payment_submissions` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `school_id` INT NOT NULL,
  `school_payment_id` INT NULL,
  `amount` DOUBLE NOT NULL,
  `transaction_reference` VARCHAR(191) NOT NULL,
  `payment_message` TEXT NULL,
  `payment_date` VARCHAR(64) NULL,
  `submitted_by` INT NULL,
  `submitted_role` VARCHAR(64) NOT NULL,
  `submitted_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `verification_status` VARCHAR(64) NOT NULL DEFAULT 'pending',
  `verification_notes` TEXT NULL,
  CONSTRAINT `school_payment_sub_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE,
  CONSTRAINT `school_payment_sub_payment_fk` FOREIGN KEY (`school_payment_id`) REFERENCES `school_payments`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_audit_logs` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `admin_id` INT NULL,
  `admin_name` VARCHAR(191) NOT NULL,
  `actor_role` VARCHAR(64) NOT NULL DEFAULT 'admin',
  `scope_district` VARCHAR(128) NULL,
  `action` VARCHAR(128) NOT NULL,
  `target_type` VARCHAR(128) NOT NULL,
  `target_id` INT NULL,
  `target_name` VARCHAR(191) NULL,
  `details` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `district_admins` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) NULL,
  `district` VARCHAR(128) NOT NULL,
  `province` VARCHAR(128) NULL,
  `office_title` VARCHAR(191) NOT NULL DEFAULT 'District System Administrator',
  `password_hash` TEXT NOT NULL,
  `requires_reset` INT NOT NULL DEFAULT 0,
  `is_active` INT NOT NULL DEFAULT 1,
  `is_demo` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `district_admins_email_uq` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `debs_officers` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) NULL,
  `district` VARCHAR(128) NOT NULL,
  `province` VARCHAR(128) NULL,
  `office_title` VARCHAR(191) NOT NULL DEFAULT 'District Education Board Secretary',
  `password_hash` TEXT NOT NULL,
  `requires_reset` INT NOT NULL DEFAULT 0,
  `is_active` INT NOT NULL DEFAULT 1,
  `is_demo` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `debs_officers_email_uq` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `demo_version_requests` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `requester_name` VARCHAR(191) NOT NULL,
  `organization_name` VARCHAR(191) NOT NULL,
  `organization_type` VARCHAR(64) NOT NULL DEFAULT 'school_secondary',
  `district` VARCHAR(128) NULL,
  `email` VARCHAR(191) NULL,
  `phone_number` VARCHAR(64) NOT NULL,
  `demo_role_used` VARCHAR(64) NULL,
  `message` TEXT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'new',
  `admin_notes` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `debs_followups` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `debs_officer_id` INT NULL,
  `school_id` INT NOT NULL,
  `district` VARCHAR(128) NOT NULL,
  `academic_year` VARCHAR(32) NOT NULL,
  `term` VARCHAR(32) NOT NULL,
  `category` VARCHAR(128) NOT NULL,
  `subject_or_grade` VARCHAR(128) NULL,
  `priority` VARCHAR(32) NOT NULL DEFAULT 'high',
  `status` VARCHAR(32) NOT NULL DEFAULT 'open',
  `notes` TEXT NOT NULL,
  `school_response` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT `debs_followups_officer_fk` FOREIGN KEY (`debs_officer_id`) REFERENCES `debs_officers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `debs_followups_school_fk` FOREIGN KEY (`school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `peo_officers` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone_number` VARCHAR(64) NULL,
  `province` VARCHAR(128) NOT NULL,
  `office_title` VARCHAR(191) NOT NULL DEFAULT 'Provincial Education Officer (PEO)',
  `password_hash` TEXT NOT NULL,
  `requires_reset` INT NOT NULL DEFAULT 0,
  `is_active` INT NOT NULL DEFAULT 1,
  `is_demo` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `peo_officers_email_uq` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `peo_directives` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `peo_officer_id` INT NULL,
  `province` VARCHAR(128) NOT NULL,
  `target_district` VARCHAR(128) NULL,
  `target_school_id` INT NULL,
  `academic_year` VARCHAR(32) NOT NULL,
  `term` VARCHAR(32) NOT NULL,
  `category` VARCHAR(128) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `priority` VARCHAR(32) NOT NULL DEFAULT 'high',
  `status` VARCHAR(32) NOT NULL DEFAULT 'issued',
  `directive_text` TEXT NOT NULL,
  `response_text` TEXT NULL,
  `due_date` VARCHAR(64) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `resolved_at` TIMESTAMP NULL DEFAULT NULL,
  CONSTRAINT `peo_directives_officer_fk` FOREIGN KEY (`peo_officer_id`) REFERENCES `peo_officers`(`id`) ON DELETE SET NULL,
  CONSTRAINT `peo_directives_school_fk` FOREIGN KEY (`target_school_id`) REFERENCES `schools`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
