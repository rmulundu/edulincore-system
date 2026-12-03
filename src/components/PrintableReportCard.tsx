import { Printer } from 'lucide-react';
import { ReportSubjectRow, StudentReportCard } from '../types/edulincore.ts';

interface PrintableReportCardProps {
  report: StudentReportCard;
  schoolNameFallback?: string;
  termLabel?: string;
  showPrintButton?: boolean;
  termCloses?: string;
  nextTermOpens?: string;
  onPrintSingle?: (studentId: number) => void;
}

function formatReadableDate(dateStr?: string): string {
  if (!dateStr) return '____';
  const d = new Date(dateStr + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function computeVerifyCode(studentId: number, academicYear: string): string {
  const input = `${studentId}-${academicYear}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `ECORE-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function getAssessmentMarkValue(sub: ReportSubjectRow, assessment: string): string {
  if (assessment === 'Test 1') return sub.test1;
  if (assessment === 'Test 2') return sub.test2;
  if (assessment === 'End of Term Test') return sub.endOfTerm;
  return '-';
}

export function PrintableReportCard({
  report,
  schoolNameFallback = 'EduLinCore Partner School',
  termLabel,
  showPrintButton = true,
  termCloses = '',
  nextTermOpens = '',
  onPrintSingle,
}: PrintableReportCardProps) {
  const schoolName = report.school?.schoolName || schoolNameFallback;
  const districtName = report.school?.district || '';
  const term = report.term || termLabel || 'Term 1';

  const displayAssessments =
    report.activeAssessments && report.activeAssessments.length > 0
      ? report.activeAssessments
      : ['End of Term Test'];

  const assessmentHeading =
    report.activeAssessments && report.activeAssessments.length > 0
      ? report.activeAssessments.join(', ')
      : 'NO ASSESSMENT RECORDED';

  const subjectsRecorded = report.subjectsRecorded ?? report.subjects.length;
  const subjectsAssessed =
    report.subjectsAssessed ??
    report.subjects.filter((s) => typeof s.average === 'number').length;
  const subjectsPassed =
    report.subjectsPassed ?? report.subjects.filter((s) => s.passed).length;

  const totalMarks =
    report.totalMarks ??
    Math.round(
      report.subjects.reduce(
        (acc, s) => acc + (typeof s.average === 'number' ? s.average : 0),
        0
      )
    );
  const outOfTotal = report.outOfTotal ?? subjectsRecorded * 100;
  const overallPercentage =
    outOfTotal > 0 && subjectsAssessed > 0
      ? Math.round((totalMarks / outOfTotal) * 100)
      : 'X';

  const certification =
    report.certification ??
    (report.isPrimary ? 'N/A' : subjectsPassed >= 6 ? 'Certificate' : 'Statement');

  const handlePrintCard = () => {
    if (onPrintSingle) {
      onPrintSingle(report.studentId);
      return;
    }
    const cardEl = document.getElementById(`card-${report.studentId}`);
    if (cardEl) {
      document.querySelectorAll('.print-card').forEach((el) => {
        el.classList.remove('target-print');
      });
      cardEl.classList.add('target-print');
      document.body.classList.add('print-single');
      window.print();
      document.body.classList.remove('print-single');
      cardEl.classList.remove('target-print');
    } else {
      window.print();
    }
  };

  return (
    <div
      id={`card-${report.studentId}`}
      className="print-card report-times-paper bg-white border border-slate-400 print:border-black p-5 sm:p-7 shadow-sm max-w-[1040px] mx-auto"
    >
      {/* Official Header */}
      <div className="relative text-center pb-2 mb-2 leading-tight">
        {showPrintButton && (
          <div className="no-print sm:absolute sm:top-0 sm:right-0 mb-2 sm:mb-0 flex justify-end">
            <button
              type="button"
              onClick={handlePrintCard}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-sky-500 text-sky-700 bg-white hover:bg-sky-500 hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Card</span>
            </button>
          </div>
        )}

        <div className="text-sm font-bold uppercase tracking-wide">REPUBLIC OF ZAMBIA</div>
        <div className="text-xs font-semibold uppercase">MINISTRY OF EDUCATION</div>
        <div className="text-[13px] font-bold uppercase my-0.5">PROGRESS REPORT</div>
        <div className="w-[70%] sm:w-[60%] mx-auto mt-1 mb-1.5 border border-black px-2 py-0.5 text-[10px] font-bold uppercase">
          {!report.isPrimary
            ? 'THIS IS NOT THE OFFICIAL ECZ FINAL CERTIFICATE'
            : 'OFFICIAL PERFORMANCE REPORT CARD'}
        </div>
      </div>

      {/* School Line */}
      <div className="flex flex-wrap justify-between items-center text-[11px] font-bold mx-1 mb-2 gap-x-4 gap-y-1">
        <span>
          SCHOOL NAME: <strong>{schoolName.toUpperCase()}</strong>
        </span>
        {report.school?.schoolCode && (
          <span className="tabular-nums">
            CENTER CODE: <strong>{report.school.schoolCode.toUpperCase()}</strong>
          </span>
        )}
        <span>
          DISTRICT: <strong>{districtName.toUpperCase() || '—'}</strong>
          {report.school?.province ? ` (${report.school.province.toUpperCase()} PROVINCE)` : ''}
        </span>
      </div>

      {/* Curriculum & Pathway Metadata Bar */}
      {(report.curriculumType || report.educationStage || report.cbcPathway) && (
        <div className="flex flex-wrap justify-between items-center text-[10px] font-semibold mx-1 mb-2.5 px-2.5 py-1 border border-black/70 bg-slate-50 print:bg-white gap-x-4 gap-y-1">
          <span>
            CURRICULUM:{' '}
            <strong>
              {report.curriculumType === 'OBC'
                ? 'OBC (Outcome-Based Curriculum — Phasing Out 2028)'
                : 'CBC (Competency-Based Curriculum)'}
            </strong>
          </span>
          {report.educationStage && (
            <span>
              LEVEL / STAGE: <strong>{report.educationStage.toUpperCase()}</strong>
            </span>
          )}
          {report.cbcPathway && (
            <span>
              CAREER PATHWAY: <strong>{report.cbcPathway.toUpperCase()}</strong>
            </span>
          )}
        </div>
      )}

      {/* Student Information 2-Row Table */}
      <div className="overflow-x-auto mb-3">
        <table className="w-full border-collapse table-fixed text-[11px]">
          <tbody>
            <tr>
              <td
                colSpan={3}
                className="border border-black px-2 py-1 text-left font-semibold bg-white"
              >
                STUDENT: <strong className="uppercase">{report.fullName}</strong>
                {report.studentIdNumber && (
                  <span className="ml-2 text-slate-700 tabular-nums">
                    | ID: <strong>{report.studentIdNumber}</strong>
                  </span>
                )}
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold bg-white">
                GENDER: <strong>{report.gender}</strong>
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold bg-white">
                GRADE: <strong>{report.gradeLevel}</strong>
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold bg-white">
                CLASS: <strong>{report.className}</strong>
              </td>
            </tr>
            <tr>
              <td
                colSpan={2}
                className="border border-black px-2 py-1 text-center font-semibold bg-white"
              >
                TERM: <strong>{term}</strong>
              </td>
              <td
                colSpan={2}
                className="border border-black px-2 py-1 text-center font-semibold bg-white"
              >
                TYPE OF ASSESSMENTS: <strong>{assessmentHeading}</strong>
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold bg-white">
                YEAR: <strong>{report.academicYear}</strong>
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold bg-white">
                POSITION IN CLASS: <strong>{report.position}</strong> of {report.totalInClass}
                <span className="mx-1.5">|</span>
                POSITION AT SCHOOL:{' '}
                <strong>{report.schoolPosition ?? report.position}</strong> of{' '}
                {report.schoolGradeCount ?? report.totalInClass}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Subject Marks Table */}
      <div className="overflow-x-auto mb-3">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-sky-100 print:bg-white">
              <th className="border border-black px-1.5 py-1.5 text-center font-bold w-10">
                SN
              </th>
              <th className="border border-black px-2 py-1.5 text-left font-bold min-w-[140px]">
                SUBJECT
              </th>
              {displayAssessments.map((assessment) => (
                <th
                  key={assessment}
                  className="border border-black px-1.5 py-1.5 text-center font-bold w-20"
                >
                  {assessment}
                </th>
              ))}
              <th className="border border-black px-1.5 py-1.5 text-center font-bold w-16">
                AVERAGE
              </th>
              <th className="border border-black px-1.5 py-1.5 text-center font-bold w-16">
                OUT OF
              </th>
              <th className="border border-black px-2 py-1.5 text-center font-bold w-32">
                REMARK
              </th>
              <th className="border border-black px-1.5 py-1.5 text-center font-bold w-16 leading-tight">
                {report.isPrimary ? (
                  <>
                    DIVISION/
                    <br />
                    GRADE
                  </>
                ) : (
                  <>
                    GRADE/
                    <br />
                    POINT
                  </>
                )}
              </th>
              <th className="border border-black px-1.5 py-1.5 text-center font-bold w-24">
                TEACHER
              </th>
            </tr>
          </thead>
          <tbody>
            {report.subjects.length === 0 ? (
              <tr>
                <td
                  colSpan={displayAssessments.length + 7}
                  className="border border-black py-4 text-center text-xs"
                >
                  No subjects or marks recorded for this term yet.
                </td>
              </tr>
            ) : (
              report.subjects.map((sub, idx) => {
                const hasAbsent = displayAssessments.some(
                  (a) => getAssessmentMarkValue(sub, a) === 'X'
                );
                const gradeLabel =
                  sub.average === 'X' && !hasAbsent ? '-' : sub.grade;
                const pointLabel =
                  sub.average === 'X' && !hasAbsent ? 'X' : sub.point;

                return (
                  <tr key={sub.subjectId}>
                    <td className="border border-black px-1.5 py-1 text-center font-semibold">
                      {idx + 1}
                    </td>
                    <td className="border border-black px-2 py-1 text-left font-semibold">
                      {sub.subjectName}
                    </td>
                    {displayAssessments.map((assessment) => (
                      <td
                        key={assessment}
                        className="border border-black px-1.5 py-1 text-center font-bold"
                      >
                        {getAssessmentMarkValue(sub, assessment)}
                      </td>
                    ))}
                    <td className="border border-black px-1.5 py-1 text-center font-bold">
                      {sub.average}
                    </td>
                    <td className="border border-black px-1.5 py-1 text-center font-bold">
                      100
                    </td>
                    <td className="border border-black px-2 py-1 text-center font-bold">
                      {gradeLabel}
                    </td>
                    <td className="border border-black px-1.5 py-1 text-center font-bold">
                      {pointLabel}
                    </td>
                    <td className="border border-black px-1.5 py-1 text-center font-semibold">
                      {sub.teacherShortName || ''}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Summary Row Table */}
      <div className="overflow-x-auto mb-3">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="bg-sky-100 print:bg-white">
              <th className="border border-black px-2 py-1 font-bold">SUBJECTS RECORDED</th>
              <th className="border border-black px-2 py-1 font-bold">SUBJECTS ASSESSED</th>
              <th className="border border-black px-2 py-1 font-bold">SUBJECTS PASSED</th>
              <th className="border border-black px-2 py-1 font-bold">TOTAL MARKS</th>
              <th className="border border-black px-2 py-1 font-bold">OVERALL %</th>
              {!report.isPrimary && (
                <>
                  <th className="border border-black px-2 py-1 font-bold">BEST 6 POINTS</th>
                  <th className="border border-black px-2 py-1 font-bold">CERTIFICATION</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black px-2 py-1 text-center font-semibold">
                {subjectsRecorded}
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold">
                {subjectsAssessed}
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold">
                {subjectsPassed}
              </td>
              <td className="border border-black px-2 py-1 text-center font-semibold">
                {totalMarks} / {outOfTotal}
              </td>
              <td className="border border-black px-2 py-1 text-center font-bold">
                {overallPercentage === 'X' ? 'X' : `${overallPercentage}%`}
              </td>
              {!report.isPrimary && (
                <>
                  <td className="border border-black px-2 py-1 text-center font-bold">
                    {report.bestSixAggregate !== null ? `${report.bestSixAggregate} pts` : 'N/A'}
                  </td>
                  <td className="border border-black px-2 py-1 text-center font-semibold">
                    {certification}
                  </td>
                </>
              )}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Overall Remarks */}
      <div className="border border-black px-2.5 py-1.5 mb-2.5 bg-slate-50/70 print:bg-white text-[11px] leading-snug">
        <span className="font-bold mr-1.5">OVERALL REMARKS:</span>
        <span className="font-semibold">{report.remark}</span>
      </div>

      {/* Official Zambian Grading Key */}
      <div className="border border-black/60 px-2.5 py-1 mb-3 text-[9px] text-slate-800 print:text-black">
        <span className="font-bold uppercase mr-1.5">GRADING KEY:</span>
        {report.isPrimary ? (
          <span>
            Div 1: 75–100% (Excellent) &middot; Div 2: 60–74% (Very Good) &middot; Div 3: 50–59%
            (Good) &middot; Div 4: 40–49% (Average) &middot; Fail: 0–39% (Below Average)
          </span>
        ) : (
          <span>
            1 (75–100%) &amp; 2 (70–74%) Distinction &middot; 3 (65–69%) &amp; 4 (60–64%) Merit
            &middot; 5 (55–59%) &amp; 6 (50–54%) Credit &middot; 7 (45–49%) &amp; 8 (40–44%)
            Satisfactory &middot; 9 (0–39%) Unsatisfactory
          </span>
        )}
      </div>

      {/* Footer Dates & Signatures */}
      <div className="mt-3 text-[11px]">
        <div className="flex flex-wrap justify-between items-center font-bold mb-4 gap-2">
          <span>
            TERM CLOSES: <strong>{formatReadableDate(termCloses)}</strong>
          </span>
          <span>
            NEXT TERM OPENS: <strong>{formatReadableDate(nextTermOpens)}</strong>
          </span>
        </div>

        <div className="flex justify-between items-start gap-8 mt-4">
          <div className="w-[46%] text-center border-t border-black pt-1 font-semibold">
            Head Teacher / Stamp
          </div>
          <div className="w-[46%] text-center border-t border-black pt-1 font-semibold">
            Class Teacher
          </div>
        </div>

        <div className="text-center mt-2 text-[9px] font-semibold">
          Generated via EduLinCore Portal | Verify ID:{' '}
          {computeVerifyCode(report.studentId, report.academicYear)}
        </div>
      </div>
    </div>
  );
}
