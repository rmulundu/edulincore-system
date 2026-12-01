-- phpMyAdmin / MySQL SQL Dump (Starter & Demo Data Backup)
-- Database Name: `edulincore_db`
-- Import AFTER `01_edulincore_db_tables_only.sql` (or use `edulincore_db_full_backup.sql`).

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

USE `edulincore_db`;

START TRANSACTION;

INSERT IGNORE INTO `pricing_plans`
  (`id`, `plan_name`, `plan_code`, `price`, `billing_period`, `extra_months`, `description`, `is_active`, `sort_order`)
VALUES
  (1, 'Primary School Termly', 'PRI-TERM', 450, 'term', 0, 'Full primary school marks, report cards, and class analytics.', 1, 1),
  (2, 'Secondary School Termly', 'SEC-TERM', 850, 'term', 0, 'Complete secondary grading, Best-6 aggregate, score sheets & analytics.', 1, 2),
  (3, 'Combined Institution Annual', 'COMB-ANNUAL', 2800, 'annual', 1, 'Unified primary + secondary campus license with priority support.', 1, 3);

INSERT IGNORE INTO `admins`
  (`id`, `full_name`, `email`, `phone_number`, `password_hash`, `role_label`, `requires_reset`)
VALUES
  (1, 'Mulundu Minarm', 'admin@edulincore.com', '0977323918', '$2b$10$8R1YbvSwgokQiaTFVEp.pO0QoKgFfvlWTzlHHnNAJH6BvhotgzVra', 'Super Admin', 0);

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
COMMIT;
