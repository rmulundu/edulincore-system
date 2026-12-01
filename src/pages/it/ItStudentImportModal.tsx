import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { downloadWorkbook, parseExcelFileStrict } from '../../lib/excelUtils.ts';

interface ItStudentImportModalProps {
  grades: Array<{ id: number; gradeName: string }>;
  classes: Array<{ id: number; className: string }>;
  importEndpoint?: string;
  onImported: (count: number) => void;
  onClose: () => void;
}

interface PreviewStudentRow {
  rowNumber: number;
  fullName: string;
  gender: 'Male' | 'Female';
  gradeLevel: string;
  className: string;
  academicYear: string;
  dob: string;
  studentIdNumber: string;
}

const REQUIRED_HEADERS = ['Full Name', 'Gender', 'Grade Level', 'Class', 'Academic Year'];
const OPTIONAL_HEADERS = ['Date of Birth', 'Student ID'];

export function ItStudentImportModal({
  grades,
  classes,
  importEndpoint = '/api/it/students/import',
  onImported,
  onClose,
}: ItStudentImportModalProps) {
  const { idToken } = useAuth();
  const [fileName, setFileName] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<PreviewStudentRow[]>([]);
  const [parsing, setParsing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const gradeMap = useMemo(
    () => new Map(grades.map((g) => [g.gradeName.trim().toLowerCase(), g.gradeName])),
    [grades]
  );
  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.className.trim().toLowerCase(), c.className])),
    [classes]
  );

  const handleDownloadTemplate = () => {
    const sampleGrade = grades[0]?.gradeName || 'Grade 8';
    const sampleClass = classes[0]?.className || 'A';
    const sampleYear = String(new Date().getFullYear());

    downloadWorkbook('EduLinCore_Student_Enrollment_Template.xlsx', [
      {
        name: 'Student Enrollment',
        rows: [
          ['Full Name', 'Gender', 'Grade Level', 'Class', 'Academic Year', 'Date of Birth', 'Student ID'],
          ['BANDA MUTALE', 'Female', sampleGrade, sampleClass, sampleYear, '2011-04-15', ''],
        ],
        colWidths: [28, 12, 16, 12, 16, 16, 18],
      },
      {
        name: 'Valid Grades & Classes',
        rows: [
          ['Field', 'Rule / Allowed Values'],
          ['Full Name', 'Required. Format: SURNAME Firstname (minimum 2 characters).'],
          ['Gender', 'Required. Must be exactly Male or Female (M/F also accepted).'],
          ['Grade Level', `Required. Must match school setup: ${grades.map((g) => g.gradeName).join(', ') || 'None configured'}`],
          ['Class', `Required. Must match school setup: ${classes.map((c) => c.className).join(', ') || 'None configured'}`],
          ['Academic Year', 'Required. 4-digit year (e.g. 2026).'],
          ['Date of Birth', 'Optional. Use YYYY-MM-DD (e.g. 2011-04-15).'],
          ['Student ID', 'Optional. Leave blank to auto-generate (Year + School Code + Serial, e.g. 2650093), or enter a unique ID.'],
          ['Blank Rows', 'STRICT: Do not leave any blank rows inside the table.'],
        ],
        colWidths: [20, 75],
      },
    ]);
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setFileName(file.name);
    setValidationErrors([]);
    setPreviewRows([]);
    setParsing(true);

    try {
      const parsed = await parseExcelFileStrict(file, REQUIRED_HEADERS, OPTIONAL_HEADERS);
      if (parsed.ok === false) {
        setValidationErrors(parsed.errors);
        return;
      }

      const rowErrors: string[] = [];
      const cleanRows: PreviewStudentRow[] = [];
      const seenIds = new Set<string>();
      const seenRosterKeys = new Set<string>();

      for (const row of parsed.rows) {
        const v = row.values;
        const rn = row.rowNumber;

        const fullName = (v['full name'] || '').trim().replace(/\s+/g, ' ').toUpperCase();
        if (fullName.length < 2) {
          rowErrors.push(`Row ${rn}: "Full Name" is missing or too short.`);
        }

        const rawGender = (v['gender'] || '').trim().toLowerCase();
        let gender: 'Male' | 'Female' | null = null;
        if (rawGender === 'm' || rawGender === 'male') gender = 'Male';
        else if (rawGender === 'f' || rawGender === 'female') gender = 'Female';
        else {
          rowErrors.push(`Row ${rn}: "Gender" must be Male or Female (found "${v['gender'] || ''}").`);
        }

        const rawGrade = (v['grade level'] || '').trim().toLowerCase();
        const canonicalGrade = gradeMap.get(rawGrade);
        if (!canonicalGrade) {
          rowErrors.push(
            `Row ${rn}: Grade Level "${v['grade level'] || ''}" does not match your school's configured grades (${grades.map((g) => g.gradeName).join(', ')}).`
          );
        }

        const rawClass = (v['class'] || '').trim().toLowerCase();
        const canonicalClass = classMap.get(rawClass);
        if (!canonicalClass) {
          rowErrors.push(
            `Row ${rn}: Class "${v['class'] || ''}" does not match your school's configured classes (${classes.map((c) => c.className).join(', ')}).`
          );
        }

        const academicYear = (v['academic year'] || '').trim();
        if (!/^\d{4}$/.test(academicYear) || Number(academicYear) < 2020 || Number(academicYear) > 2035) {
          rowErrors.push(`Row ${rn}: "Academic Year" must be a valid 4-digit year (e.g. 2026).`);
        }

        const dob = (v['date of birth'] || '').trim();
        if (dob && !/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
          rowErrors.push(`Row ${rn}: "Date of Birth" must use YYYY-MM-DD format (found "${dob}").`);
        }

        const studentIdNumber = (v['student id'] || '').trim().toUpperCase();
        if (studentIdNumber) {
          if (seenIds.has(studentIdNumber)) {
            rowErrors.push(`Row ${rn}: Duplicate Student ID "${studentIdNumber}" in the uploaded file.`);
          }
          seenIds.add(studentIdNumber);
        }

        if (fullName && canonicalGrade && canonicalClass && academicYear) {
          const rKey = `${fullName}|${academicYear}|${canonicalGrade.toLowerCase()}|${canonicalClass.toLowerCase()}`;
          if (seenRosterKeys.has(rKey)) {
            rowErrors.push(
              `Row ${rn}: Duplicate student "${fullName}" for ${canonicalGrade} ${canonicalClass} (${academicYear}).`
            );
          }
          seenRosterKeys.add(rKey);
        }

        if (fullName.length >= 2 && gender && canonicalGrade && canonicalClass && /^\d{4}$/.test(academicYear)) {
          cleanRows.push({
            rowNumber: rn,
            fullName,
            gender,
            gradeLevel: canonicalGrade,
            className: canonicalClass,
            academicYear,
            dob,
            studentIdNumber,
          });
        }
      }

      if (rowErrors.length > 0) {
        setValidationErrors(rowErrors);
        setPreviewRows([]);
      } else {
        setPreviewRows(cleanRows);
      }
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!idToken || previewRows.length === 0) return;
    setSubmitting(true);
    setValidationErrors([]);
    try {
      const res = await apiRequest<{ importedCount: number }>(importEndpoint, {
        method: 'POST',
        token: idToken,
        body: { rows: previewRows },
      });
      onImported(res.importedCount ?? previewRows.length);
    } catch (e: unknown) {
      const errObj = e as Error & { rowErrors?: Array<{ rowNumber: number; message: string }> };
      if (Array.isArray(errObj.rowErrors) && errObj.rowErrors.length > 0) {
        setValidationErrors(errObj.rowErrors.map((re) => `Row ${re.rowNumber}: ${re.message}`));
      } else {
        setValidationErrors([e instanceof Error ? e.message : 'Student Excel import failed.']);
      }
      setPreviewRows([]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Import Student Enrollment from Excel"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-[#1e3a8a]" />
            <div>
              <h2 className="font-extrabold text-slate-900 text-base">
                Guided Excel Student Enrollment Import
              </h2>
              <p className="text-xs text-slate-600">
                Download the guided template, align your records with no blank rows, then upload.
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
          {/* Step 1: Guided Template & School Setup Constraints */}
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-extrabold text-[#1e3a8a] text-sm">
                  Step 1: Align Your Excel Columns with the Guided Template
                </div>
                <p className="text-slate-700 mt-0.5">
                  Required columns: <strong>Full Name</strong>, <strong>Gender</strong>,{' '}
                  <strong>Grade Level</strong>, <strong>Class</strong>, <strong>Academic Year</strong>{' '}
                  (Optional: <strong>Date of Birth</strong>, <strong>Student ID</strong>).
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1e3a8a] text-white font-bold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download Excel Template (.xlsx)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="bg-white rounded-lg border border-blue-200 p-2.5">
                <div className="font-bold text-slate-700 uppercase text-[10px] mb-1">
                  Allowed Grade Levels ({grades.length})
                </div>
                <div className="text-slate-800 font-semibold">
                  {grades.length > 0 ? grades.map((g) => g.gradeName).join(', ') : 'None configured yet'}
                </div>
              </div>
              <div className="bg-white rounded-lg border border-blue-200 p-2.5">
                <div className="font-bold text-slate-700 uppercase text-[10px] mb-1">
                  Allowed Class Streams ({classes.length})
                </div>
                <div className="text-slate-800 font-semibold">
                  {classes.length > 0 ? classes.map((c) => c.className).join(', ') : 'None configured yet'}
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Upload Excel */}
          <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-extrabold text-slate-900 text-sm">
                Step 2: Upload Completed Excel File (.xlsx, .xls, .csv)
              </div>
              <p className="text-slate-600 mt-0.5">
                {fileName
                  ? `Selected file: ${fileName}`
                  : 'Files with missing columns, blank rows, or invalid grades/classes will be rejected.'}
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0">
              {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#1e3a8a]" />}
              <span>{parsing ? 'Validating...' : 'Choose Excel File'}</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                disabled={parsing || submitting || grades.length === 0 || classes.length === 0}
                onChange={(e) => {
                  const chosen = e.target.files?.[0] || null;
                  handleFileChange(chosen);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          {(grades.length === 0 || classes.length === 0) && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 font-semibold">
              Configure your school&apos;s Grade Levels and Class Streams in Academic Setup before importing students.
            </div>
          )}

          {/* Rejection Banner */}
          {validationErrors.length > 0 && (
            <div className="p-4 rounded-xl bg-red-50 border-2 border-red-300 space-y-2">
              <div className="flex items-center gap-2 font-extrabold text-red-900 text-sm">
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
                <span>
                  Import Rejected ({validationErrors.length} issue
                  {validationErrors.length === 1 ? '' : 's'} found) — Fix &amp; Re-Upload
                </span>
              </div>
              <p className="text-red-800">
                Your Excel file does not meet all system requirements. Correct the items below and
                upload the file again:
              </p>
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

          {/* Validated Preview */}
          {previewRows.length > 0 && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center gap-2 text-emerald-900 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  Validation passed: {previewRows.length} student record
                  {previewRows.length === 1 ? '' : 's'} ready to import with 0 blank rows or errors.
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-60">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 uppercase sticky top-0">
                      <th className="text-left px-3 py-2">Row</th>
                      <th className="text-left px-3 py-2">Full Name</th>
                      <th className="text-left px-3 py-2">Gender</th>
                      <th className="text-left px-3 py-2">Grade &amp; Class</th>
                      <th className="text-left px-3 py-2">Year</th>
                      <th className="text-left px-3 py-2">Student ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewRows.slice(0, 100).map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="px-3 py-2 text-slate-500 font-mono">#{r.rowNumber}</td>
                        <td className="px-3 py-2 font-bold text-slate-900">{r.fullName}</td>
                        <td className="px-3 py-2">{r.gender}</td>
                        <td className="px-3 py-2">
                          {r.gradeLevel} {r.className}
                        </td>
                        <td className="px-3 py-2">{r.academicYear}</td>
                        <td className="px-3 py-2 font-mono text-slate-600">
                          {r.studentIdNumber || 'Auto-assign'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
            disabled={submitting || previewRows.length === 0}
            onClick={handleConfirmImport}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {submitting
                ? 'Importing Students...'
                : `Confirm & Import ${previewRows.length || 0} Students`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
