import { CheckCircle2 } from 'lucide-react';

export interface StudentMarkRow {
  enrollmentId: number;
  studentId: number;
  studentIdNumber: string;
  fullName: string;
  gender: string;
  score: string;
  absent: boolean;
  originalScore: string;
  originalAbsent: boolean;
  savedStatus: 'pending' | 'saved';
}

export function cleanScoreInput(raw: string): string {
  let cleaned = raw.replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot !== -1) {
    cleaned = cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
  }
  return cleaned;
}

export function isRowDirty(row: StudentMarkRow): boolean {
  const currentScore = row.absent ? '' : row.score.trim();
  const initialScore = row.originalAbsent ? '' : row.originalScore.trim();
  return row.absent !== row.originalAbsent || currentScore !== initialScore;
}

export function isScoreOutOfRange(score: string, absent: boolean): boolean {
  if (absent || score.trim() === '') return false;
  const numeric = Number(score.trim());
  return Number.isNaN(numeric) || numeric < 0 || numeric > 100;
}

export function validateMarkEntries(list: StudentMarkRow[]): string | null {
  for (const row of list) {
    if (row.absent) continue;
    const val = row.score.trim();
    if (val === '') {
      if (row.savedStatus === 'saved') continue;
      continue;
    }
    const numeric = Number(val);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
      return `Invalid mark for ${row.fullName}. Marks must be between 0 and 100.`;
    }
  }
  return null;
}

export function PrimaryGradeCell({ score, absent }: { score: string; absent: boolean }) {
  if (absent) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-200 text-slate-800">
        ABS
      </span>
    );
  }
  const trimmed = score.trim();
  if (trimmed === '') {
    return <span className="text-slate-400 text-sm">—</span>;
  }
  const numeric = Number(trimmed);
  if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
    return <span className="text-xs font-bold text-red-700">Invalid (0–100)</span>;
  }
  if (numeric >= 75) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900">
        Div 1 (EXC)
      </span>
    );
  }
  if (numeric >= 60) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-indigo-100 text-indigo-900">
        Div 2 (V.GOOD)
      </span>
    );
  }
  if (numeric >= 50) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-sky-100 text-sky-900">
        Div 3 (GOOD)
      </span>
    );
  }
  if (numeric >= 40) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-900">
        Div 4 (AVG)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-red-100 text-red-900">
      Fail
    </span>
  );
}

export function SecondaryGradeCell({ score, absent }: { score: string; absent: boolean }) {
  if (absent) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-slate-200 text-slate-800">
        ABS
      </span>
    );
  }
  const trimmed = score.trim();
  if (trimmed === '') {
    return <span className="text-slate-400 text-sm">—</span>;
  }
  const numeric = Number(trimmed);
  if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
    return <span className="text-xs font-bold text-red-700">Invalid (0–100)</span>;
  }
  if (numeric >= 75) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900">
        1 · Distinction
      </span>
    );
  }
  if (numeric >= 70) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-100 text-emerald-900">
        2 · Distinction
      </span>
    );
  }
  if (numeric >= 65) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-indigo-100 text-indigo-900">
        3 · Merit
      </span>
    );
  }
  if (numeric >= 60) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-indigo-100 text-indigo-900">
        4 · Merit
      </span>
    );
  }
  if (numeric >= 55) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-sky-100 text-sky-900">
        5 · Credit
      </span>
    );
  }
  if (numeric >= 50) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-sky-100 text-sky-900">
        6 · Credit
      </span>
    );
  }
  if (numeric >= 45) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-900">
        7 · Satisfactory
      </span>
    );
  }
  if (numeric >= 40) {
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-amber-100 text-amber-900">
        8 · Satisfactory
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold bg-red-100 text-red-900">
      9 · Unsatisfactory
    </span>
  );
}

export function SavedIndicator() {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="w-4 h-4 shrink-0" />
      <span>Saved</span>
    </span>
  );
}
