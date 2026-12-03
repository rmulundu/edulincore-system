export type PortalRole =
  | 'admin'
  | 'peo'
  | 'district_admin'
  | 'debs'
  | 'headteacher'
  | 'school_it'
  | 'teacher'
  | 'parent'
  | 'student';

export interface PortalSession {
  role: PortalRole;
  schoolId: number | null;
  schoolName: string;
  schoolCode?: string | null;
  schoolLevel: string | null;
  district?: string | null;
  province?: string | null;
  entityId: number;
  isDemo?: boolean;
  isSuspended?: boolean;
  suspensionReason?: string | null;
  profile: {
    id: number;
    fullName: string;
    email?: string | null;
    phoneNumber?: string | null;
    roleLabel?: string | null;
    roleType?: string | null;
    officeTitle?: string | null;
    district?: string | null;
    province?: string | null;
    level?: string | null;
    studentIdNumber?: string | null;
    gender?: string | null;
    relationship?: string | null;
    requiresReset?: number;
    setupCompleted?: number;
    isDefaultSeeded?: number;
    hasSecretCode?: boolean;
  };
}

export interface RememberedDeviceAccount {
  id: number;
  role: PortalRole;
  schoolId: number | null;
  entityId: number;
  displayName: string;
  identityLabel: string;
  schoolName: string | null;
  schoolCode: string | null;
  staySignedIn: number;
  lastUsedAt: string | null;
  isSuspended?: boolean;
}

export interface SocialMatchOption {
  role: PortalRole;
  schoolId: number | null;
  entityId: number;
  displayName: string;
  identityLabel: string;
  schoolName: string;
  schoolCode: string | null;
}

export interface SocialLinkedAccount {
  id: number;
  email: string;
  displayName: string | null;
  provider: string;
  createdAt: string | null;
}

export interface DebsSubjectGenderRow {
  gender: 'Females' | 'Males' | 'Total';
  sat: number;
  gradePercentages: Record<string, number>;
  qualityPassRate: number;
  passRate: number;
}

export interface DebsSubjectDistributionItem {
  subjectName: string;
  shortName: string;
  schemeType: 'secondary' | 'primary';
  rows: [DebsSubjectGenderRow, DebsSubjectGenderRow, DebsSubjectGenderRow];
}

export interface DebsGenderComparisonItem {
  subjectName: string;
  shortName: string;
  schemeType: 'secondary' | 'primary';
  girlsSat: number;
  boysSat: number;
  girlsPassRate: number;
  boysPassRate: number;
  girlsQualityRate: number;
  boysQualityRate: number;
  overallPassRate: number;
}

export interface DebsGenderDisparityBreakdown {
  boysEnrolled: number;
  girlsEnrolled: number;
  boysSat: number;
  girlsSat: number;
  boysPassRate: number;
  girlsPassRate: number;
  passGap: number; // girlsPassRate - boysPassRate
  boysQualityRate: number;
  girlsQualityRate: number;
  qualityGap: number;
  boysMeanScore: number;
  girlsMeanScore: number;
  boysAbsentCount: number;
  girlsAbsentCount: number;
  boysAbsentRate: number;
  girlsAbsentRate: number;
  absentGap: number; // girlsAbsentRate - boysAbsentRate
}

export interface DebsGenderYearDisparity {
  academicYear: string;
  overall: DebsGenderDisparityBreakdown;
  primary: DebsGenderDisparityBreakdown;
  secondary: DebsGenderDisparityBreakdown;
}

export interface DebsGenderAbsenteeismTotals {
  boysEnrolled: number;
  girlsEnrolled: number;
  boysSat: number;
  girlsSat: number;
  boysAbsent: number;
  girlsAbsent: number;
  boysAbsentRate: number;
  girlsAbsentRate: number;
  absentGap: number;
}

export interface PartnerSchool {
  id: number;
  schoolName: string;
  schoolCode: string | null;
  schoolLevel: string;
  district: string | null;
  province: string | null;
  isSuspended: number;
}

export interface PricingPlan {
  id: number;
  planName: string;
  planCode: string;
  price: number;
  billingPeriod: string;
  extraMonths: number;
  description: string | null;
  isActive?: number;
}

export interface ReportSubjectRow {
  subjectId: number;
  subjectName: string;
  shortName: string;
  teacherShortName?: string;
  test1: string;
  test2: string;
  endOfTerm: string;
  average: number | 'X';
  grade: string;
  point: string;
  numericPoint: number | null;
  passed: boolean;
}

export interface StudentReportCard {
  enrollmentId: number;
  studentId: number;
  studentIdNumber: string;
  fullName: string;
  gender: string;
  dob?: string | null;
  gradeLevel: string;
  className: string;
  academicYear: string;
  term?: string;
  isPrimary: boolean;
  curriculumType?: 'OBC' | 'CBC';
  educationStage?: string | null;
  cbcPathway?: string | null;
  activeAssessments?: string[];
  subjects: ReportSubjectRow[];
  overallAverage: number | null;
  totalMarks?: number;
  outOfTotal?: number;
  subjectsRecorded?: number;
  subjectsAssessed?: number;
  subjectsPassed?: number;
  bestSixAggregate: number | null;
  certification?: 'Certificate' | 'Statement' | 'N/A';
  remark: string;
  position: number;
  totalInClass: number;
  schoolPosition?: number;
  schoolGradeCount?: number;
  school?: {
    schoolName: string;
    schoolCode?: string | null;
    district?: string | null;
    province?: string | null;
    schoolLevel?: string | null;
  } | null;
}

