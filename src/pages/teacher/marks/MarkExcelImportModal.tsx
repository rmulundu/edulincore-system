import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext.tsx';
import { apiRequest } from '../../../lib/api.ts';
import { downloadWorkbook, parseExcelFileStrict } from '../../../lib/excelUtils.ts';
import { ASSESSMENT_TYPES, isPrimaryGrade, TERMS } from '../../../lib/grading.ts';
import type { TeacherAssignmentItem } from '../TeacherDashboardPage.tsx';
import { PrimaryGradeCell, SecondaryGradeCell } from './markEntryUtils.tsx';

interface MarkExcelImportModalProps {
  assignments: TeacherAssignmentItem[];
  years: string[];
  initialFilter: {
    year: string;
    term: string;
    grade: string;
    className: string;
    subjectId: number;
    assessmentType: string;
  };
  onImported: (savedCount: number) => void;
  onClose: () => void;
}

interface RosterStudent {
  enrollmentId: number;
  studentId: number;
  studentIdNumber: string;
  fullName: string;
  gender: string;
}

interface ValidatedMarkImportRow {
  rowNumber: number;
  enrollmentId: number;
  studentId: number;
  studentIdNumber: string;
  fullName: string;
  score: string;
  absent: boolean;
}

const REQUIRED_MARK_HEADERS = ['Student ID', 'Full Name', 'Score', 'Absent'];
const MAX_BATCH_SAVE_SIZE = 20;

