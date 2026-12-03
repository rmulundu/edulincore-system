export const ASSESSMENT_TYPES = ['Test 1', 'Test 2', 'End of Term Test'] as const;
export type AssessmentType = (typeof ASSESSMENT_TYPES)[number];

export const TERMS = ['Term 1', 'Term 2', 'Term 3'] as const;

export function isPrimaryGrade(gradeLevel: string): boolean {
  const value = gradeLevel.trim();
  if (!value || value === '77') return false;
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

export function isALevelGrade(gradeLevel: string): boolean {
  return /^form\s*[56]$/i.test(gradeLevel.trim());
}

/**
 * Official Zambian chronological grade ordering:
 * ECE -> Grade 1..7 -> Form 1..4 (O-Level) -> Form 5..6 (A-Level) -> Grade 8..12 (OBC)
 */
export function rankZambianGrade(gradeLevel: string): number {
  const v = gradeLevel.trim().toLowerCase();
  if (!v) return 9999;
  if (v === 'ece' || v.includes('nursery') || v.includes('reception')) return 0;
  const gradeMatch = v.match(/^(?:grade|g)\s*(\d+)$/i);
  if (gradeMatch) {
    const n = Number(gradeMatch[1]);
    if (n >= 1 && n <= 7) return 10 + n; // 11..17
    return 40 + n; // Grade 8..12 -> 48..52
  }
  const formMatch = v.match(/^form\s*(\d+)$/i);
  if (formMatch) {
    return 20 + Number(formMatch[1]); // Form 1..6 -> 21..26
  }
  if (/^\d+$/.test(v)) {
    const n = Number(v);
    return n <= 7 ? 10 + n : 40 + n;
  }
  return 500;
}

export function compareZambianGrades(a: string, b: string): number {
  const diff = rankZambianGrade(a) - rankZambianGrade(b);
  return diff !== 0 ? diff : a.localeCompare(b);
}

export function isAbsentMark(score: number | null | undefined, absent?: number | null): boolean {
  if (absent === 1) return true;
  if (score === null || score === undefined) return false;
  return Number(score) <= 0;
}

export interface MarkEntryLike {
  score: number | null;
  absent: number;
  assessmentType: string;
}

/**
 * EduLinCore Average Rule:
 * Denominator is the total number of assessments administered for the subject/class,
 * NOT the number of assessments the pupil sat. Absent (X) contributes 0 to numerator
 * while remaining in the denominator. If no present numeric marks exist, returns 'X'.
 */
export function calculateSubjectAverage(
  marksMap: Record<string, MarkEntryLike | undefined>,
  activeAssessments: string[]
): number | 'X' {
  const presentScores: number[] = [];

  for (const assessment of activeAssessments) {
    const entry = marksMap[assessment];
    if (!entry) continue;
    if (entry.absent === 1 || entry.score === null || entry.score === undefined) continue;
    const numeric = Number(entry.score);
    if (!Number.isFinite(numeric) || numeric <= 0) continue;
    presentScores.push(numeric);
  }

  if (presentScores.length === 0) return 'X';
  const count = activeAssessments.length;
  if (count <= 0) return 'X';

  const sum = presentScores.reduce((acc, v) => acc + v, 0);
  return Math.round(sum / count);
}

export function formatAssessmentMark(entry?: MarkEntryLike): string {
  if (!entry) return '-';
  if (entry.absent === 1 || entry.score === null || entry.score === undefined || Number(entry.score) <= 0) {
    return 'X';
  }
  return String(Math.round(Number(entry.score) * 10) / 10);
}

export function getGradeAndPoint(
  average: number | 'X',
  isPrimary: boolean
): { grade: string; point: string; numericPoint: number | null; passed: boolean } {
  if (average === 'X') {
    return { grade: 'ABSENT', point: 'X', numericPoint: null, passed: false };
  }

  if (isPrimary) {
    // Official Zambian Primary Grading Scale: Div 1 to Div 4 and Fail
    if (average >= 75) return { grade: 'EXCELLENT', point: 'Div 1', numericPoint: 1, passed: true };
    if (average >= 60) return { grade: 'VERY GOOD', point: 'Div 2', numericPoint: 2, passed: true };
    if (average >= 50) return { grade: 'GOOD', point: 'Div 3', numericPoint: 3, passed: true };
    if (average >= 40) return { grade: 'AVERAGE', point: 'Div 4', numericPoint: 4, passed: true };
    return { grade: 'FAIL', point: 'Fail', numericPoint: 5, passed: false };
  }

  // Zambian Secondary Grading Scale (1 to 9)
  if (average >= 75) return { grade: 'DISTINCTION', point: '1', numericPoint: 1, passed: true };
  if (average >= 70) return { grade: 'DISTINCTION', point: '2', numericPoint: 2, passed: true };
  if (average >= 65) return { grade: 'MERIT', point: '3', numericPoint: 3, passed: true };
  if (average >= 60) return { grade: 'MERIT', point: '4', numericPoint: 4, passed: true };
  if (average >= 55) return { grade: 'CREDIT', point: '5', numericPoint: 5, passed: true };
  if (average >= 50) return { grade: 'CREDIT', point: '6', numericPoint: 6, passed: true };
  if (average >= 45) return { grade: 'SATISFACTORY', point: '7', numericPoint: 7, passed: true };
  if (average >= 40) return { grade: 'SATISFACTORY', point: '8', numericPoint: 8, passed: true };
  return { grade: 'UNSATISFACTORY', point: '9', numericPoint: 9, passed: false };
}

export function getPrimaryEntryLabel(score: number, absent: boolean): string {
  if (absent) return 'ABS';
  if (score >= 75) return 'Div 1 (EXCELLENT)';
  if (score >= 60) return 'Div 2 (VERY GOOD)';
  if (score >= 50) return 'Div 3 (GOOD)';
  if (score >= 40) return 'Div 4 (AVERAGE)';
  return 'Fail (BELOW 40%)';
}

export function getMarkScheduleRemark(avg: number | null, isPrimary: boolean): string {
  if (avg === null) return '-';
  if (isPrimary) {
    if (avg >= 75) return 'DIV 1 - EXCELLENT';
    if (avg >= 60) return 'DIV 2 - VERY GOOD';
    if (avg >= 50) return 'DIV 3 - GOOD';
    if (avg >= 40) return 'DIV 4 - PASS';
    return 'FAIL';
  }
  if (avg >= 75) return 'DISTINCTION';
  if (avg >= 60) return 'MERIT';
  if (avg >= 50) return 'CREDIT';
  if (avg >= 40) return 'PASS';
  return 'FAIL';
}

export interface GradeBucketScheme {
  labels: string[];
  ranges: Record<string, [number, number]>;
  passLabel1: string;
  passLabel2: string;
  limit1: number;
  limit2: number;
}

export function getItAnalysisScheme(gradeLevel: string): GradeBucketScheme {
  if (isPrimaryGrade(gradeLevel)) {
    const ranges: Record<string, [number, number]> = {
      Div1: [75, 100],
      Div2: [60, 74],
      Div3: [50, 59],
      Div4: [40, 49],
      Fail: [0, 39],
    };
    return {
      labels: Object.keys(ranges),
      ranges,
      passLabel1: '1-3',
      passLabel2: '1-4',
      limit1: 3,
      limit2: 4,
    };
  }
  const ranges: Record<string, [number, number]> = {
    '1 Dist': [75, 100],
    '2 Dist': [70, 74],
    '3 Merit': [65, 69],
    '4 Merit': [60, 64],
    '5 Cred': [55, 59],
    '6 Cred': [50, 54],
    '7 Sat': [45, 49],
    '8 Sat': [40, 44],
    '9 Unsat': [0, 39],
  };
  return {
    labels: Object.keys(ranges),
    ranges,
    passLabel1: '1-6',
    passLabel2: '1-8',
    limit1: 6,
    limit2: 8,
  };
}

export function isCombinedSchoolLevel(schoolLevel?: string | null): boolean {
  const v = (schoolLevel ?? '').trim().toLowerCase();
  return v === 'both' || v === 'combined';
}

export function getSectionForGrade(gradeLevel: string): 'primary' | 'secondary' {
  return isPrimaryGrade(gradeLevel) ? 'primary' : 'secondary';
}

export function validateTeacherGradeSection(
  teacherLevel: string | null | undefined,
  gradeLevel: string
): string | null {
  const normalizedTeacherLevel = (teacherLevel ?? '').trim().toLowerCase();
  if (normalizedTeacherLevel !== 'primary' && normalizedTeacherLevel !== 'secondary') {
    return null;
  }
  const gradeSection = getSectionForGrade(gradeLevel);
  if (normalizedTeacherLevel === 'primary' && gradeSection === 'secondary') {
    return `Primary section teachers can only be assigned Primary grades (ECE – Grade 7). "${gradeLevel}" belongs to the Secondary section.`;
  }
  if (normalizedTeacherLevel === 'secondary' && gradeSection === 'primary') {
    return `Secondary section teachers can only be assigned Secondary classes (Form 1–6 / Grade 8–12). "${gradeLevel}" belongs to the Primary section.`;
  }
  return null;
}

export function getTeacherAnalysisScheme(gradeLevel: string): GradeBucketScheme {
  if (isPrimaryGrade(gradeLevel)) {
    const ranges: Record<string, [number, number]> = {
      'Div 1': [75, 100],
      'Div 2': [60, 74],
      'Div 3': [50, 59],
      'Div 4': [40, 49],
      Fail: [0, 39],
    };
    return {
      labels: Object.keys(ranges),
      ranges,
      passLabel1: 'Qual (Div 1-3)',
      passLabel2: 'Pass (Div 1-4)',
      limit1: 3,
      limit2: 4,
    };
  }
  const ranges: Record<string, [number, number]> = {
    '1': [75, 100],
    '2': [70, 74],
    '3': [65, 69],
    '4': [60, 64],
    '5': [55, 59],
    '6': [50, 54],
    '7': [45, 49],
    '8': [40, 44],
    '9': [0, 39],
  };
  return {
    labels: Object.keys(ranges),
    ranges,
    passLabel1: 'Qual (1-6)',
    passLabel2: 'Pass (1-8)',
    limit1: 6,
    limit2: 8,
  };
}

export function generatePerformanceRemark(
  studentName: string,
  gender: string,
  overallAverage: number | null,
  isPrimary = false
): string {
  const isFemale = gender.toLowerCase().startsWith('f');
  const subjective = isFemale ? 'She' : 'He';
  const possessive = isFemale ? 'her' : 'his';
  const capPossessive = isFemale ? 'Her' : 'His';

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
