import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  MessageSquareWarning,
  Power,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { PasswordStrengthMeter } from '../../components/PasswordStrengthMeter.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { getSectionForGrade, TERMS } from '../../lib/grading.ts';
import { ItStudentImportModal } from '../it/ItStudentImportModal.tsx';

export type OpsSubTab = 'students' | 'staff' | 'school_it' | 'audit' | 'promotions' | 'debs';

interface TeacherAssignmentSummary {
  id: number;
  subjectId: number;
  subjectName: string;
  shortName: string;
  gradeLevel: string;
  className: string;
}

interface TeacherOverviewItem {
  id: number;
  fullName: string;
  email: string | null;
  phoneNumber: string;
  gender: string;
  level: string;
  requiresReset: number;
  createdAt?: string;
  assignmentCount: number;
  assignments?: TeacherAssignmentSummary[];
}

interface SchoolItOverviewItem {
  id: number;
  fullName: string;
  email: string | null;
  phoneNumber: string;
  gender: string;
  roleType?: string;
  isActive?: number;
  requiresReset: number;
  createdAt?: string;
}

interface OperationsOverview {
  academicYear: string;
  term: string;
  schoolLevel?: string;
  teachers: TeacherOverviewItem[];
  schoolItOfficers: SchoolItOverviewItem[];
  assignments: Array<{
    id: number;
    teacherId: number;
    teacherName: string;
    teacherLevel?: string;
    subjectId: number;
    subjectName: string;
    gradeLevel: string;
    className: string;
  }>;
  subjects: Array<{ id: number; subjectName: string; shortName: string }>;
  grades: Array<{ id: number; gradeName: string }>;
  classes: Array<{ id: number; className: string }>;
  submissionAudit: Array<{
    assignmentId: number;
    teacherId: number;
    teacherName: string;
    subjectId: number;
    subjectName: string;
    shortName: string;
    gradeLevel: string;
    className: string;
    expectedStudents: number;
    test1Count: number;
    test2Count: number;
    endOfTermCount: number;
  }>;
  debsFollowups: Array<{
    id: number;
    academicYear: string;
    term: string;
    category: string;
    subjectOrGrade: string | null;
    priority: string;
    status: string;
    notes: string;
    schoolResponse: string | null;
    createdAt: string;
  }>;
}

interface LinkedParentSummary {
  id: number;
  fullName: string;
  phoneNumber: string;
  email: string | null;
  relationship: string;
}

interface StudentRow {
  id: number;
  studentIdNumber: string;
  fullName: string;
  gender: string;
  dob: string | null;
  status?: string;
  academicYear: string;
  gradeLevel: string;
  className: string;
  promotionStatus: string;
  linkedParents?: LinkedParentSummary[];
}

interface StudentDetailResponse {
  student: {
    id: number;
    studentIdNumber: string;
    fullName: string;
    gender: string;
    dob: string | null;
    status: string;
    createdAt: string;
  };
  enrollments: Array<{
    id: number;
    academicYear: string;
    gradeLevel: string;
    className: string;
    promotionStatus: string;
    verificationStatus: string;
  }>;
  linkedParents: LinkedParentSummary[];
  recentMarks: Array<{
    id: number;
    academicYear: string;
    term: string;
    assessmentType: string;
    subjectName: string;
    score: number | null;
    absent: boolean;
  }>;
}

interface HeadteacherOperationsPageProps {
  initialSubTab?: OpsSubTab;
  onRefreshDashboard: () => Promise<void>;
}

