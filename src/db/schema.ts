import { isMysqlDialect } from './dialect.ts';
import * as mysqlSchema from './schema.mysql.ts';
import * as pgSchema from './schema.pg.ts';

const useMysql = isMysqlDialect();

export const users = (useMysql ? mysqlSchema.users : pgSchema.users) as unknown as typeof pgSchema.users;
export const pricingPlans = (
  useMysql ? mysqlSchema.pricingPlans : pgSchema.pricingPlans
) as unknown as typeof pgSchema.pricingPlans;
export const admins = (useMysql ? mysqlSchema.admins : pgSchema.admins) as unknown as typeof pgSchema.admins;
export const trustedDevices = (
  useMysql ? mysqlSchema.trustedDevices : pgSchema.trustedDevices
) as unknown as typeof pgSchema.trustedDevices;
export const socialLinks = (
  useMysql ? mysqlSchema.socialLinks : pgSchema.socialLinks
) as unknown as typeof pgSchema.socialLinks;
export const schools = (useMysql ? mysqlSchema.schools : pgSchema.schools) as unknown as typeof pgSchema.schools;
export const zambiaDistricts = (
  useMysql ? mysqlSchema.zambiaDistricts : pgSchema.zambiaDistricts
) as unknown as typeof pgSchema.zambiaDistricts;
export const headteachers = (
  useMysql ? mysqlSchema.headteachers : pgSchema.headteachers
) as unknown as typeof pgSchema.headteachers;
export const schoolIt = (
  useMysql ? mysqlSchema.schoolIt : pgSchema.schoolIt
) as unknown as typeof pgSchema.schoolIt;
export const teachers = (
  useMysql ? mysqlSchema.teachers : pgSchema.teachers
) as unknown as typeof pgSchema.teachers;
export const students = (
  useMysql ? mysqlSchema.students : pgSchema.students
) as unknown as typeof pgSchema.students;
export const parents = (useMysql ? mysqlSchema.parents : pgSchema.parents) as unknown as typeof pgSchema.parents;
export const parentStudents = (
  useMysql ? mysqlSchema.parentStudents : pgSchema.parentStudents
) as unknown as typeof pgSchema.parentStudents;
export const studentEnrollments = (
  useMysql ? mysqlSchema.studentEnrollments : pgSchema.studentEnrollments
) as unknown as typeof pgSchema.studentEnrollments;
export const gradeLevels = (
  useMysql ? mysqlSchema.gradeLevels : pgSchema.gradeLevels
) as unknown as typeof pgSchema.gradeLevels;
export const classNames = (
  useMysql ? mysqlSchema.classNames : pgSchema.classNames
) as unknown as typeof pgSchema.classNames;
export const classCurriculumConfigs = (
  useMysql ? mysqlSchema.classCurriculumConfigs : pgSchema.classCurriculumConfigs
) as unknown as typeof pgSchema.classCurriculumConfigs;
export const subjects = (
  useMysql ? mysqlSchema.subjects : pgSchema.subjects
) as unknown as typeof pgSchema.subjects;
export const teacherAssignments = (
  useMysql ? mysqlSchema.teacherAssignments : pgSchema.teacherAssignments
) as unknown as typeof pgSchema.teacherAssignments;
export const marks = (useMysql ? mysqlSchema.marks : pgSchema.marks) as unknown as typeof pgSchema.marks;
export const schoolPayments = (
  useMysql ? mysqlSchema.schoolPayments : pgSchema.schoolPayments
) as unknown as typeof pgSchema.schoolPayments;
export const schoolPaymentSubmissions = (
  useMysql ? mysqlSchema.schoolPaymentSubmissions : pgSchema.schoolPaymentSubmissions
) as unknown as typeof pgSchema.schoolPaymentSubmissions;
export const adminAuditLogs = (
  useMysql ? mysqlSchema.adminAuditLogs : pgSchema.adminAuditLogs
) as unknown as typeof pgSchema.adminAuditLogs;
export const districtAdmins = (
  useMysql ? mysqlSchema.districtAdmins : pgSchema.districtAdmins
) as unknown as typeof pgSchema.districtAdmins;
export const debsOfficers = (
  useMysql ? mysqlSchema.debsOfficers : pgSchema.debsOfficers
) as unknown as typeof pgSchema.debsOfficers;
export const demoVersionRequests = (
  useMysql ? mysqlSchema.demoVersionRequests : pgSchema.demoVersionRequests
) as unknown as typeof pgSchema.demoVersionRequests;
export const debsFollowups = (
  useMysql ? mysqlSchema.debsFollowups : pgSchema.debsFollowups
) as unknown as typeof pgSchema.debsFollowups;
export const peoOfficers = (
  useMysql ? mysqlSchema.peoOfficers : pgSchema.peoOfficers
) as unknown as typeof pgSchema.peoOfficers;
export const peoDirectives = (
  useMysql ? mysqlSchema.peoDirectives : pgSchema.peoDirectives
) as unknown as typeof pgSchema.peoDirectives;

export const debsFollowupsRelations = (
  useMysql ? mysqlSchema.debsFollowupsRelations : pgSchema.debsFollowupsRelations
) as unknown as typeof pgSchema.debsFollowupsRelations;
export const peoDirectivesRelations = (
  useMysql ? mysqlSchema.peoDirectivesRelations : pgSchema.peoDirectivesRelations
) as unknown as typeof pgSchema.peoDirectivesRelations;
export const pricingPlansRelations = (
  useMysql ? mysqlSchema.pricingPlansRelations : pgSchema.pricingPlansRelations
) as unknown as typeof pgSchema.pricingPlansRelations;
export const schoolsRelations = (
  useMysql ? mysqlSchema.schoolsRelations : pgSchema.schoolsRelations
) as unknown as typeof pgSchema.schoolsRelations;
export const studentsRelations = (
  useMysql ? mysqlSchema.studentsRelations : pgSchema.studentsRelations
) as unknown as typeof pgSchema.studentsRelations;
export const studentEnrollmentsRelations = (
  useMysql ? mysqlSchema.studentEnrollmentsRelations : pgSchema.studentEnrollmentsRelations
) as unknown as typeof pgSchema.studentEnrollmentsRelations;
export const teachersRelations = (
  useMysql ? mysqlSchema.teachersRelations : pgSchema.teachersRelations
) as unknown as typeof pgSchema.teachersRelations;
export const teacherAssignmentsRelations = (
  useMysql ? mysqlSchema.teacherAssignmentsRelations : pgSchema.teacherAssignmentsRelations
) as unknown as typeof pgSchema.teacherAssignmentsRelations;
export const marksRelations = (
  useMysql ? mysqlSchema.marksRelations : pgSchema.marksRelations
) as unknown as typeof pgSchema.marksRelations;
