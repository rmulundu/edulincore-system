import { KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  FileSpreadsheet,
  Filter,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AlertBanner } from '../../../components/MotionPrimitives.tsx';
import { useAuth } from '../../../context/AuthContext.tsx';
import { apiRequest } from '../../../lib/api.ts';
import { ASSESSMENT_TYPES, isPrimaryGrade } from '../../../lib/grading.ts';
import type { TeacherAssignmentItem } from '../TeacherDashboardPage.tsx';
import {
  BatchSaveProgress,
  MarkEntryWorkflowBar,
  MarkSortBy,
  MarkViewFilter,
} from './MarkEntryWorkflowBar.tsx';
import { MarkExcelImportModal } from './MarkExcelImportModal.tsx';
import {
  cleanScoreInput,
  isRowDirty,
  isScoreOutOfRange,
  PrimaryGradeCell,
  SavedIndicator,
  SecondaryGradeCell,
  StudentMarkRow,
  validateMarkEntries,
} from './markEntryUtils.tsx';

interface MarksEntryWorkspaceProps {
  mode: 'primary' | 'secondary';
  assignments: TeacherAssignmentItem[];
  years: string[];
  initialAssignment?: TeacherAssignmentItem | null;
}

interface FilterSelection {
  year: string;
  term: string;
  grade: string;
  className: string;
  subjectId: number;
  assessmentType: string;
}

interface LookupResult {
  enrollmentId: number;
  studentId: number;
  studentIdNumber: string;
  fullName: string;
  gender: string;
  academicYear: string;
  gradeLevel: string;
  className: string;
  subjectId: number;
  subjectName: string;
}

const PER_PAGE = 20;
const MAX_BATCH_SAVE_SIZE = 20;