export interface ClassCurriculumConfigItem {
  id: number;
  schoolId: number;
  gradeLevel: string;
  className: string;
  curriculumType: 'OBC' | 'CBC';
  educationStage: string | null;
  cbcPathway: string | null;
  selectedSubjectsJson: string | null;
}

export interface LocationDirectoryResponse {
  provinces: string[];
  districtsByProvince: Record<string, string[]>;
}

export interface AnalysisBucketCount {
  m: number;
  f: number;
}

export interface AnalysisSubjectRow {
  subjectId: number;
  subjectName: string;
  shortName: string;
  mEnt: number;
  fEnt: number;
  mSat: number;
  fSat: number;
  mAbs: number;
  fAbs: number;
  dist: Record<string, AnalysisBucketCount>;
  pass1Rate: number;
  pass2Rate: number;
  pass1Count: number;
  pass2Count: number;
}

export interface ItAnalysisClassTable {
  className: string;
  rows: AnalysisSubjectRow[];
}

export interface YearComparisonPoint {
  academicYear: string;
  enrolledM: number;
  enrolledF: number;
  enrolledTotal: number;
  satEntries: number;
  absentEntries: number;
  absentRate: number;
  overallPassRate: number;
  qualityPassRate: number;
  meanScore: number;
  boysSat: number;
  girlsSat: number;
  boysPassRate: number;
  girlsPassRate: number;
  boysQualityRate: number;
  girlsQualityRate: number;
  boysMeanScore: number;
  girlsMeanScore: number;
  boysAbsentRate: number;
  girlsAbsentRate: number;
  genderGap: number;
}

export interface GradeTermGenderPoint {
  term: string;
  satEntries: number;
  absentEntries: number;
  absentRate: number;
  overallPassRate: number;
  qualityPassRate: number;
  meanScore: number;
  boysSat: number;
  girlsSat: number;
  boysPassRate: number;
  girlsPassRate: number;
  boysQualityRate: number;
  girlsQualityRate: number;
  boysMeanScore: number;
  girlsMeanScore: number;
  boysAbsentRate: number;
  girlsAbsentRate: number;
  genderGap: number;
}

export interface PeriodDeltaSummary {
  fromYear: string;
  toYear: string;
  passDelta: number;
  qualityDelta: number;
  meanDelta: number;
  absentDelta: number;
  boysPassDelta: number;
  girlsPassDelta: number;
}

export interface LearnerPersonalAnalysisSummary {
  studentName: string;
  studentIdNumber: string;
  gender: string;
  yearPoints: Array<{
    academicYear: string;
    gradeLevel: string;
    meanScore: number;
    passRate: number;
    subjectsSat: number;
    subjectsPassed: number;
  }>;
  termPoints: Array<{
    term: string;
    gradeLevel: string;
    meanScore: number;
    passRate: number;
    subjectsSat: number;
    subjectsPassed: number;
  }>;
  personalNarrative: string;
}

export interface ResultComparisonResponse {
  scopeLabel: string;
  assessmentType: string;
  availableYears: string[];
  availableGrades: string[];
  selectedTermYear: string;
  selectedGrade: string;
  schools?: Array<{ id: number; schoolName: string }>;
  selectedSchoolId?: number | null;
  yearComparison: YearComparisonPoint[];
  periodDelta: PeriodDeltaSummary | null;
  yearNarrative: string;
  yearGuidance: string[];
  gradeTermGender: GradeTermGenderPoint[];
  termGenderNarrative: string;
  termGenderGuidance: string[];
  learnerSummary?: LearnerPersonalAnalysisSummary | null;
}

export interface PeoDistrictComparisonItem {
  rank: number;
  district: string;
  schoolsCount: number;
  activeSchoolsCount: number;
  suspendedSchoolsCount: number;
  teachersCount: number;
  enrolledM: number;
  enrolledF: number;
  enrolledTotal: number;
  satEntries: number;
  absentEntries: number;
  absentRate: number;
  boysSat: number;
  girlsSat: number;
  boysPassRate: number;
  girlsPassRate: number;
  genderParityGap: number;
  qualityPassRate: number;
  overallPassRate: number;
  meanScore: number;
  assessmentCompletionRate: number;
  poorSubjectsCount: number;
  priorityLevel: 'Strong' | 'Monitor' | 'Priority Intervention';
}

export interface PeoDirectiveItem {
  id: number;
  peoOfficerId: number | null;
  province: string;
  targetDistrict: string | null;
  targetSchoolId: number | null;
  schoolName?: string | null;
  academicYear: string;
  term: string;
  category: string;
  title: string;
  priority: string;
  status: string;
  directiveText: string;
  responseText: string | null;
  dueDate: string | null;
  createdAt: string | null;
  resolvedAt: string | null;
}