export function HeadteacherOperationsPage({
  initialSubTab,
  onRefreshDashboard,
}: HeadteacherOperationsPageProps) {
  const { idToken } = useAuth();
  const [subTab, setSubTab] = useState<OpsSubTab>(initialSubTab || 'students');
  const [academicYear, setAcademicYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [data, setData] = useState<OperationsOverview | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [availableYears, setAvailableYears] = useState<string[]>(['2026', '2025']);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Sync subTab when navigated from dashboard cards
  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Add Student Form & Import Modal
  const [sName, setSName] = useState('');
  const [sGender, setSGender] = useState('Female');
  const [sDob, setSDob] = useState('');
  const [sGrade, setSGrade] = useState('');
  const [sClass, setSClass] = useState('');
  const [sYear, setSYear] = useState(String(new Date().getFullYear()));
  const [nextSystemId, setNextSystemId] = useState('');
  const [showImportModal, setShowImportModal] = useState(false);

  // Student Filter & Details Modal
  const [studentSearch, setStudentSearch] = useState('');
  const [studentGradeFilter, setStudentGradeFilter] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('');
  const [selectedStudentDetail, setSelectedStudentDetail] = useState<StudentDetailResponse | null>(
    null
  );
  const [loadingStudentDetail, setLoadingStudentDetail] = useState(false);

  // Add Teacher Form & Details Modal
  const [tName, setTName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tPhone, setTPhone] = useState('');
  const [tGender, setTGender] = useState('Male');
  const [tLevel, setTLevel] = useState('secondary');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherLevelFilter, setTeacherLevelFilter] = useState('all');
  const [selectedTeacher, setSelectedTeacher] = useState<TeacherOverviewItem | null>(null);

  // Assign Teacher Form
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [assignSubjectId, setAssignSubjectId] = useState('');
  const [assignGrade, setAssignGrade] = useState('');
  const [assignClass, setAssignClass] = useState('');
  const [confirmDeleteAssignmentId, setConfirmDeleteAssignmentId] = useState<number | null>(null);

  // Add School IT Form
  const [itName, setItName] = useState('');
  const [itPhone, setItPhone] = useState('');
  const [itEmail, setItEmail] = useState('');
  const [itGender, setItGender] = useState('Male');
  const [itRoleType, setItRoleType] = useState<'primary' | 'assistant'>('primary');
  const [itPassword, setItPassword] = useState('');

  // Student Promotion Form
  const [promoGradeFilter, setPromoGradeFilter] = useState('');
  const [nextYear, setNextYear] = useState('2027');
  const [nextGrade, setNextGrade] = useState('');
  const [nextClass, setNextClass] = useState('');
  const [promoStatus, setPromoStatus] = useState('Promoted');

  // DEBS Reply State
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});

  const loadOverview = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const [ov, stuRes] = await Promise.all([
        apiRequest<OperationsOverview>(
          `/api/headteacher/operations/overview?academicYear=${encodeURIComponent(academicYear)}&term=${encodeURIComponent(term)}`,
          { token: idToken }
        ),
        apiRequest<{ students: StudentRow[]; years?: string[]; nextSystemId?: string }>(
          `/api/headteacher/operations/students?academicYear=${encodeURIComponent(academicYear)}&previewYear=${encodeURIComponent(
            /^\d{4}$/.test(sYear.trim()) ? sYear.trim() : academicYear
          )}`,
          { token: idToken }
        ),
      ]);
      setData(ov);
      setStudents(stuRes.students || []);
      setNextSystemId(stuRes.nextSystemId || '');
      const combinedYears = Array.from(
        new Set(['2026', '2025', academicYear, ...(stuRes.years || [])])
      ).sort((a, b) => b.localeCompare(a));
      setAvailableYears(combinedYears);

      if (ov.teachers.length) setAssignTeacherId((prev) => prev || String(ov.teachers[0].id));
      if (ov.subjects.length) setAssignSubjectId((prev) => prev || String(ov.subjects[0].id));
      if (ov.grades.length) setAssignGrade((prev) => prev || ov.grades[0].gradeName);
      if (ov.classes.length) setAssignClass((prev) => prev || ov.classes[0].className);
      if (ov.grades.length) setNextGrade((prev) => prev || ov.grades[0].gradeName);
      if (ov.classes.length) setNextClass((prev) => prev || ov.classes[0].className);
      if (ov.grades.length) setSGrade((prev) => prev || ov.grades[0].gradeName);
      if (ov.classes.length) setSClass((prev) => prev || ov.classes[0].className);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load school operations.');
    } finally {
      setLoading(false);
    }
  }, [idToken, academicYear, term, sYear]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Filter allowed grade levels by selected teacher's section (Primary vs Secondary)
  const selectedAssignTeacher = useMemo(
    () => data?.teachers.find((t) => String(t.id) === assignTeacherId) ?? null,
    [data?.teachers, assignTeacherId]
  );

  const allowedAssignGrades = useMemo(() => {
    if (!data?.grades) return [];
    const tLevel = (selectedAssignTeacher?.level ?? '').trim().toLowerCase();
    if (tLevel !== 'primary' && tLevel !== 'secondary') return data.grades;
    return data.grades.filter((g) => getSectionForGrade(g.gradeName) === tLevel);
  }, [data?.grades, selectedAssignTeacher]);

  useEffect(() => {
    if (
      allowedAssignGrades.length > 0 &&
      !allowedAssignGrades.some((g) => g.gradeName === assignGrade)
    ) {
      setAssignGrade(allowedAssignGrades[0].gradeName);
    }
  }, [allowedAssignGrades, assignGrade]);

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>('/api/headteacher/operations/students', {
        method: 'POST',
        token: idToken,
        body: {
          fullName: sName,
          gender: sGender,
          dob: sDob || null,
          gradeLevel: sGrade,
          className: sClass,
          academicYear: sYear,
        },
      });
      setMsg(res.message);
      setSName('');
      setSDob('');
      await loadOverview();
      await onRefreshDashboard();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to enroll student.');
    }
  };

  const handleOpenStudentDetail = async (studentId: number) => {
    if (!idToken) return;
    setLoadingStudentDetail(true);
    setSelectedStudentDetail(null);
    setErr('');
    try {
      const res = await apiRequest<StudentDetailResponse>(
        `/api/headteacher/operations/students/${studentId}`,
        { token: idToken }
      );
      setSelectedStudentDetail(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load student details.');
    } finally {
      setLoadingStudentDetail(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>('/api/headteacher/operations/teachers', {
        method: 'POST',
        token: idToken,
        body: { fullName: tName, email: tEmail, phoneNumber: tPhone, gender: tGender, level: tLevel },
      });
      setMsg(res.message);
      setTName('');
      setTEmail('');
      setTPhone('');
      await loadOverview();
      await onRefreshDashboard();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to register teacher.');
    }
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiRequest('/api/headteacher/operations/assignments', {
        method: 'POST',
        token: idToken,
        body: {
          teacherId: Number(assignTeacherId),
          subjectId: Number(assignSubjectId),
          gradeLevel: assignGrade,
          className: assignClass,
        },
      });
      setMsg('Subject allocation saved.');
      await loadOverview();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Allocation failed.');
    }
  };

  const handleDeleteAssignment = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/headteacher/operations/assignments/${id}`, {
        method: 'DELETE',
        token: idToken,
      });
      setConfirmDeleteAssignmentId(null);
      setMsg('Allocation removed.');
      await loadOverview();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to remove allocation.');
    }
  };

  const handleAddSchoolIt = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>('/api/headteacher/operations/school-it', {
        method: 'POST',
        token: idToken,
        body: {
          fullName: itName,
          phoneNumber: itPhone,
          email: itEmail,
          gender: itGender,
          roleType: itRoleType,
          password: itPassword,
        },
      });
      setMsg(res.message);
      setItName('');
      setItPhone('');
      setItEmail('');
      setItPassword('');
      await loadOverview();
      await onRefreshDashboard();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to register School IT Officer.');
    }
  };

  const handleToggleSchoolItStatus = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/headteacher/operations/school-it/${id}/status`,
        { method: 'PATCH', token: idToken }
      );
      setMsg(res.message);
      await loadOverview();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to update School IT status.');
    }
  };

  const handleResetPassword = async (role: 'teacher' | 'school_it', id: number) => {
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/headteacher/operations/users/${role}/${id}/reset-password`,
        { method: 'POST', token: idToken }
      );
      setMsg(res.message);
      await loadOverview();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Password reset failed.');
    }
  };

  const handleBulkPromote = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(
        '/api/headteacher/operations/students/promote',
        {
          method: 'POST',
          token: idToken,
          body: {
            studentIds: selectedStudentIds,
            nextYear,
            nextGrade,
            nextClass,
            status: promoStatus,
          },
        }
      );
      setMsg(res.message);
      setSelectedStudentIds([]);
      await loadOverview();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Promotion update failed.');
    }
  };

  const handleRespondDebs = async (followupId: number) => {
    const responseText = (replyDrafts[followupId] || '').trim();
    if (!responseText) return;
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/headteacher/operations/debs-followups/${followupId}/respond`, {
        method: 'POST',
        token: idToken,
        body: { schoolResponse: responseText },
      });
      setMsg('Response dispatched to District Education Board (DEBS).');
      setReplyDrafts((prev) => ({ ...prev, [followupId]: '' }));
      await loadOverview();
      await onRefreshDashboard();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to submit response.');
    }
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentGradeFilter && s.gradeLevel !== studentGradeFilter) return false;
      if (studentClassFilter && s.className !== studentClassFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentIdNumber.toLowerCase().includes(q) ||
        `${s.gradeLevel} ${s.className}`.toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, studentGradeFilter, studentClassFilter]);

  const filteredTeachers = useMemo(() => {
    if (!data?.teachers) return [];
    const q = teacherSearch.trim().toLowerCase();
    return data.teachers.filter((t) => {
      if (teacherLevelFilter !== 'all' && t.level.toLowerCase() !== teacherLevelFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.fullName.toLowerCase().includes(q) ||
        t.phoneNumber.toLowerCase().includes(q) ||
        (t.email || '').toLowerCase().includes(q)
      );
    });
  }, [data?.teachers, teacherSearch, teacherLevelFilter]);

  const filteredPromoStudents = promoGradeFilter
    ? students.filter((s) => s.gradeLevel === promoGradeFilter)
    : students;

  const activeTeacherDetail = selectedTeacher
    ? data?.teachers.find((t) => t.id === selectedTeacher.id) ?? selectedTeacher
    : null;

  const teacherAuditRows = activeTeacherDetail
    ? (data?.submissionAudit || []).filter((r) => r.teacherId === activeTeacherDetail.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Students, Teachers &amp; School IT
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Add students, inspect student and teacher details, manage School IT officers, verify
            mark submissions, approve promotions, and reply to DEBS follow-ups.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Academic year"
            value={academicYear}
            onChange={(e) => {
              setAcademicYear(e.target.value);
              setSelectedStudentIds([]);
            }}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold tabular-nums"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <select
            aria-label="Academic term"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-semibold"
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1 w-fit">
        {[
          {
            id: 'students',
            label: `Students (${students.length})`,
            icon: <GraduationCap className="w-3.5 h-3.5" />,
          },
          {
            id: 'staff',
            label: `Teachers (${data?.teachers.length ?? 0})`,
            icon: <Users className="w-3.5 h-3.5" />,
          },
          {
            id: 'school_it',
            label: `School IT (${data?.schoolItOfficers.length ?? 0})`,
            icon: <ShieldCheck className="w-3.5 h-3.5" />,
          },
          {
            id: 'audit',
            label: 'Mark Submission Check',
            icon: <ClipboardCheck className="w-3.5 h-3.5" />,
          },
          {
            id: 'promotions',
            label: 'Promotions',
            icon: <GraduationCap className="w-3.5 h-3.5" />,
          },
          {
            id: 'debs',
            label: `DEBS Follow-Ups (${data?.debsFollowups.length ?? 0})`,
            icon: <MessageSquareWarning className="w-3.5 h-3.5" />,
          },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as OpsSubTab)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === t.id ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{err}</span>
          <button
            type="button"
            onClick={loadOverview}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {msg}
        </div>
      )}

      {loading && !data ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-xs text-slate-500">
          Loading school operations...
        </div>
      ) : null}

      {/* SUBTAB 1: STUDENTS ENROLLMENT & DETAILS */}
      {subTab === 'students' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Enroll Single Student + Excel Import */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <UserPlus className="w-4 h-4 text-[#1e3a8a]" />
                <span>Add / Enroll Student</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowImportModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-[#1e3a8a] text-xs font-semibold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Import Excel</span>
              </button>
            </div>

            {(data.grades.length === 0 || data.classes.length === 0) && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Grade Levels and Class Streams must be configured by School IT before enrolling
                students.
              </div>
            )}

            <form onSubmit={handleEnrollStudent} className="space-y-2.5 text-xs">
              <div>
                <label htmlFor="ht-stu-name" className="block font-semibold text-slate-700 mb-1">
                  Full Name (Surname First)
                </label>
                <input
                  id="ht-stu-name"
                  type="text"
                  required
                  placeholder="e.g. PHIRI CHIPO"
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="ht-stu-gender" className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    id="ht-stu-gender"
                    value={sGender}
                    onChange={(e) => setSGender(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ht-stu-year" className="block font-semibold text-slate-700 mb-1">Academic Year</label>
                  <input
                    id="ht-stu-year"
                    type="text"
                    required
                    value={sYear}
                    onChange={(e) => setSYear(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="ht-stu-grade" className="block font-semibold text-slate-700 mb-1">Grade Level</label>
                  <select
                    id="ht-stu-grade"
                    required
                    value={sGrade}
                    onChange={(e) => setSGrade(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {data.grades.map((g) => (
                      <option key={g.id} value={g.gradeName}>
                        {g.gradeName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ht-stu-class" className="block font-semibold text-slate-700 mb-1">Class Stream</label>
                  <select
                    id="ht-stu-class"
                    required
                    value={sClass}
                    onChange={(e) => setSClass(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {data.classes.map((c) => (
                      <option key={c.id} value={c.className}>
                        {c.className}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="ht-stu-dob" className="block font-semibold text-slate-700 mb-1">
                    Date of Birth (optional)
                  </label>
                  <input
                    id="ht-stu-dob"
                    type="date"
                    value={sDob}
                    onChange={(e) => setSDob(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <span className="block font-semibold text-slate-700 mb-1">
                    System ID (Autogenerated)
                  </span>
                  <div className="w-full px-3 py-2 border border-blue-200 bg-blue-50/70 rounded-lg text-xs flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#1e3a8a] tabular-nums">
                      {nextSystemId || 'Autogenerated'}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">
                      Auto-assigned
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={data.grades.length === 0 || data.classes.length === 0}
                className="w-full min-h-[40px] py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                Enroll Student
              </button>
            </form>
          </div>

          {/* Student Roster & View Details */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
            <div className="px-4 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
              <div className="font-bold text-sm text-slate-900">
                Enrolled Students ({filteredStudents.length} of {students.length} in {academicYear})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    aria-label="Search students by name or ID"
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search name or ID..."
                    className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-44"
                  />
                </div>
                <select
                  aria-label="Filter students by grade"
                  value={studentGradeFilter}
                  onChange={(e) => setStudentGradeFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="">All Grades</option>
                  {data.grades.map((g) => (
                    <option key={g.id} value={g.gradeName}>
                      {g.gradeName}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter students by class"
                  value={studentClassFilter}
                  onChange={(e) => setStudentClassFilter(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="">All Classes</option>
                  {data.classes.map((c) => (
                    <option key={c.id} value={c.className}>
                      {c.className}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[480px] overflow-y-auto">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase sticky top-0">
                    <th className="text-left px-3.5 py-2.5">Student ID</th>
                    <th className="text-left px-3 py-2.5">Full Name</th>
                    <th className="text-left px-3 py-2.5">Gender</th>
                    <th className="text-left px-3 py-2.5">Grade &amp; Class</th>
                    <th className="text-left px-3 py-2.5">Parents</th>
                    <th className="text-right px-3.5 py-2.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-3.5 py-2.5 font-mono text-slate-600">
                        {s.studentIdNumber}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-slate-900 uppercase">{s.fullName}</td>
                      <td className="px-3 py-2.5 text-slate-600">{s.gender}</td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">
                        {s.gradeLevel} {s.className}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {(s.linkedParents?.length ?? 0) > 0
                          ? `${s.linkedParents!.length} linked`
                          : 'None'}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenStudentDetail(s.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#1e3a8a]" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        No students match your selected filters for {academicYear}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: TEACHERS, ALLOCATIONS, SUBJECTS & DETAILS */}
      {subTab === 'staff' && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Register Teacher */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <UserPlus className="w-4 h-4 text-[#1e3a8a]" />
                <span>Add Teacher</span>
              </h2>
              <form onSubmit={handleAddTeacher} className="space-y-2.5 text-xs">
                <div>
                  <label htmlFor="ht-t-name" className="block font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="ht-t-name"
                    type="text"
                    required
                    placeholder="e.g. BANDA GRACE"
                    value={tName}
                    onChange={(e) => setTName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs uppercase"
                  />
                </div>
                <div>
                  <label htmlFor="ht-t-phone" className="block font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    id="ht-t-phone"
                    type="text"
                    required
                    placeholder="097..."
                    value={tPhone}
                    onChange={(e) => setTPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="ht-t-email" className="block font-semibold text-slate-700 mb-1">
                    Email (optional)
                  </label>
                  <input
                    id="ht-t-email"
                    type="email"
                    placeholder="teacher@school.zm"
                    value={tEmail}
                    onChange={(e) => setTEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="ht-t-gender" className="block font-semibold text-slate-700 mb-1">
                      Gender
                    </label>
                    <select
                      id="ht-t-gender"
                      value={tGender}
                      onChange={(e) => setTGender(e.target.value)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ht-t-level" className="block font-semibold text-slate-700 mb-1">
                      Section
                    </label>
                    <select
                      id="ht-t-level"
                      value={tLevel}
                      onChange={(e) => setTLevel(e.target.value)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      <option value="secondary">Secondary</option>
                      <option value="primary">Primary</option>
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full min-h-[40px] py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                >
                  Register Teacher (Default Password: 123456)
                </button>
              </form>
            </div>

            {/* Allocate Teacher to Class & Subject */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <h2 className="font-bold text-slate-900 text-sm">Assign Teacher Allocation</h2>
              <form onSubmit={handleAddAssignment} className="space-y-2.5 text-xs">
                <div>
                  <label htmlFor="ht-assign-teacher" className="block font-semibold text-slate-700 mb-1">
                    Teacher
                  </label>
                  <select
                    id="ht-assign-teacher"
                    required
                    value={assignTeacherId}
                    onChange={(e) => setAssignTeacherId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    {data.teachers.length === 0 ? (
                      <option value="">No teachers registered</option>
                    ) : (
                      data.teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.fullName.toUpperCase()} ({t.level})
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor="ht-assign-subject" className="block font-semibold text-slate-700 mb-1">
                    Subject
                  </label>
                  <select
                    id="ht-assign-subject"
                    required
                    value={assignSubjectId}
                    onChange={(e) => setAssignSubjectId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    {data.subjects.length === 0 ? (
                      <option value="">No subjects configured</option>
                    ) : (
                      data.subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.subjectName}
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="ht-assign-grade" className="block font-semibold text-slate-700 mb-1">
                      Grade
                    </label>
                    <select
                      id="ht-assign-grade"
                      required
                      value={assignGrade}
                      onChange={(e) => setAssignGrade(e.target.value)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      {allowedAssignGrades.length === 0 ? (
                        <option value="">No matching grades</option>
                      ) : (
                        allowedAssignGrades.map((g) => (
                          <option key={g.id} value={g.gradeName}>
                            {g.gradeName}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ht-assign-class" className="block font-semibold text-slate-700 mb-1">
                      Class Stream
                    </label>
                    <select
                      id="ht-assign-class"
                      required
                      value={assignClass}
                      onChange={(e) => setAssignClass(e.target.value)}
                      className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                    >
                      {data.classes.length === 0 ? (
                        <option value="">No classes configured</option>
                      ) : (
                        data.classes.map((c) => (
                          <option key={c.id} value={c.className}>
                            {c.className}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={
                    allowedAssignGrades.length === 0 ||
                    data.teachers.length === 0 ||
                    data.subjects.length === 0 ||
                    data.classes.length === 0
                  }
                  className="w-full min-h-[40px] py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  Save Subject Allocation
                </button>
              </form>
            </div>

            {/* Active Curriculum Reference (Managed by Senior School IT) */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <ShieldCheck className="w-4 h-4 text-[#1e3a8a]" />
                <span>Curriculum Subjects Overview</span>
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Grades, class streams, and academic subjects are configured centrally by{' '}
                <strong className="text-slate-900">Senior School IT</strong> in the IT Portal to
                keep one authoritative curriculum catalog across the school.
              </p>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-700">
                <div className="font-semibold text-slate-900 mb-1">
                  Active Subjects ({data.subjects.length})
                </div>
                <div className="text-[11px] text-slate-600 leading-relaxed">
                  {data.subjects.length > 0
                    ? data.subjects.map((s) => s.shortName || s.subjectName).join(', ')
                    : 'No subjects configured yet by Senior School IT.'}
                </div>
              </div>
            </div>
          </div>

          {/* Teaching Staff & Active Allocations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-slate-900">
                  Teaching Staff ({filteredTeachers.length})
                </span>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      aria-label="Search teachers"
                      type="text"
                      value={teacherSearch}
                      onChange={(e) => setTeacherSearch(e.target.value)}
                      placeholder="Search teacher..."
                      className="pl-8 pr-2.5 py-1 border border-slate-300 rounded-lg text-xs w-36"
                    />
                  </div>
                  <select
                    aria-label="Filter teachers by section"
                    value={teacherLevelFilter}
                    onChange={(e) => setTeacherLevelFilter(e.target.value)}
                    className="px-2 py-1 border border-slate-300 rounded-lg text-xs bg-white"
                  >
                    <option value="all">All Sections</option>
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                  </select>
                </div>
              </div>
              <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                {filteredTeachers.map((t) => (
                  <div
                    key={t.id}
                    className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 uppercase">{t.fullName}</div>
                      <div className="text-slate-500 tabular-nums">
                        <span className="capitalize">{t.level}</span>
                        {' \u00b7 '}
                        {t.phoneNumber}
                        {t.email ? ` \u00b7 ${t.email}` : ''}
                        {' \u00b7 '}
                        {t.assignmentCount} allocation{t.assignmentCount === 1 ? '' : 's'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setSelectedTeacher(t)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3 text-[#1e3a8a]" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResetPassword('teacher', t.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Reset PW</span>
                      </button>
                    </div>
                  </div>
                ))}
                {filteredTeachers.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No teachers match your search filter.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 font-bold text-sm text-slate-900">
                Active Subject Allocations ({data.assignments.length})
              </div>
              <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
                {data.assignments.map((a) => (
                  <div
                    key={a.id}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 uppercase">{a.teacherName}</span>
                      <span className="text-slate-500">
                        {' '}
                        &rarr; {a.subjectName} ({a.gradeLevel} {a.className})
                      </span>
                    </div>
                    {confirmDeleteAssignmentId === a.id ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleDeleteAssignment(a.id)}
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 cursor-pointer"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAssignmentId(null)}
                          className="px-2 py-0.5 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAssignmentId(a.id)}
                        className="text-red-600 hover:text-red-800 p-1 cursor-pointer shrink-0"
                        title="Remove Allocation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                {data.assignments.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No subject allocations configured yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: SCHOOL IT OFFICERS (SENIOR & ASSISTANT) */}
      {subTab === 'school_it' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
                <ShieldCheck className="w-4 h-4 text-[#1e3a8a]" />
                <span>Add School IT Officer</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Register a Senior School IT or Assistant IT Officer for your school.
              </p>
            </div>

            <form onSubmit={handleAddSchoolIt} className="space-y-3 text-xs">
              <div>
                <label htmlFor="ht-it-name" className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  id="ht-it-name"
                  type="text"
                  required
                  placeholder="e.g. Kelvin Mwansa"
                  value={itName}
                  onChange={(e) => setItName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="ht-it-phone" className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  id="ht-it-phone"
                  type="text"
                  required
                  placeholder="097..."
                  value={itPhone}
                  onChange={(e) => setItPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ht-it-email" className="block font-semibold text-slate-700 mb-1">Email (optional)</label>
                <input
                  id="ht-it-email"
                  type="email"
                  placeholder="it@school.zm"
                  value={itEmail}
                  onChange={(e) => setItEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="ht-it-role" className="block font-semibold text-slate-700 mb-1">Role Type</label>
                  <select
                    id="ht-it-role"
                    value={itRoleType}
                    onChange={(e) =>
                      setItRoleType(e.target.value === 'assistant' ? 'assistant' : 'primary')
                    }
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="primary">Senior School IT</option>
                    <option value="assistant">Assistant IT</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ht-it-gender" className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    id="ht-it-gender"
                    value={itGender}
                    onChange={(e) => setItGender(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="ht-it-password" className="block font-semibold text-slate-700 mb-1">
                  Initial Password (optional)
                </label>
                <PasswordInput
                  id="ht-it-password"
                  placeholder="Default: 123456"
                  value={itPassword}
                  onChange={(e) => setItPassword(e.target.value)}
                />
                <PasswordStrengthMeter password={itPassword} />
              </div>
              <button
                type="submit"
                className="w-full min-h-[40px] py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                Register School IT Officer
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <h2 className="font-bold text-sm text-slate-900">
                School IT Officers ({data.schoolItOfficers.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {data.schoolItOfficers.map((o) => {
                const isAssistant = o.roleType === 'assistant';
                const isActive = o.isActive !== 0;
                return (
                  <div
                    key={o.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-sm text-slate-900 uppercase">{o.fullName}</div>
                      <div className="text-slate-500 mt-0.5 tabular-nums">
                        {isAssistant ? 'Assistant IT' : 'Senior School IT'}
                        {' \u00b7 '}
                        {o.phoneNumber}
                        {o.email ? ` \u00b7 ${o.email}` : ''}
                        {' \u00b7 '}
                        {o.gender}
                        {' \u00b7 '}
                        <span
                          className={
                            isActive ? 'text-emerald-700 font-semibold' : 'text-red-600 font-semibold'
                          }
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                        {o.requiresReset === 1 ? ' \u00b7 Password reset pending' : ''}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleResetPassword('school_it', o.id)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Reset PW</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSchoolItStatus(o.id)}
                        className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
              {data.schoolItOfficers.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500">
                  No School IT Officers registered for your school yet. Use the form on the left to
                  add one.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: MARK SUBMISSION AUDIT */}
      {subTab === 'audit' && data && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-slate-900 text-sm">
                Teacher Mark Submission Completeness ({term} {academicYear})
              </h2>
              <p className="text-xs text-slate-500">
                Verify which allocated classes have submitted Test 1, Test 2, and End of Term marks
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <th className="text-left px-4 py-2.5">Teacher</th>
                  <th className="text-left px-3 py-2.5">Grade / Class</th>
                  <th className="text-left px-3 py-2.5">Subject</th>
                  <th className="text-right px-3 py-2.5">Expected</th>
                  <th className="text-right px-3 py-2.5">Test 1</th>
                  <th className="text-right px-3 py-2.5">Test 2</th>
                  <th className="text-right px-3 py-2.5">End of Term</th>
                  <th className="text-left px-4 py-2.5">Audit Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.submissionAudit.map((row) => {
                  const full =
                    row.expectedStudents > 0 &&
                    row.test1Count >= row.expectedStudents &&
                    row.test2Count >= row.expectedStudents &&
                    row.endOfTermCount >= row.expectedStudents;
                  const hasAnyMarks = row.test1Count + row.test2Count + row.endOfTermCount > 0;
                  return (
                    <tr key={row.assignmentId} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-bold text-slate-900 uppercase">{row.teacherName}</td>
                      <td className="px-3 py-2.5">
                        {row.gradeLevel} {row.className}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">{row.subjectName}</td>
                      <td className="px-3 py-2.5 text-right">{row.expectedStudents}</td>
                      <td className="px-3 py-2.5 text-right">{row.test1Count}</td>
                      <td className="px-3 py-2.5 text-right">{row.test2Count}</td>
                      <td className="px-3 py-2.5 text-right">{row.endOfTermCount}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`font-semibold ${
                            full
                              ? 'text-emerald-700'
                              : hasAnyMarks
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {full ? 'Complete' : hasAnyMarks ? 'Partial' : 'Not Submitted'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {data.submissionAudit.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                      No teacher allocations configured yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 5: BULK STUDENT PROMOTIONS */}
      {subTab === 'promotions' && data && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <form
            onSubmit={handleBulkPromote}
            className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 items-end bg-slate-50 p-3.5 rounded-lg border border-slate-200"
          >
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Filter Grade
              </label>
              <select
                value={promoGradeFilter}
                onChange={(e) => {
                  setPromoGradeFilter(e.target.value);
                  setSelectedStudentIds([]);
                }}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="">All Grades</option>
                {data.grades.map((g) => (
                  <option key={g.id} value={g.gradeName}>
                    {g.gradeName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Decision
              </label>
              <select
                value={promoStatus}
                onChange={(e) => setPromoStatus(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option value="Promoted">Promoted</option>
                <option value="Repeated">Repeated</option>
                <option value="Graduated">Graduated</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Target Year
              </label>
              <input
                type="text"
                required={promoStatus !== 'Graduated'}
                disabled={promoStatus === 'Graduated'}
                value={nextYear}
                onChange={(e) => setNextYear(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
                Next Grade / Class
              </label>
              <div className="flex gap-1.5">
                <select
                  aria-label="Next grade level"
                  value={nextGrade}
                  onChange={(e) => setNextGrade(e.target.value)}
                  disabled={promoStatus === 'Graduated'}
                  className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400"
                >
                  {data.grades.map((g) => (
                    <option key={g.id} value={g.gradeName}>
                      {g.gradeName}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Next class stream"
                  value={nextClass}
                  onChange={(e) => setNextClass(e.target.value)}
                  disabled={promoStatus === 'Graduated'}
                  className="w-1/2 px-2 py-1.5 border border-slate-300 rounded-lg text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400"
                >
                  {data.classes.map((c) => (
                    <option key={c.id} value={c.className}>
                      {c.className}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={selectedStudentIds.length === 0}
              className="px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white text-xs font-bold hover:bg-blue-950 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              Apply to Selected ({selectedStudentIds.length})
            </button>
          </form>

          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <th className="px-3 py-2 text-left w-8">
                    <input
                      aria-label="Select all students for promotion"
                      type="checkbox"
                      checked={
                        filteredPromoStudents.length > 0 &&
                        selectedStudentIds.length === filteredPromoStudents.length
                      }
                      onChange={(e) =>
                        setSelectedStudentIds(
                          e.target.checked ? filteredPromoStudents.map((s) => s.id) : []
                        )
                      }
                    />
                  </th>
                  <th className="px-3 py-2 text-left">Student ID</th>
                  <th className="px-3 py-2 text-left">Learner Name</th>
                  <th className="px-3 py-2 text-left">Gender</th>
                  <th className="px-3 py-2 text-left">Current Grade &amp; Class</th>
                  <th className="px-3 py-2 text-left">Promotion Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPromoStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2">
                      <input
                        aria-label={`Select ${s.fullName}`}
                        type="checkbox"
                        checked={selectedStudentIds.includes(s.id)}
                        onChange={(e) =>
                          setSelectedStudentIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                          )
                        }
                      />
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-600">{s.studentIdNumber}</td>
                    <td className="px-3 py-2 font-bold text-slate-900 uppercase">{s.fullName}</td>
                    <td className="px-3 py-2">{s.gender}</td>
                    <td className="px-3 py-2">
                      {s.gradeLevel} {s.className} ({s.academicYear})
                    </td>
                    <td className="px-3 py-2 font-semibold">{s.promotionStatus}</td>
                  </tr>
                ))}
                {filteredPromoStudents.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No learners enrolled for {academicYear}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 6: DEBS DIRECTIVES & SCHOOL RESPONSES */}
      {subTab === 'debs' && data && (
        <div className="space-y-3">
          {data.debsFollowups.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
              No District Education Board (DEBS) follow-up notices have been issued for your school.
            </div>
          ) : (
            data.debsFollowups.map((f) => (
              <div
                key={f.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-600">
                    <span
                      className={`font-bold uppercase ${
                        f.priority === 'critical' ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      {f.priority}
                    </span>
                    {' \u00b7 '}
                    <span className="font-bold text-[#1e3a8a]">
                      {f.subjectOrGrade || f.category}
                    </span>
                    {' \u00b7 '}
                    <span>
                      {f.term} {f.academicYear}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-semibold capitalize ${
                      f.status === 'resolved'
                        ? 'text-emerald-700'
                        : f.status === 'acknowledged'
                        ? 'text-blue-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {f.status}
                  </span>
                </div>

                <p className="text-sm text-slate-800">{f.notes}</p>

                {f.schoolResponse && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    <span className="font-bold text-slate-900">Your Previous Response: </span>
                    {f.schoolResponse}
                  </div>
                )}

                {f.status !== 'resolved' && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDrafts[f.id] ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [f.id]: e.target.value }))
                      }
                      placeholder="Enter corrective action plan or response to DEBS..."
                      className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleRespondDebs(f.id)}
                      className="px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                    >
                      Send Response
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* STUDENT DETAILS MODAL */}
      {(loadingStudentDetail || selectedStudentDetail) && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Student Details"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div>
                <h2 className="font-extrabold text-slate-900 text-base uppercase">
                  {selectedStudentDetail?.student.fullName || 'Loading Student Details...'}
                </h2>
                {selectedStudentDetail && (
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    ID: {selectedStudentDetail.student.studentIdNumber}
                    {' \u00b7 '}
                    {selectedStudentDetail.student.gender}
                    {' \u00b7 '}
                    DOB: {selectedStudentDetail.student.dob || 'Not recorded'}
                    {' \u00b7 '}
                    Status: {selectedStudentDetail.student.status}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedStudentDetail(null);
                  setLoadingStudentDetail(false);
                }}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                aria-label="Close student details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {loadingStudentDetail ? (
                <div className="py-10 text-center text-slate-500">
                  Loading enrollment, parent links, and recent marks...
                </div>
              ) : (
                selectedStudentDetail && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                        <div className="font-bold text-slate-900 text-sm">Enrollment History</div>
                        {selectedStudentDetail.enrollments.length === 0 ? (
                          <div className="text-slate-500">No enrollments recorded.</div>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {selectedStudentDetail.enrollments.map((enr) => (
                              <div key={enr.id} className="py-2 flex items-center justify-between">
                                <span className="font-semibold text-slate-800">
                                  {enr.academicYear} &middot; {enr.gradeLevel} {enr.className}
                                </span>
                                <span className="text-slate-500">{enr.promotionStatus}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                        <div className="font-bold text-slate-900 text-sm">
                          Linked Parents / Guardians ({selectedStudentDetail.linkedParents.length})
                        </div>
                        {selectedStudentDetail.linkedParents.length === 0 ? (
                          <div className="text-slate-500">
                            No parent or guardian linked to this student yet.
                          </div>
                        ) : (
                          <div className="divide-y divide-slate-100">
                            {selectedStudentDetail.linkedParents.map((p) => (
                              <div key={p.id} className="py-2">
                                <div className="font-semibold text-slate-900">
                                  {p.fullName} ({p.relationship})
                                </div>
                                <div className="text-slate-500 tabular-nums">
                                  {p.phoneNumber}
                                  {p.email ? ` \u00b7 ${p.email}` : ''}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-slate-900 text-sm">
                        Recent Assessment Marks ({selectedStudentDetail.recentMarks.length})
                      </div>
                      <div className="overflow-x-auto max-h-60">
                        <table className="w-full text-xs border-collapse tabular-nums">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                              <th className="text-left px-3 py-2">Period</th>
                              <th className="text-left px-3 py-2">Subject</th>
                              <th className="text-left px-3 py-2">Assessment</th>
                              <th className="text-right px-3 py-2">Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {selectedStudentDetail.recentMarks.map((m) => (
                              <tr key={m.id}>
                                <td className="px-3 py-2 text-slate-600">
                                  {m.term} {m.academicYear}
                                </td>
                                <td className="px-3 py-2 font-semibold text-slate-900">
                                  {m.subjectName}
                                </td>
                                <td className="px-3 py-2 text-slate-600">{m.assessmentType}</td>
                                <td className="px-3 py-2 text-right font-bold">
                                  {m.absent || m.score === null ? (
                                    <span className="text-rose-700">Absent (X)</span>
                                  ) : (
                                    <span>{m.score}%</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                            {selectedStudentDetail.recentMarks.length === 0 && (
                              <tr>
                                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                                  No assessment marks recorded for this student yet.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* TEACHER DETAILS MODAL */}
      {activeTeacherDetail && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Teacher Details"
        >
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <div>
                <h2 className="font-extrabold text-slate-900 text-base uppercase">
                  {activeTeacherDetail.fullName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  <span className="capitalize">{activeTeacherDetail.level} Section</span>
                  {' \u00b7 '}
                  {activeTeacherDetail.gender}
                  {' \u00b7 '}
                  {activeTeacherDetail.phoneNumber}
                  {activeTeacherDetail.email ? ` \u00b7 ${activeTeacherDetail.email}` : ''}
                  {' \u00b7 '}
                  {activeTeacherDetail.requiresReset === 1
                    ? 'Default password change pending'
                    : 'Password set'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                aria-label="Close teacher details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">
                    Assigned Subjects &amp; Classes ({activeTeacherDetail.assignments?.length ?? 0})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleResetPassword('teacher', activeTeacherDetail.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Reset PW to 123456</span>
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {(activeTeacherDetail.assignments || []).map((a) => (
                    <div key={a.id} className="px-4 py-2.5 flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {a.subjectName} &middot; {a.gradeLevel} {a.className}
                      </span>
                      {confirmDeleteAssignmentId === a.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteAssignment(a.id)}
                            className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAssignmentId(null)}
                            className="px-2 py-0.5 rounded border border-slate-300 text-slate-600 text-[11px] font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAssignmentId(a.id)}
                          className="text-red-600 hover:text-red-800 text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                  {(activeTeacherDetail.assignments?.length ?? 0) === 0 && (
                    <div className="p-5 text-center text-slate-500">
                      No subject allocations assigned to this teacher yet.
                    </div>
                  )}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-slate-900 text-sm">
                  Mark Submission Progress ({term} {academicYear})
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse tabular-nums">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                        <th className="text-left px-3 py-2">Grade / Class</th>
                        <th className="text-left px-3 py-2">Subject</th>
                        <th className="text-right px-3 py-2">Expected</th>
                        <th className="text-right px-3 py-2">Test 1</th>
                        <th className="text-right px-3 py-2">Test 2</th>
                        <th className="text-right px-3 py-2">End of Term</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teacherAuditRows.map((row) => (
                        <tr key={row.assignmentId}>
                          <td className="px-3 py-2 font-semibold">
                            {row.gradeLevel} {row.className}
                          </td>
                          <td className="px-3 py-2">{row.subjectName}</td>
                          <td className="px-3 py-2 text-right">{row.expectedStudents}</td>
                          <td className="px-3 py-2 text-right">{row.test1Count}</td>
                          <td className="px-3 py-2 text-right">{row.test2Count}</td>
                          <td className="px-3 py-2 text-right">{row.endOfTermCount}</td>
                        </tr>
                      ))}
                      {teacherAuditRows.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-5 text-center text-slate-500">
                            No mark submission records for {term} {academicYear}.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GUIDED EXCEL STUDENT IMPORT MODAL FOR HEADTEACHER */}
      {showImportModal && data && (
        <ItStudentImportModal
          grades={data.grades}
          classes={data.classes}
          importEndpoint="/api/headteacher/operations/students/import"
          onImported={async (count) => {
            setShowImportModal(false);
            setMsg(`Successfully imported ${count} student(s) from Excel.`);
            await loadOverview();
            await onRefreshDashboard();
          }}
          onClose={() => setShowImportModal(false)}
        />
      )}
    </div>
  );
}