export function MarkExcelImportModal({
  assignments,
  years,
  initialFilter,
  onImported,
  onClose,
}: MarkExcelImportModalProps) {
  const { idToken } = useAuth();

  const [year, setYear] = useState(initialFilter.year || years[0] || '2026');
  const [term, setTerm] = useState(initialFilter.term || 'Term 1');
  const [grade, setGrade] = useState(initialFilter.grade || assignments[0]?.gradeLevel || '');
  const [className, setClassName] = useState(
    initialFilter.className || assignments[0]?.className || ''
  );
  const [subjectId, setSubjectId] = useState<number>(
    initialFilter.subjectId || assignments[0]?.subjectId || 0
  );
  const [assessmentType, setAssessmentType] = useState(initialFilter.assessmentType || 'Test 1');

  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [rosterErr, setRosterErr] = useState('');

  const [fileName, setFileName] = useState('');
  const [parsing, setParsing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<ValidatedMarkImportRow[]>([]);
  const [confirmedComplete, setConfirmedComplete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState<{
    currentBatch: number;
    totalBatches: number;
    savedSoFar: number;
    totalToSave: number;
  } | null>(null);

  const gradeList = useMemo(
    () => Array.from(new Set(assignments.map((a) => a.gradeLevel))).sort(),
    [assignments]
  );

  const classList = useMemo(
    () =>
      Array.from(
        new Set(assignments.filter((a) => !grade || a.gradeLevel === grade).map((a) => a.className))
      ).sort(),
    [assignments, grade]
  );

  const subjectList = useMemo(() => {
    const filtered = assignments.filter(
      (a) => (!grade || a.gradeLevel === grade) && (!className || a.className === className)
    );
    return Array.from(new Map(filtered.map((a) => [a.subjectId, a])).values());
  }, [assignments, grade, className]);

  const isExactAssignmentValid = useMemo(
    () =>
      assignments.some(
        (a) => a.gradeLevel === grade && a.className === className && a.subjectId === subjectId
      ),
    [assignments, grade, className, subjectId]
  );

  const ready = Boolean(year && term && grade && className && subjectId && assessmentType && isExactAssignmentValid);
  const isPrimary = isPrimaryGrade(grade);
  const subjectName = subjectList.find((s) => s.subjectId === subjectId)?.subjectName || '';

  const resetUploadedPreview = () => {
    setFileName('');
    setValidationErrors([]);
    setPreviewRows([]);
    setConfirmedComplete(false);
  };

  const handleGradeChange = (nextGrade: string) => {
    setGrade(nextGrade);
    const first = assignments.find((a) => a.gradeLevel === nextGrade);
    if (first) {
      setClassName(first.className);
      setSubjectId(first.subjectId);
    }
    resetUploadedPreview();
  };

  const handleClassChange = (nextClass: string) => {
    setClassName(nextClass);
    const first = assignments.find((a) => a.gradeLevel === grade && a.className === nextClass);
    if (first) setSubjectId(first.subjectId);
    resetUploadedPreview();
  };

  const loadRoster = useCallback(async () => {
    if (!idToken || !ready) {
      setRoster([]);
      return;
    }
    setLoadingRoster(true);
    setRosterErr('');
    try {
      const params = new URLSearchParams({
        academicYear: year,
        term,
        assessmentType,
        gradeLevel: grade,
        className,
        subjectId: String(subjectId),
      });
      const res = await apiRequest<{ students: RosterStudent[] }>(
        `/api/teacher/marks?${params.toString()}`,
        { token: idToken }
      );
      setRoster(res.students || []);
    } catch (e) {
      setRoster([]);
      setRosterErr(e instanceof Error ? e.message : 'Unable to load class roster.');
    } finally {
      setLoadingRoster(false);
    }
  }, [idToken, ready, year, term, assessmentType, grade, className, subjectId]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const handleDownloadTemplate = () => {
    if (roster.length === 0) return;
    const safeName = `${grade}_${className}_${subjectName}_${term}_${year}_${assessmentType}`
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    downloadWorkbook(`EduLinCore_Marks_${safeName}.xlsx`, [
      {
        name: 'Marks',
        rows: [
          ['Student ID', 'Full Name', 'Score', 'Absent'],
          ...roster.map((s) => [s.studentIdNumber, s.fullName.toUpperCase(), '', 'NO']),
        ],
        colWidths: [18, 30, 12, 12],
      },
      {
        name: 'Instructions',
        rows: [
          ['Rule', 'Requirement'],
          ['Context', `${grade} ${className} — ${subjectName} (${term} ${year}, ${assessmentType})`],
          ['Columns', 'Keep exact columns: Student ID | Full Name | Score | Absent'],
          ['Score', 'Enter a whole number or decimal from 0 to 100 when learner sat the test.'],
          ['Absent', 'Enter YES if learner was absent (leave Score blank). Otherwise enter NO.'],
          ['No Blanks', 'STRICT: Do NOT leave any blank rows, blank columns, or missing scores unless Absent = YES.'],
        ],
        colWidths: [18, 72],
      },
    ]);
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setFileName(file.name);
    setValidationErrors([]);
    setPreviewRows([]);
    setConfirmedComplete(false);

    if (roster.length === 0) {
      setValidationErrors(['No enrolled students were found for the selected filter combination.']);
      return;
    }

    setParsing(true);
    try {
      const parsed = await parseExcelFileStrict(file, REQUIRED_MARK_HEADERS);
      if (parsed.ok === false) {
        setValidationErrors(parsed.errors);
        return;
      }

      const rosterById = new Map(roster.map((s) => [s.studentIdNumber.trim().toUpperCase(), s]));
      const seenStudentIds = new Set<string>();
      const rowErrors: string[] = [];
      const validated: ValidatedMarkImportRow[] = [];

      for (const row of parsed.rows) {
        const rn = row.rowNumber;
        const rawId = (row.values['student id'] || '').trim().toUpperCase();
        const rawName = (row.values['full name'] || '').trim();
        const rawScore = (row.values['score'] || '').trim();
        const rawAbsent = (row.values['absent'] || '').trim().toUpperCase();

        if (!rawId) {
          rowErrors.push(`Row ${rn}: "Student ID" is blank.`);
          continue;
        }
        if (!rawName) {
          rowErrors.push(`Row ${rn}: "Full Name" is blank.`);
        }

        const matchedStudent = rosterById.get(rawId);
        if (!matchedStudent) {
          rowErrors.push(
            `Row ${rn}: Student ID "${rawId}" does not belong to ${grade} ${className} (${year}).`
          );
          continue;
        }

        if (seenStudentIds.has(rawId)) {
          rowErrors.push(`Row ${rn}: Duplicate Student ID "${rawId}" found in the uploaded file.`);
          continue;
        }
        seenStudentIds.add(rawId);

        let isAbsent = false;
        if (rawAbsent === 'YES' || rawAbsent === 'Y' || rawAbsent === 'ABS' || rawAbsent === 'TRUE') {
          isAbsent = true;
        } else if (rawAbsent === '' || rawAbsent === 'NO' || rawAbsent === 'N' || rawAbsent === 'FALSE') {
          isAbsent = false;
        } else {
          rowErrors.push(`Row ${rn} (${rawId}): "Absent" must be YES or NO (found "${rawAbsent}").`);
          continue;
        }

        if (isAbsent && rawScore !== '') {
          rowErrors.push(
            `Row ${rn} (${matchedStudent.fullName}): Marked Absent=YES but Score "${rawScore}" is not blank.`
          );
          continue;
        }

        if (!isAbsent && rawScore === '') {
          rowErrors.push(
            `Row ${rn} (${matchedStudent.fullName}): Blank Score is not allowed unless Absent is set to YES.`
          );
          continue;
        }

        let cleanScore = '';
        if (!isAbsent) {
          const num = Number(rawScore);
          if (!Number.isFinite(num) || num < 0 || num > 100) {
            rowErrors.push(
              `Row ${rn} (${matchedStudent.fullName}): Score "${rawScore}" must be a number between 0 and 100.`
            );
            continue;
          }
          cleanScore = String(Math.round(num * 10) / 10);
        }

        validated.push({
          rowNumber: rn,
          enrollmentId: matchedStudent.enrollmentId,
          studentId: matchedStudent.studentId,
          studentIdNumber: matchedStudent.studentIdNumber,
          fullName: matchedStudent.fullName,
          score: cleanScore,
          absent: isAbsent,
        });
      }

      // Ensure every student in the class roster is accounted for in the Excel file
      for (const stu of roster) {
        const key = stu.studentIdNumber.trim().toUpperCase();
        if (!seenStudentIds.has(key)) {
          rowErrors.push(
            `Missing learner: ${stu.fullName} (${stu.studentIdNumber}) from ${grade} ${className} is missing from the uploaded file.`
          );
        }
      }

      if (rowErrors.length > 0) {
        setValidationErrors(rowErrors);
        setPreviewRows([]);
      } else {
        setPreviewRows(validated);
      }
    } finally {
      setParsing(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!idToken || !ready || previewRows.length === 0 || !confirmedComplete) return;
    const orderedRows = [...previewRows].sort((a, b) => a.enrollmentId - b.enrollmentId);
    const totalBatches = Math.ceil(orderedRows.length / MAX_BATCH_SAVE_SIZE);

    setSubmitting(true);
    setValidationErrors([]);
    setSubmitProgress({
      currentBatch: 1,
      totalBatches,
      savedSoFar: 0,
      totalToSave: orderedRows.length,
    });

    let savedSoFar = 0;
    let completedBatches = 0;

    try {
      for (let offset = 0; offset < orderedRows.length; offset += MAX_BATCH_SAVE_SIZE) {
        const chunk = orderedRows.slice(offset, offset + MAX_BATCH_SAVE_SIZE);
        const currentBatch = Math.floor(offset / MAX_BATCH_SAVE_SIZE) + 1;

        setSubmitProgress({
          currentBatch,
          totalBatches,
          savedSoFar,
          totalToSave: orderedRows.length,
        });

        await apiRequest('/api/teacher/marks/batch', {
          method: 'POST',
          token: idToken,
          idempotent: true,
          maxRetries: 3,
          timeoutMs: 30000,
          body: {
            academicYear: year,
            term,
            assessmentType,
            gradeLevel: grade,
            className,
            subjectId,
            entries: chunk.map((r) => ({
              enrollmentId: r.enrollmentId,
              studentId: r.studentId,
              studentIdNumber: r.studentIdNumber,
              score: r.absent ? '' : r.score,
              absent: r.absent,
            })),
          },
        });

        savedSoFar += chunk.length;
        completedBatches = currentBatch;
        setSubmitProgress({
          currentBatch,
          totalBatches,
          savedSoFar,
          totalToSave: orderedRows.length,
        });
      }
      onImported(orderedRows.length);
    } catch (e) {
      const baseMsg = e instanceof Error ? e.message : 'Unable to submit imported marks.';
      setValidationErrors([
        completedBatches > 0
          ? `${baseMsg} (${savedSoFar} of ${orderedRows.length} marks across ${completedBatches} batch(es) already saved).`
          : baseMsg,
      ]);
    } finally {
      setSubmitting(false);
      setSubmitProgress(null);
    }
  };

  const presentCount = previewRows.filter((r) => !r.absent).length;
  const absentCount = previewRows.filter((r) => r.absent).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import Class Marks from Excel"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#1e3a8a]" />
            <div>
              <h2 className="font-extrabold text-slate-900 text-base">
                Guided Excel Marks Import
              </h2>
              <p className="text-xs text-slate-600">
                Select filters, download the pre-filled class template, upload completed marks, and
                confirm no blank rows exist.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs">
          {/* Step 1: Select Exact Filters */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="font-extrabold text-slate-900 text-sm">
              Step 1: Confirm Filters for This Upload
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Academic Year</label>
                <select
                  value={year}
                  onChange={(e) => {
                    setYear(e.target.value);
                    resetUploadedPreview();
                  }}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {(years.length ? years : ['2026']).map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Term</label>
                <select
                  value={term}
                  onChange={(e) => {
                    setTerm(e.target.value);
                    resetUploadedPreview();
                  }}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {TERMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Grade Level</label>
                <select
                  value={grade}
                  onChange={(e) => handleGradeChange(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {gradeList.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Class Stream</label>
                <select
                  value={className}
                  onChange={(e) => handleClassChange(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {classList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Assigned Subject</label>
                <select
                  value={subjectId}
                  onChange={(e) => {
                    setSubjectId(Number(e.target.value));
                    resetUploadedPreview();
                  }}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {subjectList.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.subjectName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Assessment Type</label>
                <select
                  value={assessmentType}
                  onChange={(e) => {
                    setAssessmentType(e.target.value);
                    resetUploadedPreview();
                  }}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                >
                  {ASSESSMENT_TYPES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {rosterErr && (
              <div className="text-red-700 font-semibold">{rosterErr}</div>
            )}
          </div>

          {/* Step 2: Guided Template Download */}
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-extrabold text-[#1e3a8a] text-sm">
                Step 2: Download Guided Class Template ({roster.length} Learners)
              </div>
              <p className="text-slate-700 mt-0.5">
                Columns: <strong>Student ID</strong> | <strong>Full Name</strong> |{' '}
                <strong>Score (0–100)</strong> | <strong>Absent (YES/NO)</strong>. Grading scheme:{' '}
                <strong>{isPrimary ? 'Primary (Div 1–4)' : 'Secondary (ECZ 1–9)'}</strong>.
              </p>
            </div>
            <button
              type="button"
              disabled={loadingRoster || roster.length === 0}
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a8a] text-white font-bold hover:bg-blue-950 cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Download Class Template (.xlsx)</span>
            </button>
          </div>

          {/* Step 3: Upload File */}
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-extrabold text-slate-900 text-sm">
                Step 3: Upload Completed Mark Sheet (.xlsx, .xls, .csv)
              </div>
              <p className="text-slate-600 mt-0.5">
                {fileName
                  ? `Selected: ${fileName}`
                  : 'Blank rows, missing learners, blank columns, or empty scores without Absent=YES are strictly rejected.'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0">
              {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#1e3a8a]" />}
              <span>{parsing ? 'Checking File...' : 'Upload Mark File'}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                disabled={parsing || submitting || loadingRoster || roster.length === 0}
                onChange={(e) => {
                  const chosen = e.target.files?.[0] || null;
                  handleFileChange(chosen);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {/* Rejection Alert */}
          {validationErrors.length > 0 && (
            <div className="p-4 rounded-xl bg-red-50 border-2 border-red-300 space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-red-900 text-sm">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
                <span>
                  Mark File Rejected ({validationErrors.length} error
                  {validationErrors.length === 1 ? '' : 's'}) — Please Fix &amp; Re-Upload
                </span>
              </div>
              <ul className="list-disc pl-5 space-y-1 max-h-44 overflow-y-auto text-red-900 font-medium">
                {validationErrors.slice(0, 30).map((errText, idx) => (
                  <li key={idx}>{errText}</li>
                ))}
                {validationErrors.length > 30 && (
                  <li>...and {validationErrors.length - 30} more issues.</li>
                )}
              </ul>
            </div>
          )}

          {/* Step 4: Preview & Explicit Pre-Submission Confirmation */}
          {previewRows.length > 0 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-2 text-emerald-900 font-bold">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    All {previewRows.length} learners validated · 0 Blank Rows · 0 Blank Columns
                  </span>
                </div>
                <span className="tabular-nums">
                  Present: {presentCount} &middot; Absent (ABS): {absentCount}
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-56">
                <table className="w-full text-xs border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase sticky top-0">
                      <th className="text-left px-3 py-2">Student ID</th>
                      <th className="text-left px-3 py-2">Full Name</th>
                      <th className="text-center px-3 py-2">Score</th>
                      <th className="text-center px-3 py-2">
                        {isPrimary ? 'Division' : 'ECZ Grade'}
                      </th>
                      <th className="text-center px-3 py-2">Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewRows.map((r) => (
                      <tr key={r.enrollmentId}>
                        <td className="px-3 py-2 font-mono text-slate-600">{r.studentIdNumber}</td>
                        <td className="px-3 py-2 font-bold text-slate-900 uppercase">{r.fullName}</td>
                        <td className="px-3 py-2 text-center font-bold">
                          {r.absent ? 'ABS' : r.score}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {isPrimary ? (
                            <PrimaryGradeCell score={r.score} absent={r.absent} />
                          ) : (
                            <SecondaryGradeCell score={r.score} absent={r.absent} />
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          {r.absent ? (
                            <span className="px-2 py-0.5 rounded bg-red-100 text-red-800 font-bold">
                              Absent
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                              Present
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <label className="flex items-start gap-3 p-4 rounded-xl border-2 border-[#1e3a8a]/30 bg-indigo-50/50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={confirmedComplete}
                  onChange={(e) => setConfirmedComplete(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-slate-400 text-[#1e3a8a]"
                />
                <span className="text-slate-900 font-semibold leading-relaxed">
                  <strong>Final Confirmation:</strong> Is this Excel file completely filled with no
                  blank rows or blank columns? I confirm all marks for{' '}
                  <strong>
                    {grade} {className} &middot; {subjectName} ({term} {year} &middot; {assessmentType})
                  </strong>{' '}
                  are accurate and ready for final submission.
                </span>
              </label>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || previewRows.length === 0 || !confirmedComplete}
            onClick={handleFinalSubmit}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {submitting
                ? submitProgress && submitProgress.totalBatches > 1
                  ? `Submitting Batch ${submitProgress.currentBatch}/${submitProgress.totalBatches} (${submitProgress.savedSoFar}/${submitProgress.totalToSave})...`
                  : 'Submitting Marks...'
                : `Submit Final Marks (${previewRows.length || 0})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