function sortStudentMarkRows(list: StudentMarkRow[], sortBy: MarkSortBy): StudentMarkRow[] {
  const copy = [...list];
  if (sortBy === 'id') {
    return copy.sort((a, b) =>
      a.studentIdNumber.localeCompare(b.studentIdNumber, undefined, { numeric: true })
    );
  }
  return copy.sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export function MarksEntryWorkspace({
  mode,
  assignments,
  years,
  initialAssignment,
}: MarksEntryWorkspaceProps) {
  const { idToken } = useAuth();
  const [year, setYear] = useState(years[0] || '2026');
  const [term, setTerm] = useState('Term 1');
  const [grade, setGrade] = useState(
    initialAssignment?.gradeLevel || assignments[0]?.gradeLevel || ''
  );
  const [className, setClassName] = useState(
    initialAssignment?.className || assignments[0]?.className || ''
  );
  const [subjectId, setSubjectId] = useState<number>(
    initialAssignment?.subjectId || assignments[0]?.subjectId || 0
  );
  const [assessmentType, setAssessmentType] = useState<string>('Test 1');

  const isPrimary = grade ? isPrimaryGrade(grade) : mode === 'primary';
  const nounSingular = isPrimary ? 'pupil' : 'student';
  const nounPlural = isPrimary ? 'pupils' : 'students';

  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const [rows, setRows] = useState<StudentMarkRow[]>([]);
  const [availableYearsForClass, setAvailableYearsForClass] = useState<string[]>([]);
  const [editingEids, setEditingEids] = useState<Set<number>>(() => new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingRowId, setSavingRowId] = useState<number | null>(null);
  const [batchProgress, setBatchProgress] = useState<BatchSaveProgress | null>(null);
  const [toastMsg, setToastMsg] = useState('');
  const [error, setError] = useState('');

  const [viewFilter, setViewFilter] = useState<MarkViewFilter>('pending');
  const [sortBy, setSortBy] = useState<MarkSortBy>('name');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<LookupResult[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);

  const [highlightedEid, setHighlightedEid] = useState<number | null>(null);
  const [missingCursor, setMissingCursor] = useState(0);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [pendingContext, setPendingContext] = useState<FilterSelection | null>(null);

  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const rowRefs = useRef<Record<number, HTMLTableRowElement | null>>({});
  const pendingJumpEidRef = useRef<number | null>(null);
  const lookupContainerRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const loadAbortRef = useRef<AbortController | null>(null);
  const hydratedDraftKeyRef = useRef<string>('');

  useEffect(() => {
    if (initialAssignment) {
      setGrade(initialAssignment.gradeLevel);
      setClassName(initialAssignment.className);
      setSubjectId(initialAssignment.subjectId);
      setPendingContext(null);
    }
  }, [initialAssignment]);

  useEffect(() => {
    if (years.length > 0 && !years.includes(year)) {
      setYear(years[0]);
    }
  }, [years, year]);

  const gradeList = useMemo(
    () => Array.from(new Set(assignments.map((a) => a.gradeLevel))).sort(),
    [assignments]
  );

  const classList = useMemo(
    () =>
      Array.from(
        new Set(
          assignments.filter((a) => !grade || a.gradeLevel === grade).map((a) => a.className)
        )
      ).sort(),
    [assignments, grade]
  );

  const subjectList = useMemo(() => {
    const filtered = assignments.filter(
      (a) => (!grade || a.gradeLevel === grade) && (!className || a.className === className)
    );
    return Array.from(new Map(filtered.map((a) => [a.subjectId, a])).values());
  }, [assignments, grade, className]);

  // Enforce strict assignment cascade validity
  useEffect(() => {
    if (assignments.length === 0) return;
    if (!grade || !gradeList.includes(grade)) {
      setGrade(assignments[0].gradeLevel);
      setClassName(assignments[0].className);
      setSubjectId(assignments[0].subjectId);
      return;
    }
    if (classList.length > 0 && !classList.includes(className)) {
      const nextClass = classList[0];
      setClassName(nextClass);
      const match = assignments.find((a) => a.gradeLevel === grade && a.className === nextClass);
      if (match) setSubjectId(match.subjectId);
      return;
    }
    if (subjectList.length > 0 && !subjectList.some((s) => s.subjectId === subjectId)) {
      setSubjectId(subjectList[0].subjectId);
    }
  }, [assignments, grade, className, subjectId, gradeList, classList, subjectList]);

  const isExactAssignmentValid = useMemo(
    () =>
      assignments.some(
        (a) => a.gradeLevel === grade && a.className === className && a.subjectId === subjectId
      ),
    [assignments, grade, className, subjectId]
  );

  const ready = Boolean(
    year && term && grade && className && subjectId && assessmentType && isExactAssignmentValid
  );

  const draftStorageKey = ready
    ? `edulincore_marks_draft:${year}:${term}:${grade}:${className}:${subjectId}:${assessmentType}`
    : '';

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(''), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const loadMarks = useCallback(async () => {
    if (!idToken || !ready) return;
    loadAbortRef.current?.abort();
    const controller = new AbortController();
    loadAbortRef.current = controller;

    hydratedDraftKeyRef.current = '';
    setLoading(true);
    setError('');
    setConfirmResetOpen(false);
    setEditingEids(new Set());
    try {
      const params = new URLSearchParams({
        academicYear: year,
        term,
        assessmentType,
        gradeLevel: grade,
        className,
        subjectId: String(subjectId),
      });
      const res = await apiRequest<{
        availableYearsForClass?: string[];
        students: Array<{
          enrollmentId: number;
          studentId: number;
          studentIdNumber: string;
          fullName: string;
          gender: string;
          score: string;
          absent: boolean;
        }>;
      }>(`/api/teacher/marks?${params.toString()}`, {
        token: idToken,
        signal: controller.signal,
        timeoutMs: 25000,
      });

      // Restore any unsaved local draft entries so a teacher never loses typed marks on refresh
      let draftMap: Record<string, { score: string; absent: boolean }> = {};
      if (draftStorageKey) {
        try {
          const rawDraft = window.sessionStorage.getItem(draftStorageKey);
          if (rawDraft) draftMap = JSON.parse(rawDraft);
        } catch {
          draftMap = {};
        }
      }

      const mappedRows: StudentMarkRow[] = (res.students || []).map((s) => {
        const draft = draftMap[String(s.enrollmentId)];
        return {
          ...s,
          score: draft ? draft.score : s.score,
          absent: draft ? Boolean(draft.absent) : s.absent,
          originalScore: s.score,
          originalAbsent: s.absent,
          savedStatus: s.absent || s.score !== '' ? 'saved' : 'pending',
        };
      });

      setAvailableYearsForClass(res.availableYearsForClass || []);
      hydratedDraftKeyRef.current = draftStorageKey;
      setRows(mappedRows);

      const jumpEid = pendingJumpEidRef.current;
      const jumpTarget = jumpEid ? mappedRows.find((r) => r.enrollmentId === jumpEid) : undefined;
      if (jumpTarget) {
        pendingJumpEidRef.current = null;
        const targetView: MarkViewFilter = jumpTarget.savedStatus;
        setViewFilter(targetView);
        const tabRows = sortStudentMarkRows(
          mappedRows.filter((r) => r.savedStatus === targetView),
          sortBy
        );
        const pos = tabRows.findIndex((r) => r.enrollmentId === jumpTarget.enrollmentId);
        setPage(pos >= 0 ? Math.floor(pos / PER_PAGE) + 1 : 1);
        setHighlightedEid(jumpTarget.enrollmentId);
        setTimeout(() => {
          rowRefs.current[jumpTarget.enrollmentId]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
          if (jumpTarget.savedStatus === 'pending' && !jumpTarget.absent) {
            inputRefs.current[jumpTarget.enrollmentId]?.focus();
          }
        }, 80);
        setTimeout(() => {
          setHighlightedEid((prev) => (prev === jumpTarget.enrollmentId ? null : prev));
        }, 3400);
      } else {
        setPage(1);
        const hasPending = mappedRows.some((r) => r.savedStatus === 'pending');
        const hasSaved = mappedRows.some((r) => r.savedStatus === 'saved');
        if (hasPending) {
          setViewFilter('pending');
        } else if (hasSaved) {
          setViewFilter('saved');
        } else {
          setViewFilter('pending');
        }
      }
    } catch (e) {
      if ((e as { name?: string })?.name === 'AbortError') return;
      setError(e instanceof Error ? e.message : `Unable to fetch ${nounSingular} roster.`);
    } finally {
      if (loadAbortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [idToken, ready, year, term, assessmentType, grade, className, subjectId, nounSingular, draftStorageKey]);

  useEffect(() => {
    loadMarks();
    return () => loadAbortRef.current?.abort();
  }, [loadMarks]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (lookupContainerRef.current && !lookupContainerRef.current.contains(e.target as Node)) {
        setLookupOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const runSystemIdLookup = useCallback(
    async (rawQuery: string) => {
      const q = rawQuery.trim();
      if (!idToken || !q) {
        setLookupResults([]);
        setLookupLoading(false);
        return;
      }
      setLookupLoading(true);
      try {
        const params = new URLSearchParams({ q });
        if (year) params.set('academicYear', year);
        const res = await apiRequest<{ results: LookupResult[] }>(
          `/api/teacher/students/lookup?${params.toString()}`,
          { token: idToken }
        );
        setLookupResults(res.results || []);
      } catch {
        setLookupResults([]);
      } finally {
        setLookupLoading(false);
      }
    },
    [idToken, year]
  );

  useEffect(() => {
    const q = lookupQuery.trim();
    if (q.length < 2) {
      if (!q) setLookupResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      runSystemIdLookup(q);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [lookupQuery, runSystemIdLookup]);

  // Persist dirty draft marks locally while editing (only after initial load hydrated this key)
  useEffect(() => {
    if (!draftStorageKey || hydratedDraftKeyRef.current !== draftStorageKey) return;
    try {
      const dirtyObj: Record<string, { score: string; absent: boolean }> = {};
      let count = 0;
      for (const r of rows) {
        if (isRowDirty(r)) {
          dirtyObj[String(r.enrollmentId)] = { score: r.score, absent: r.absent };
          count++;
        }
      }
      if (count > 0) {
        window.sessionStorage.setItem(draftStorageKey, JSON.stringify(dirtyObj));
      } else {
        window.sessionStorage.removeItem(draftStorageKey);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [rows, draftStorageKey]);

  const pendingRows = useMemo(() => rows.filter((r) => r.savedStatus === 'pending'), [rows]);
  const savedRows = useMemo(() => rows.filter((r) => r.savedStatus === 'saved'), [rows]);
  const dirtyRows = useMemo(() => rows.filter(isRowDirty), [rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const matched = rows.filter(
        (r) =>
          r.fullName.toLowerCase().includes(q) || r.studentIdNumber.toLowerCase().includes(q)
      );
      const sorted = sortStudentMarkRows(matched, sortBy);
      return sorted.sort((a, b) => {
        const aExact = a.studentIdNumber.toLowerCase() === q ? 0 : 1;
        const bExact = b.studentIdNumber.toLowerCase() === q ? 0 : 1;
        if (aExact !== bExact) return aExact - bExact;
        const aStarts = a.studentIdNumber.toLowerCase().startsWith(q) ? 0 : 1;
        const bStarts = b.studentIdNumber.toLowerCase().startsWith(q) ? 0 : 1;
        return aStarts - bStarts;
      });
    }
    const base =
      viewFilter === 'pending' ? pendingRows : viewFilter === 'saved' ? savedRows : rows;
    return sortStudentMarkRows(base, sortBy);
  }, [rows, pendingRows, savedRows, viewFilter, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredRows.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  const highlightAndFocusRow = (eid: number) => {
    setHighlightedEid(eid);
    setTimeout(() => {
      const rowEl = rowRefs.current[eid];
      const inputEl = inputRefs.current[eid];
      if (inputEl && !inputEl.disabled) {
        inputEl.focus();
        inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        rowEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    setTimeout(() => {
      setHighlightedEid((prev) => (prev === eid ? null : prev));
    }, 3200);
  };

  const handleSearchSubmit = () => {
    if (filteredRows.length === 0) return;
    const first = filteredRows[0];
    setPage(1);
    highlightAndFocusRow(first.enrollmentId);
  };

  const handleSelectLookupResult = (item: LookupResult) => {
    setLookupOpen(false);
    setSearchQuery('');
    const isCurrentSheet =
      item.academicYear === year &&
      item.gradeLevel.toLowerCase() === grade.toLowerCase() &&
      item.className.toLowerCase() === className.toLowerCase() &&
      item.subjectId === subjectId;

    if (isCurrentSheet) {
      const target = rows.find((r) => r.enrollmentId === item.enrollmentId);
      if (target) {
        const targetView: MarkViewFilter = target.savedStatus;
        setViewFilter(targetView);
        const listForTab = sortStudentMarkRows(
          rows.filter((r) => r.savedStatus === targetView),
          sortBy
        );
        const pos = listForTab.findIndex((r) => r.enrollmentId === item.enrollmentId);
        setPage(pos >= 0 ? Math.floor(pos / PER_PAGE) + 1 : 1);
        highlightAndFocusRow(item.enrollmentId);
        return;
      }
    }

    pendingJumpEidRef.current = item.enrollmentId;
    requestFilterChange({
      year: item.academicYear,
      grade: item.gradeLevel,
      className: item.className,
      subjectId: item.subjectId,
    });
  };

  const jumpToNextPending = () => {
    if (pendingRows.length === 0) {
      showToast(`All ${nounSingular} marks are saved!`);
      return;
    }
    setSearchQuery('');
    const targetView: MarkViewFilter = viewFilter === 'saved' ? 'pending' : viewFilter;
    if (viewFilter === 'saved') setViewFilter('pending');
    const sortedPending = sortStudentMarkRows(pendingRows, sortBy);
    const idx = missingCursor % sortedPending.length;
    const target = sortedPending[idx];
    setMissingCursor(idx + 1);
    const listToPaginate =
      targetView === 'all' ? sortStudentMarkRows(rows, sortBy) : sortedPending;
    const pos = listToPaginate.findIndex((r) => r.enrollmentId === target.enrollmentId);
    const targetPage = pos >= 0 ? Math.floor(pos / PER_PAGE) + 1 : 1;
    setPage(targetPage);
    highlightAndFocusRow(target.enrollmentId);
  };

  const handleScoreChange = (eid: number, raw: string) => {
    const cleaned = cleanScoreInput(raw);
    setRows((prev) =>
      prev.map((r) => (r.enrollmentId === eid ? { ...r, score: cleaned } : r))
    );
  };

  const handleAbsentToggle = (eid: number, checked: boolean) => {
    setRows((prev) =>
      prev.map((r) =>
        r.enrollmentId === eid ? { ...r, absent: checked, score: checked ? '' : r.score } : r
      )
    );
  };

  const handleEnterEditMode = (row: StudentMarkRow) => {
    setEditingEids((prev) => {
      const next = new Set(prev);
      next.add(row.enrollmentId);
      return next;
    });
    if (!row.absent) {
      setTimeout(() => {
        inputRefs.current[row.enrollmentId]?.focus();
        inputRefs.current[row.enrollmentId]?.select();
      }, 30);
    }
  };

  const handleCancelRowEdit = (eid: number) => {
    setRows((prev) =>
      prev.map((r) =>
        r.enrollmentId === eid ? { ...r, score: r.originalScore, absent: r.originalAbsent } : r
      )
    );
    setEditingEids((prev) => {
      const next = new Set(prev);
      next.delete(eid);
      return next;
    });
    setError('');
  };

  const handleDiscardChanges = () => {
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        score: r.originalScore,
        absent: r.originalAbsent,
      }))
    );
    setEditingEids(new Set());
    setError('');
    showToast('Unsaved changes discarded.');
  };

  const persistEntries = async (
    targetRows: StudentMarkRow[],
    singleRowId?: number
  ): Promise<boolean> => {
    if (targetRows.length === 0) return true;
    const err = validateMarkEntries(targetRows);
    if (err) {
      setError(err);
      return false;
    }

    const orderedTargets = [...targetRows].sort((a, b) => a.enrollmentId - b.enrollmentId);
    const totalBatches = Math.ceil(orderedTargets.length / MAX_BATCH_SAVE_SIZE);

    setSaving(true);
    if (singleRowId !== undefined) setSavingRowId(singleRowId);
    setBatchProgress({
      currentBatch: 1,
      totalBatches,
      savedSoFar: 0,
      totalToSave: orderedTargets.length,
    });
    setError('');

    let savedSoFar = 0;
    let completedBatches = 0;

    const applySavedBatch = (
      list: StudentMarkRow[],
      chunkById: Map<number, StudentMarkRow>
    ): StudentMarkRow[] =>
      list.map((r) => {
        const submitted = chunkById.get(r.enrollmentId);
        if (!submitted) return r;
        const cleared = !submitted.absent && submitted.score.trim() === '';
        const nextScore = submitted.absent ? '' : submitted.score.trim();
        return {
          ...r,
          score: nextScore,
          absent: submitted.absent,
          originalScore: nextScore,
          originalAbsent: submitted.absent,
          savedStatus: (cleared ? 'pending' : 'saved') as 'pending' | 'saved',
        };
      });

    try {
      for (let offset = 0; offset < orderedTargets.length; offset += MAX_BATCH_SAVE_SIZE) {
        const chunk = orderedTargets.slice(offset, offset + MAX_BATCH_SAVE_SIZE);
        const currentBatch = Math.floor(offset / MAX_BATCH_SAVE_SIZE) + 1;

        setBatchProgress({
          currentBatch,
          totalBatches,
          savedSoFar,
          totalToSave: orderedTargets.length,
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
            entries: chunk.map((e) => ({
              enrollmentId: e.enrollmentId,
              studentId: e.studentId,
              studentIdNumber: e.studentIdNumber,
              score: e.absent ? '' : e.score.trim(),
              absent: e.absent,
            })),
          },
        });

        const chunkById = new Map(chunk.map((e) => [e.enrollmentId, e]));
        setRows((prev) => applySavedBatch(prev, chunkById));
        setEditingEids((prev) => {
          const next = new Set(prev);
          for (const e of chunk) next.delete(e.enrollmentId);
          return next;
        });

        savedSoFar += chunk.length;
        completedBatches = currentBatch;
        setBatchProgress({
          currentBatch,
          totalBatches,
          savedSoFar,
          totalToSave: orderedTargets.length,
        });
      }

      const allTargetById = new Map(orderedTargets.map((e) => [e.enrollmentId, e]));
      const projectedRows = applySavedBatch(rows, allTargetById);
      const remainingPending = projectedRows.filter((r) => r.savedStatus === 'pending').length;
      const totalSaved = projectedRows.filter((r) => r.savedStatus === 'saved').length;

      if (viewFilter === 'pending' && remainingPending === 0 && totalSaved > 0) {
        setViewFilter('saved');
        setPage(1);
      }

      if (orderedTargets.length === 1) {
        const one = orderedTargets[0];
        const cleared = !one.absent && one.score.trim() === '';
        showToast(
          cleared
            ? `Cleared mark for ${one.fullName.toUpperCase()} — moved to Pending.`
            : `Saved mark for ${one.fullName.toUpperCase()} — moved to Saved.`
        );
      } else if (totalBatches > 1) {
        showToast(
          `Saved ${orderedTargets.length} ${nounSingular} marks in ${totalBatches} batches (max ${MAX_BATCH_SAVE_SIZE}/batch) — moved to Saved.`
        );
      } else {
        showToast(`Saved ${orderedTargets.length} ${nounSingular} marks — moved to Saved.`);
      }
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unable to save marks.';
      if (completedBatches > 0) {
        setError(
          `${msg} (${savedSoFar} of ${orderedTargets.length} marks across ${completedBatches} batch${
            completedBatches === 1 ? '' : 'es'
          } were already saved — remaining marks stay in Pending for retry.)`
        );
      } else {
        setError(msg);
      }
      return false;
    } finally {
      setSaving(false);
      setSavingRowId(null);
      setBatchProgress(null);
    }
  };

  const applyFilterSelection = (next: FilterSelection) => {
    setYear(next.year);
    setTerm(next.term);
    setGrade(next.grade);
    setClassName(next.className);
    setSubjectId(next.subjectId);
    setAssessmentType(next.assessmentType);
    setPendingContext(null);
  };

  const requestFilterChange = (patch: Partial<FilterSelection>) => {
    let nextGrade = patch.grade ?? grade;
    let nextClass = patch.className ?? className;
    let nextSubject = patch.subjectId ?? subjectId;

    if (patch.grade !== undefined) {
      const firstForGrade = assignments.find((a) => a.gradeLevel === nextGrade);
      if (firstForGrade) {
        nextClass = firstForGrade.className;
        nextSubject = firstForGrade.subjectId;
      }
    } else if (patch.className !== undefined) {
      const firstForClass = assignments.find(
        (a) => a.gradeLevel === nextGrade && a.className === nextClass
      );
      if (firstForClass) {
        nextSubject = firstForClass.subjectId;
      }
    }

    const nextSelection: FilterSelection = {
      year: patch.year ?? year,
      term: patch.term ?? term,
      grade: nextGrade,
      className: nextClass,
      subjectId: nextSubject,
      assessmentType: patch.assessmentType ?? assessmentType,
    };

    if (dirtyRows.length > 0) {
      setPendingContext(nextSelection);
      return;
    }
    applyFilterSelection(nextSelection);
  };

  const handleScoreKeyDown = (e: KeyboardEvent<HTMLInputElement>, rowIndex: number) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    for (let i = rowIndex + 1; i < paginatedRows.length; i++) {
      const candidate = paginatedRows[i];
      const editable =
        candidate.savedStatus === 'pending' ||
        editingEids.has(candidate.enrollmentId) ||
        isRowDirty(candidate);
      if (editable && !candidate.absent) {
        inputRefs.current[candidate.enrollmentId]?.focus();
        return;
      }
    }
  };

  const executeResetAll = async () => {
    setConfirmResetOpen(false);
    if (!ready) return;
    setSaving(true);
    setError('');
    try {
      await apiRequest('/api/teacher/marks/reset', {
        method: 'DELETE',
        token: idToken,
        body: {
          academicYear: year,
          term,
          assessmentType,
          gradeLevel: grade,
          className,
          subjectId,
        },
      });
      await loadMarks();
      showToast('All marks cleared for the selected class and assessment.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to reset marks.');
    } finally {
      setSaving(false);
    }
  };

  const selectedSubjectName =
    subjectList.find((s) => s.subjectId === subjectId)?.subjectName || '';

  return (
    <div className="space-y-4 pb-8">
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-emerald-700 text-white px-5 py-3 rounded-xl shadow-xl font-bold text-sm z-50 whitespace-nowrap"
        >
          {toastMsg}
        </div>
      )}

      {/* Top Portal Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div>
          <h1 className="font-extrabold text-slate-900 text-lg">
            {isPrimary ? 'Primary Mark Entry' : 'Secondary Mark Entry'}
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            {isPrimary
              ? 'Division 1–4 & Fail live grading · Unmarked learners start in Pending and lock once saved'
              : 'ECZ Secondary live grading (1–9) · Unmarked learners start in Pending and lock once saved'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {assignments.length > 0 && (
            <button
              type="button"
              disabled={loading || saving}
              onClick={() => setImportModalOpen(true)}
              className="edulin-btn min-h-[42px] px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-4 h-4 shrink-0" />
              <span>Import Marks (Excel)</span>
            </button>
          )}

          <button
            type="button"
            disabled={loading || saving}
            onClick={loadMarks}
            className="edulin-btn min-h-[42px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 text-[#1e3a8a] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Roster</span>
          </button>

          {ready && savedRows.length > 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmResetOpen(true)}
              className="edulin-btn min-h-[42px] px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border border-red-300 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>Reset All Marks</span>
            </button>
          )}
        </div>
      </div>

      {/* Destructive Reset Confirmation */}
      <AlertBanner
        visible={confirmResetOpen}
        className="bg-red-50 border border-red-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <span className="text-sm font-bold text-red-950">
          Are you sure you want to delete ALL saved marks for {grade} {className} (
          {selectedSubjectName} · {term} {year} · {assessmentType})?
        </span>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(false)}
            className="edulin-btn min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={executeResetAll}
            className="edulin-btn min-h-[42px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer"
          >
            Yes, Delete All Marks
          </button>
        </div>
      </AlertBanner>

      {/* Unsaved Changes Guard Banner */}
      <AlertBanner
        visible={Boolean(pendingContext)}
        className="bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs"
      >
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold text-amber-950">
              You have {dirtyRows.length} unsaved {dirtyRows.length === 1 ? 'mark' : 'marks'} before
              switching
            </div>
            <div className="text-xs text-amber-900 mt-0.5">
              Save your changes first or discard them before loading the newly selected term/class.
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => setPendingContext(null)}
            className="edulin-btn min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Stay Here
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              if (!pendingContext) return;
              handleDiscardChanges();
              applyFilterSelection(pendingContext);
            }}
            className="edulin-btn min-h-[40px] px-3.5 py-2 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            Discard &amp; Switch
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              if (!pendingContext) return;
              const ok = await persistEntries(dirtyRows);
              if (ok) applyFilterSelection(pendingContext);
            }}
            className="edulin-btn min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>Save &amp; Switch</span>
          </button>
        </div>
      </AlertBanner>

      <AlertBanner
        visible={Boolean(error)}
        className="p-4 rounded-xl bg-red-50 border border-red-300 text-sm font-semibold text-red-800"
      >
        {error}
      </AlertBanner>

      {/* Collapsible Class & Assessment Filters */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setFiltersExpanded((v) => !v)}
          className="w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 text-left cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-[#1e3a8a] flex items-center justify-center shrink-0">
              <Filter className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Class &amp; Assessment Selection
              </h3>
              {ready && (
                <p className="text-xs sm:text-sm font-semibold text-[#1e3a8a] mt-0.5">
                  {grade} Class {className} · {selectedSubjectName} · {term} ({year}) ·{' '}
                  {assessmentType}
                </p>
              )}
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0">
            <span>{filtersExpanded ? 'Hide Filters' : 'Change Class / Test'}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${filtersExpanded ? 'rotate-180' : ''}`}
            />
          </span>
        </button>

        {filtersExpanded && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Academic Year</label>
              <select
                value={year}
                onChange={(e) => requestFilterChange({ year: e.target.value })}
                className="w-full min-h-[42px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
              >
                {(years.length ? years : ['2026']).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Term</label>
              <select
                value={term}
                onChange={(e) => requestFilterChange({ term: e.target.value })}
                className="w-full min-h-[42px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Grade Level</label>
              <select
                value={grade}
                onChange={(e) => requestFilterChange({ grade: e.target.value })}
                className="w-full min-h-[42px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
              >
                <option value="">Choose Grade...</option>
                {gradeList.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Class Stream</label>
              <select
                value={className}
                onChange={(e) => requestFilterChange({ className: e.target.value })}
                className="w-full min-h-[42px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
              >
                <option value="">Choose Class...</option>
                {classList.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Assigned Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => requestFilterChange({ subjectId: Number(e.target.value) })}
                className="w-full min-h-[42px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
              >
                <option value={0}>Choose Subject...</option>
                {subjectList.map((s) => (
                  <option key={s.subjectId} value={s.subjectId}>
                    {s.subjectName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Assessment Type
              </label>
              <select
                value={assessmentType}
                onChange={(e) => requestFilterChange({ assessmentType: e.target.value })}
                className="w-full min-h-[42px] bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm text-slate-900 font-medium"
              >
                {ASSESSMENT_TYPES.map((va) => (
                  <option key={va} value={va}>
                    {va}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {assignments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-600">
          No subject assignments found for your account. Ask your School IT Officer to assign your
          classes and subjects.
        </div>
      ) : (
        <>
          {/* Quick Locate by System ID across all teacher-assigned classes */}
          <div
            ref={lookupContainerRef}
            className="bg-white rounded-2xl shadow-xs border border-slate-200 p-4 sm:px-5 relative"
          >
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="shrink-0">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1e3a8a]">
                  Quick Locate by System ID
                </div>
                <div className="text-xs text-slate-600">
                  Find any learner across your assigned classes and jump straight to their score box.
                </div>
              </div>
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={lookupQuery}
                  onFocus={() => setLookupOpen(true)}
                  onChange={(e) => {
                    setLookupQuery(e.target.value);
                    setLookupOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (lookupResults.length > 0) {
                        handleSelectLookupResult(lookupResults[0]);
                      } else if (lookupQuery.trim()) {
                        setLookupOpen(true);
                        runSystemIdLookup(lookupQuery);
                      }
                    }
                  }}
                  placeholder="Enter System ID (e.g. 2650093) or learner name..."
                  aria-label="Quick locate learner by System ID across assigned classes"
                  className="w-full min-h-[42px] pl-10 pr-10 py-2 bg-slate-50 focus:bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1e3a8a]/25 focus:border-[#1e3a8a]"
                />
                {lookupLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#1e3a8a] absolute right-3 top-1/2 -translate-y-1/2" />
                ) : lookupQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setLookupQuery('');
                      setLookupResults([]);
                      setLookupOpen(false);
                    }}
                    aria-label="Clear quick locate"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : null}

                {lookupOpen && lookupQuery.trim().length >= 2 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-300 rounded-xl shadow-xl z-30 max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {lookupLoading && lookupResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-600">
                        Searching your assigned classes...
                      </div>
                    ) : lookupResults.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-slate-600">
                        No assigned {nounSingular} matched &ldquo;{lookupQuery.trim()}&rdquo;.
                      </div>
                    ) : (
                      lookupResults.map((item) => {
                        const isHere =
                          item.academicYear === year &&
                          item.gradeLevel.toLowerCase() === grade.toLowerCase() &&
                          item.className.toLowerCase() === className.toLowerCase() &&
                          item.subjectId === subjectId;
                        return (
                          <button
                            key={`${item.enrollmentId}-${item.subjectId}`}
                            type="button"
                            onClick={() => handleSelectLookupResult(item)}
                            className="w-full px-4 py-2.5 text-left hover:bg-blue-50/70 flex flex-wrap items-center justify-between gap-2 cursor-pointer transition"
                          >
                            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 font-mono font-bold text-xs text-[#1e3a8a] tabular-nums">
                                {item.studentIdNumber}
                              </span>
                              <span className="font-bold text-sm text-slate-900 truncate uppercase">
                                {item.fullName}
                              </span>
                              <span className="text-xs text-slate-600">
                                {item.gradeLevel} {item.className} · {item.subjectName} ({item.academicYear})
                              </span>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1e3a8a] whitespace-nowrap shrink-0">
                              <span>{isHere ? 'Focus Row' : 'Open Sheet'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {ready && (
            <>
          <MarkEntryWorkflowBar
            sticky={!isPrimary}
            viewFilter={viewFilter}
            sortBy={sortBy}
            totalCount={rows.length}
            pendingCount={pendingRows.length}
            savedCount={savedRows.length}
            dirtyCount={dirtyRows.length}
            searchQuery={searchQuery}
            saving={saving}
            batchProgress={batchProgress}
            nounPlural={nounPlural}
            onSetViewFilter={(view) => {
              setViewFilter(view);
              setPage(1);
            }}
            onSortChange={(nextSort) => {
              setSortBy(nextSort);
              setPage(1);
            }}
            onSearchChange={(q) => {
              setSearchQuery(q);
              setPage(1);
            }}
            onSearchSubmit={handleSearchSubmit}
            onJumpNextPending={jumpToNextPending}
            onSaveAll={() => persistEntries(dirtyRows)}
            onDiscardChanges={handleDiscardChanges}
          />

          <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-sm font-medium text-slate-600">
                Loading {nounSingular} roster...
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[760px]">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 text-xs uppercase tracking-wider font-bold border-b border-slate-200">
                        <th className="px-4 py-3.5 w-36">System ID</th>
                        <th className="px-4 py-3.5">
                          {isPrimary ? "Pupil's Full Name" : 'Student Name'}
                        </th>
                        <th className="px-4 py-3.5 text-center w-36">Score (0–100)</th>
                        <th className="px-4 py-3.5 text-center w-40">
                          {isPrimary ? 'Division' : 'ECZ Grade'}
                        </th>
                        <th className="px-4 py-3.5 text-center w-32">Attendance</th>
                        <th className="px-4 py-3.5 text-right w-52">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm text-slate-800">
                      {paginatedRows.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-10 text-center text-slate-600">
                            {searchQuery ? (
                              `No ${nounPlural} matched "${searchQuery}".`
                            ) : rows.length === 0 ? (
                              <div className="space-y-2.5">
                                <div className="font-semibold text-slate-800">
                                  No {nounPlural} are enrolled in {grade} {className} for {year}.
                                </div>
                                {availableYearsForClass.length > 0 && (
                                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                                    <span>Enrollments for this class exist in:</span>
                                    {availableYearsForClass.map((availYr) => (
                                      <button
                                        key={availYr}
                                        type="button"
                                        onClick={() => requestFilterChange({ year: availYr })}
                                        className="edulin-btn px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white font-semibold hover:bg-blue-950 cursor-pointer"
                                      >
                                        Switch to {availYr}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ) : viewFilter === 'pending' && savedRows.length > 0 ? (
                              <div className="space-y-2">
                                <div className="font-semibold text-emerald-800">
                                  All {savedRows.length} {nounPlural} have saved marks for {term}{' '}
                                  {year} ({assessmentType}).
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setViewFilter('saved')}
                                  className="edulin-btn px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                                >
                                  View Saved Marks ({savedRows.length})
                                </button>
                              </div>
                            ) : (
                              `No ${viewFilter === 'all' ? '' : `${viewFilter} `}${nounSingular} records found for this class.`
                            )}
                          </td>
                        </tr>
                      ) : (
                        paginatedRows.map((s, idx) => {
                          const dirty = isRowDirty(s);
                          const isEditingSaved =
                            s.savedStatus === 'saved' &&
                            (editingEids.has(s.enrollmentId) || dirty);
                          const isLockedSaved = s.savedStatus === 'saved' && !isEditingSaved;
                          const invalid = isScoreOutOfRange(s.score, s.absent);
                          const isHighlighted = highlightedEid === s.enrollmentId;
                          const isRowSaving = saving && savingRowId === s.enrollmentId;

                          return (
                            <tr
                              key={s.enrollmentId}
                              ref={(el) => {
                                rowRefs.current[s.enrollmentId] = el;
                              }}
                              className={`transition ${
                                isHighlighted
                                  ? 'blink-highlight'
                                  : isEditingSaved || dirty
                                    ? 'bg-indigo-50/60'
                                    : s.savedStatus === 'saved'
                                      ? 'bg-emerald-50/25 hover:bg-slate-50'
                                      : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="px-4 py-3 text-xs tabular-nums">
                                <span className="inline-block px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 font-mono font-bold text-[#1e3a8a]">
                                  {s.studentIdNumber}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-bold text-slate-900">
                                <div className="flex items-center gap-2">
                                  <span className="uppercase">{s.fullName}</span>
                                  {isLockedSaved && (
                                    <Lock
                                      className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                                      aria-label="Locked saved mark"
                                    />
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-center">
                                <input
                                  ref={(el) => {
                                    inputRefs.current[s.enrollmentId] = el;
                                  }}
                                  type="text"
                                  inputMode="decimal"
                                  disabled={isLockedSaved || s.absent || saving}
                                  value={s.score}
                                  onChange={(e) =>
                                    handleScoreChange(s.enrollmentId, e.target.value)
                                  }
                                  onKeyDown={(e) => handleScoreKeyDown(e, idx)}
                                  placeholder={s.absent ? 'ABS' : '0–100'}
                                  aria-label={`Score for ${s.fullName}`}
                                  className={`w-28 min-h-[42px] text-center font-bold rounded-xl py-2 px-3 text-base tabular-nums border-2 focus:outline-none focus:ring-2 transition ${
                                    invalid
                                      ? 'border-red-500 bg-red-50 text-red-900 focus:ring-red-200'
                                      : dirty || isEditingSaved
                                        ? 'border-[#1e3a8a] bg-white text-slate-950 focus:ring-[#1e3a8a]/25'
                                        : isLockedSaved
                                          ? 'border-emerald-200 bg-emerald-50/50 text-slate-800'
                                          : 'border-slate-300 bg-white text-slate-900 focus:border-[#1e3a8a] focus:ring-[#1e3a8a]/20'
                                  } disabled:opacity-80 disabled:cursor-not-allowed`}
                                />
                              </td>
                              <td className="px-4 py-3 text-center">
                                {isPrimary ? (
                                  <PrimaryGradeCell score={s.score} absent={s.absent} />
                                ) : (
                                  <SecondaryGradeCell score={s.score} absent={s.absent} />
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <label
                                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 select-none transition ${
                                    isLockedSaved
                                      ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                                      : s.absent
                                        ? 'bg-red-50 border-red-400 text-red-900 cursor-pointer'
                                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={isLockedSaved || saving}
                                    checked={s.absent}
                                    onChange={(e) =>
                                      handleAbsentToggle(s.enrollmentId, e.target.checked)
                                    }
                                    className="w-4 h-4 rounded text-red-600 border-slate-400"
                                  />
                                  <span>Absent</span>
                                </label>
                              </td>
                              <td className="px-4 py-3 text-right">
                                {s.savedStatus === 'saved' ? (
                                  isEditingSaved ? (
                                    <div className="inline-flex items-center justify-end gap-2">
                                      <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => handleCancelRowEdit(s.enrollmentId)}
                                        className="edulin-btn min-h-[40px] px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                      >
                                        <X className="w-4 h-4 shrink-0" />
                                        <span>Cancel</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={saving || invalid || !dirty}
                                        onClick={() => persistEntries([s], s.enrollmentId)}
                                        className="edulin-btn min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
                                      >
                                        {isRowSaving ? (
                                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                                        ) : (
                                          <Save className="w-4 h-4 shrink-0" />
                                        )}
                                        <span>Update</span>
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="inline-flex items-center justify-end gap-2.5">
                                      <SavedIndicator />
                                      <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => handleEnterEditMode(s)}
                                        className="edulin-btn min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-blue-50 hover:border-[#1e3a8a] text-slate-800 hover:text-[#1e3a8a] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                                      >
                                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                                        <span>Edit</span>
                                      </button>
                                    </div>
                                  )
                                ) : dirty ? (
                                  <button
                                    type="button"
                                    disabled={saving || invalid}
                                    onClick={() => persistEntries([s], s.enrollmentId)}
                                    className="edulin-btn min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
                                  >
                                    {isRowSaving ? (
                                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                                    ) : (
                                      <Save className="w-4 h-4 shrink-0" />
                                    )}
                                    <span>Save</span>
                                  </button>
                                ) : (
                                  <span className="text-xs font-semibold text-amber-800">
                                    Pending
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {totalPages > 1 && (
                  <div className="p-4 border-t border-slate-200 flex flex-wrap justify-center items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="edulin-btn min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                    >
                      &laquo; Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setPage(n)}
                        className={`edulin-btn min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                          n === safePage
                            ? 'bg-[#1e3a8a] text-white'
                            : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        Page {n}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="edulin-btn min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Next &raquo;
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {dirtyRows.length > 0 && (
            <div className="sticky bottom-3 z-20 bg-[#1e3a8a] text-white rounded-2xl px-5 py-3.5 shadow-xl flex flex-wrap items-center justify-between gap-3 border border-blue-900">
              <div className="text-sm font-semibold">
                {dirtyRows.length} unsaved {nounSingular}{' '}
                {dirtyRows.length === 1 ? 'mark' : 'marks'} ready to submit
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleDiscardChanges}
                  className="edulin-btn min-h-[42px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4 shrink-0" />
                  <span>Discard</span>
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistEntries(dirtyRows)}
                  className="edulin-btn min-h-[42px] px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Save className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {saving
                      ? batchProgress && batchProgress.totalBatches > 1
                        ? `Saving Batch ${batchProgress.currentBatch}/${batchProgress.totalBatches} (${batchProgress.savedSoFar}/${batchProgress.totalToSave})...`
                        : 'Saving...'
                      : `Save All Marks (${dirtyRows.length})`}
                  </span>
                </button>
              </div>
            </div>
          )}
            </>
          )}
        </>
      )}

      {importModalOpen && (
        <MarkExcelImportModal
          assignments={assignments}
          years={years}
          initialFilter={{
            year,
            term,
            grade,
            className,
            subjectId,
            assessmentType,
          }}
          onClose={() => setImportModalOpen(false)}
          onImported={async (count) => {
            setImportModalOpen(false);
            await loadMarks();
            showToast(`Imported ${count} verified marks from Excel.`);
          }}
        />
      )}
    </div>
  );
}
