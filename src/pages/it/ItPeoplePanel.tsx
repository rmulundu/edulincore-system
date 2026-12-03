import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check, Copy, FileSpreadsheet, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { getSectionForGrade, isCombinedSchoolLevel } from '../../lib/grading.ts';
import { ItStudentImportModal } from './ItStudentImportModal.tsx';

interface ItPeoplePanelProps {
  section: 'students' | 'teachers' | 'parents';
  onChanged: () => void;
}

function rankZambianGrade(name: string): number {
  const value = name.trim();
  if (/^ece$/i.test(value) || /^nursery/i.test(value)) return 0;
  const gradeMatch = value.match(/^(?:Grade|G)\s*(\d+)$/i);
  if (gradeMatch) return parseInt(gradeMatch[1], 10);
  const formMatch = value.match(/^Form\s*(\d+)$/i);
  if (formMatch) return 7 + parseInt(formMatch[1], 10);
  if (/^\d+$/.test(value)) return parseInt(value, 10);
  return 999;
}

export function ItPeoplePanel({ section, onChanged }: ItPeoplePanelProps) {
  const { idToken } = useAuth();
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [confirmDeleteStudentId, setConfirmDeleteStudentId] = useState<number | null>(null);
  const [confirmDeleteAssignmentId, setConfirmDeleteAssignmentId] = useState<number | null>(null);
  const [lastEnrolled, setLastEnrolled] = useState<{
    fullName: string;
    studentIdNumber: string;
    classLabel: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Students state
  const [studentsList, setStudentsList] = useState<Array<{
    id: number;
    studentIdNumber: string;
    fullName: string;
    gender: string;
    gradeLevel: string;
    className: string;
    academicYear: string;
    promotionStatus: string;
  }>>([]);
  const [grades, setGrades] = useState<Array<{ id: number; gradeName: string }>>([]);
  const [classes, setClasses] = useState<Array<{ id: number; className: string }>>([]);
  const [search, setSearch] = useState('');
  const [stuName, setStuName] = useState('');
  const [stuGender, setStuGender] = useState('Male');
  const [stuGrade, setStuGrade] = useState('');
  const [stuClass, setStuClass] = useState('');
  const [stuYear, setStuYear] = useState('2026');
  const [nextSystemId, setNextSystemId] = useState('');
  const [importModalOpen, setImportModalOpen] = useState(false);

  // Teachers & Assignments state
  const [schoolLevel, setSchoolLevel] = useState('secondary');
  const [teacherSectionTab, setTeacherSectionTab] = useState<'all' | 'primary' | 'secondary'>('all');
  const [teachersList, setTeachersList] = useState<Array<{
    id: number;
    fullName: string;
    phoneNumber: string;
    email: string | null;
    gender: string;
    level: string;
    assignmentCount: number;
  }>>([]);
  const [subjects, setSubjects] = useState<Array<{ id: number; subjectName: string }>>([]);
  const [assignments, setAssignments] = useState<Array<{
    id: number;
    teacherId?: number;
    teacherName: string;
    teacherLevel?: string;
    subjectName: string;
    gradeLevel: string;
    className: string;
  }>>([]);
  const [tSurname, setTSurname] = useState('');
  const [tOther, setTOther] = useState('');
  const [tPhone, setTPhone] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tGender, setTGender] = useState('Male');
  const [tLevel, setTLevel] = useState('secondary');
  const [asnTeacherId, setAsnTeacherId] = useState('');
  const [asnSubjectId, setAsnSubjectId] = useState('');
  const [asnGrade, setAsnGrade] = useState('');
  const [asnClass, setAsnClass] = useState('');

  // Parents state
  const [parentsList, setParentsList] = useState<Array<{
    id: number;
    fullName: string;
    phoneNumber: string;
    email: string | null;
    relationship: string;
    children: Array<{ id: number; fullName: string; studentIdNumber: string }>;
  }>>([]);
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pRel, setPRel] = useState('Mother');
  const [pStudentId, setPStudentId] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    try {
      if (section === 'students') {
        const yrParam = /^\d{4}$/.test(stuYear.trim()) ? `?academicYear=${encodeURIComponent(stuYear.trim())}` : '';
        const res = await apiRequest<{
          students: typeof studentsList;
          grades: typeof grades;
          classes: typeof classes;
          nextSystemId?: string;
        }>(`/api/it/students${yrParam}`, { token: idToken });
        setStudentsList(res.students || []);
        setGrades(res.grades || []);
        setClasses(res.classes || []);
        setNextSystemId(res.nextSystemId || '');
        if (res.grades?.length) {
          setStuGrade((prev) => prev || res.grades[0].gradeName);
        }
        if (res.classes?.length) {
          setStuClass((prev) => prev || res.classes[0].className);
        }
      } else if (section === 'teachers') {
        const [tRes, aRes] = await Promise.all([
          apiRequest<{ teachers: typeof teachersList }>('/api/it/teachers', { token: idToken }),
          apiRequest<{
            schoolLevel?: string;
            grades: typeof grades;
            classes: typeof classes;
            subjects: typeof subjects;
            assignments: typeof assignments;
          }>('/api/it/assignments', { token: idToken }),
        ]);
        const lvl = (aRes.schoolLevel || 'secondary').toLowerCase();
        setSchoolLevel(lvl);
        if (lvl === 'primary') setTLevel('primary');
        else if (lvl === 'secondary') setTLevel('secondary');
        setTeachersList(tRes.teachers || []);
        setGrades(aRes.grades || []);
        setClasses(aRes.classes || []);
        setSubjects(aRes.subjects || []);
        setAssignments(aRes.assignments || []);
      } else if (section === 'parents') {
        const res = await apiRequest<{
          parents: typeof parentsList;
          students: Array<{ id: number; fullName: string; studentIdNumber: string }>;
        }>('/api/it/parents', { token: idToken });
        setParentsList(res.parents || []);
        setStudentsList(
          (res.students || []).map((s) => ({
            ...s,
            gender: '',
            gradeLevel: '',
            className: '',
            academicYear: '',
            promotionStatus: '',
          }))
        );
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load records.');
    }
  }, [idToken, section, stuYear]);

  useEffect(() => {
    setMsg('');
    setErr('');
    setConfirmDeleteStudentId(null);
    setConfirmDeleteAssignmentId(null);
    load();
  }, [load]);

  const selectedAssignTeacher = useMemo(
    () => teachersList.find((t) => String(t.id) === asnTeacherId) || null,
    [teachersList, asnTeacherId]
  );

  const allowedGradesForTeacher = useMemo(() => {
    if (!selectedAssignTeacher) return grades;
    const lvl = (selectedAssignTeacher.level || '').trim().toLowerCase();
    if (lvl !== 'primary' && lvl !== 'secondary') return grades;
    return grades.filter((g) => getSectionForGrade(g.gradeName) === lvl);
  }, [grades, selectedAssignTeacher]);

  const filteredTeachersList = useMemo(() => {
    if (teacherSectionTab === 'all') return teachersList;
    return teachersList.filter(
      (t) => (t.level || '').trim().toLowerCase() === teacherSectionTab
    );
  }, [teachersList, teacherSectionTab]);

  const filteredAssignments = useMemo(() => {
    if (teacherSectionTab === 'all') return assignments;
    return assignments.filter(
      (a) => getSectionForGrade(a.gradeLevel) === teacherSectionTab
    );
  }, [assignments, teacherSectionTab]);

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    setCopiedId(false);
    try {
      const res = await apiRequest<{
        student: { fullName: string; studentIdNumber: string };
        enrollment: { gradeLevel: string; className: string };
      }>('/api/it/students/enroll', {
        method: 'POST',
        token: idToken,
        body: {
          fullName: stuName,
          gender: stuGender,
          gradeLevel: stuGrade,
          className: stuClass,
          academicYear: stuYear,
        },
      });
      setStuName('');
      const classLabel = `${res.enrollment.gradeLevel} ${res.enrollment.className}`.trim();
      setLastEnrolled({
        fullName: res.student.fullName,
        studentIdNumber: res.student.studentIdNumber,
        classLabel,
      });
      setMsg(
        `Student enrolled in ${classLabel} · Assigned System ID: ${res.student.studentIdNumber}`
      );
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Enrollment failed.');
    }
  };

  const handlePromoteStudent = async (
    studentId: number,
    currentGrade: string,
    currentClass: string,
    currentYear: string
  ) => {
    const sortedGrades = [...grades].sort(
      (a, b) => rankZambianGrade(a.gradeName) - rankZambianGrade(b.gradeName)
    );
    const currentRank = rankZambianGrade(currentGrade);
    const nextGradeObj = sortedGrades.find((g) => rankZambianGrade(g.gradeName) > currentRank);
    const isTerminal = !nextGradeObj;
    const nextYear = String(Number(currentYear || stuYear || 2026) + 1);
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/api/it/students/${studentId}/promote`, {
        method: 'POST',
        token: idToken,
        body: isTerminal
          ? { status: 'Graduated' }
          : {
              nextGrade: nextGradeObj.gradeName,
              nextClass: currentClass || classes[0]?.className || 'A',
              nextYear,
              status: 'Promoted',
            },
      });
      setMsg(
        isTerminal
          ? 'Student marked as Graduated (terminal grade completed).'
          : `Student promoted to ${nextGradeObj.gradeName} (${nextYear}).`
      );
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Promotion failed.');
    }
  };

  const handleDeleteStudent = async (studentId: number) => {
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/api/it/students/${studentId}`, {
        method: 'DELETE',
        token: idToken,
      });
      setConfirmDeleteStudentId(null);
      setMsg('Student record removed.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to delete student.');
    }
  };

  const handleDeleteAssignment = async (assignmentId: number) => {
    setErr('');
    setMsg('');
    try {
      await apiRequest(`/api/it/assignments/${assignmentId}`, {
        method: 'DELETE',
        token: idToken,
      });
      setConfirmDeleteAssignmentId(null);
      setMsg('Teacher assignment removed.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to remove assignment.');
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiRequest<{ message: string }>('/api/it/teachers', {
        method: 'POST',
        token: idToken,
        body: {
          surname: tSurname,
          otherNames: tOther,
          phoneNumber: tPhone,
          email: tEmail,
          gender: tGender,
          level: tLevel,
        },
      });
      setTSurname('');
      setTOther('');
      setTPhone('');
      setTEmail('');
      setMsg(res.message);
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to register teacher.');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/it/assignments', {
        method: 'POST',
        token: idToken,
        body: {
          teacherId: Number(asnTeacherId),
          subjectId: Number(asnSubjectId),
          gradeLevel: asnGrade,
          className: asnClass,
        },
      });
      setMsg('Teacher assignment created.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Assignment failed.');
    }
  };

  const handleAddParent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await apiRequest<{ message: string }>('/api/it/parents', {
        method: 'POST',
        token: idToken,
        body: {
          fullName: pName,
          phoneNumber: pPhone,
          email: pEmail,
          relationship: pRel,
          studentId: pStudentId ? Number(pStudentId) : 0,
        },
      });
      setPName('');
      setPPhone('');
      setPEmail('');
      setPStudentId('');
      setMsg(res.message);
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to register parent.');
    }
  };

  return (
    <div className="space-y-5">
      {err && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{err}</span>
          <button
            type="button"
            onClick={load}
            className="px-3 py-1 rounded-md border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold">{msg}</span>
          {section === 'students' && lastEnrolled && (
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(lastEnrolled.studentIdNumber);
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 2000);
                } catch {
                  // Ignore clipboard restrictions
                }
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-emerald-300 text-emerald-900 font-mono font-bold hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
            >
              {copiedId ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedId ? 'Copied' : `Copy ID: ${lastEnrolled.studentIdNumber}`}</span>
            </button>
          )}
        </div>
      )}

      {section === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
            <h2 className="text-base font-extrabold text-[#1e3a8a] mb-3 flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>Enroll New Student</span>
            </h2>
            <form onSubmit={handleEnrollStudent} className="space-y-3">
              <div>
                <label htmlFor="it-stu-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  id="it-stu-name"
                  type="text"
                  required
                  value={stuName}
                  onChange={(e) => setStuName(e.target.value)}
                  placeholder="SURNAME Firstname"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="it-stu-gender" className="block text-xs font-semibold text-slate-700 mb-1">
                    Gender
                  </label>
                  <select
                    id="it-stu-gender"
                    value={stuGender}
                    onChange={(e) => setStuGender(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="it-stu-year" className="block text-xs font-semibold text-slate-700 mb-1">
                    Academic Year
                  </label>
                  <input
                    id="it-stu-year"
                    type="text"
                    required
                    value={stuYear}
                    onChange={(e) => setStuYear(e.target.value)}
                    placeholder="Year"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="it-stu-grade" className="block text-xs font-semibold text-slate-700 mb-1">
                    Grade Level
                  </label>
                  <select
                    id="it-stu-grade"
                    required
                    value={stuGrade}
                    onChange={(e) => setStuGrade(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Grade Level</option>
                    {grades.map((g) => (
                      <option key={g.id} value={g.gradeName}>
                        {g.gradeName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="it-stu-class" className="block text-xs font-semibold text-slate-700 mb-1">
                    Class Stream
                  </label>
                  <select
                    id="it-stu-class"
                    required
                    value={stuClass}
                    onChange={(e) => setStuClass(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">Class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.className}>
                        {c.className}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1">
                  System ID (Autogenerated)
                </span>
                <div className="w-full px-3 py-2 border border-blue-200 bg-blue-50/70 rounded-lg text-xs flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[#1e3a8a] tabular-nums">
                    {nextSystemId || 'Autogenerated on save'}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600">
                    Assigned automatically
                  </span>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                Enroll Student
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-[#1e3a8a]">
                Enrolled Students ({studentsList.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Import Students (Excel)</span>
                </button>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name or ID..."
                    className="pl-9 pr-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2">System ID</th>
                    <th className="text-left px-3 py-2">Name</th>
                    <th className="text-left px-3 py-2">Class</th>
                    <th className="text-left px-3 py-2">Year</th>
                    <th className="text-right px-3 py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const filtered = studentsList.filter(
                      (s) =>
                        s.fullName.toLowerCase().includes(search.toLowerCase()) ||
                        s.studentIdNumber.toLowerCase().includes(search.toLowerCase())
                    );
                    if (filtered.length === 0) {
                      return (
                        <tr>
                          <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                            {search.trim()
                              ? 'No students match your search.'
                              : 'No enrolled students yet. Use the form or Excel import to add students.'}
                          </td>
                        </tr>
                      );
                    }
                    return filtered.map((s) => (
                      <tr key={s.id} className="border-b border-slate-100">
                        <td className="px-3 py-2.5 font-mono font-bold text-[#1e3a8a] tabular-nums">
                          {s.studentIdNumber}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-slate-900 uppercase">
                          {s.fullName}
                        </td>
                        <td className="px-3 py-2.5">
                          {s.gradeLevel} {s.className}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums">{s.academicYear}</td>
                        <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                          {s.promotionStatus === 'Graduated' ? (
                            <span className="text-emerald-700 font-semibold">
                              Graduated
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handlePromoteStudent(
                                  s.id,
                                  s.gradeLevel,
                                  s.className,
                                  s.academicYear
                                )
                              }
                              title="Promote to next grade & academic year"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold cursor-pointer"
                            >
                              <ArrowUpRight className="w-3 h-3" />
                              <span>Promote</span>
                            </button>
                          )}
                          {confirmDeleteStudentId === s.id ? (
                            <span className="inline-flex items-center gap-1 align-middle">
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(s.id)}
                                className="px-2 py-0.5 rounded bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteStudentId(null)}
                                className="px-2 py-0.5 rounded border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStudentId(s.id)}
                              className="text-red-500 hover:text-red-700 cursor-pointer align-middle"
                              aria-label="Delete student"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {section === 'teachers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h2 className="text-base font-extrabold text-[#1e3a8a] mb-3">
                Register Teaching Staff
              </h2>
              <form onSubmit={handleAddTeacher} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="it-t-surname" className="block text-xs font-semibold text-slate-700 mb-1">
                      Surname
                    </label>
                    <input
                      id="it-t-surname"
                      type="text"
                      required
                      value={tSurname}
                      onChange={(e) => setTSurname(e.target.value)}
                      placeholder="Surname"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
                    />
                  </div>
                  <div>
                    <label htmlFor="it-t-other" className="block text-xs font-semibold text-slate-700 mb-1">
                      Other Names
                    </label>
                    <input
                      id="it-t-other"
                      type="text"
                      required
                      value={tOther}
                      onChange={(e) => setTOther(e.target.value)}
                      placeholder="Other Names"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="it-t-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      id="it-t-phone"
                      type="text"
                      required
                      value={tPhone}
                      onChange={(e) => setTPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="it-t-email" className="block text-xs font-semibold text-slate-700 mb-1">
                      Email (optional)
                    </label>
                    <input
                      id="it-t-email"
                      type="email"
                      value={tEmail}
                      onChange={(e) => setTEmail(e.target.value)}
                      placeholder="Email (optional)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="it-t-gender" className="block text-xs font-semibold text-slate-700 mb-1">
                      Gender
                    </label>
                    <select
                      id="it-t-gender"
                      value={tGender}
                      onChange={(e) => setTGender(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="it-t-level" className="block text-xs font-semibold text-slate-700 mb-1">
                      Teaching Section
                    </label>
                    <select
                      id="it-t-level"
                      value={tLevel}
                      onChange={(e) => setTLevel(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {(isCombinedSchoolLevel(schoolLevel) || schoolLevel === 'secondary') && (
                        <option value="secondary">Secondary Section</option>
                      )}
                      {(isCombinedSchoolLevel(schoolLevel) || schoolLevel === 'primary') && (
                        <option value="primary">Primary Section</option>
                      )}
                    </select>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                >
                  Add Teacher (Default PW: 123456)
                </button>
              </form>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <h2 className="text-base font-extrabold text-[#1e3a8a] mb-3">
                Assign Subject &amp; Class
              </h2>
              <form onSubmit={handleCreateAssignment} className="space-y-3">
                <select
                  required
                  value={asnTeacherId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setAsnTeacherId(nextId);
                    const t = teachersList.find((item) => String(item.id) === nextId);
                    if (t && asnGrade && getSectionForGrade(asnGrade) !== t.level.toLowerCase()) {
                      setAsnGrade('');
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Select Teacher</option>
                  {teachersList.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullName.toUpperCase()} ({t.level === 'primary' ? 'Primary' : 'Secondary'})
                    </option>
                  ))}
                </select>
                {selectedAssignTeacher && (
                  <div className="px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-[11px] font-semibold text-[#1e3a8a]">
                    Section Rule:{' '}
                    <strong className="uppercase">{selectedAssignTeacher.fullName}</strong> is
                    registered under{' '}
                    <span className="uppercase">{selectedAssignTeacher.level}</span> and can only be
                    assigned {selectedAssignTeacher.level === 'primary' ? 'ECE – Grade 7' : 'Form 1–5 / Grade 8–12'} classes.
                  </div>
                )}
                <select
                  required
                  value={asnSubjectId}
                  onChange={(e) => setAsnSubjectId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  <option value="">Select Subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.subjectName}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    required
                    value={asnGrade}
                    onChange={(e) => setAsnGrade(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="">Grade</option>
                    {allowedGradesForTeacher.map((g) => (
                      <option key={g.id} value={g.gradeName}>
                        {g.gradeName}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={asnClass}
                    onChange={(e) => setAsnClass(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  >
                    <option value="">Class</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.className}>
                        {c.className}
                      </option>
                    ))}
                  </select>
                </div>
                {selectedAssignTeacher && allowedGradesForTeacher.length === 0 && (
                  <p className="text-xs font-semibold text-amber-800">
                    No {selectedAssignTeacher.level} grades are configured yet. Add them in Grade Levels first.
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer"
                >
                  Assign Workload
                </button>
              </form>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-slate-900">
                Teaching Staff ({filteredTeachersList.length}) &amp; Assignments ({filteredAssignments.length})
              </h3>
              <div className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-0.5 text-xs">
                {(
                  [
                    { id: 'all', label: 'All Sections' },
                    { id: 'primary', label: 'Primary Section' },
                    { id: 'secondary', label: 'Secondary Section' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTeacherSectionTab(tab.id)}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      teacherSectionTab === tab.id ? 'bg-[#1e3a8a] text-white' : 'text-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {filteredTeachersList.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No teachers registered in this section yet.
                </p>
              ) : (
                filteredTeachersList.map((t) => (
                  <div
                    key={t.id}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs flex items-center gap-2 tabular-nums"
                  >
                    <span className="font-bold text-slate-900 uppercase">{t.fullName}</span>
                    <span className="text-slate-400" aria-hidden="true">&middot;</span>
                    <span
                      className={`text-[11px] font-bold uppercase ${
                        t.level === 'primary' ? 'text-emerald-700' : 'text-[#1e3a8a]'
                      }`}
                    >
                      {t.level}
                    </span>
                    <span className="text-slate-400" aria-hidden="true">&middot;</span>
                    <span className="text-slate-500">{t.assignmentCount} classes</span>
                  </div>
                ))
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2">Teacher</th>
                    <th className="text-left px-3 py-2">Section</th>
                    <th className="text-left px-3 py-2">Subject</th>
                    <th className="text-left px-3 py-2">Grade &amp; Class</th>
                    <th className="text-right px-3 py-2">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssignments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                        No teacher subject assignments found for this filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAssignments.map((a) => {
                      const sec = getSectionForGrade(a.gradeLevel);
                      return (
                        <tr key={a.id} className="border-b border-slate-100">
                          <td className="px-3 py-2.5 font-semibold uppercase">{a.teacherName}</td>
                          <td className="px-3 py-2.5">
                            <span
                              className={`text-[11px] font-bold uppercase ${
                                sec === 'primary' ? 'text-emerald-700' : 'text-[#1e3a8a]'
                              }`}
                            >
                              {sec}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">{a.subjectName}</td>
                          <td className="px-3 py-2.5">
                            {a.gradeLevel} {a.className}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            {confirmDeleteAssignmentId === a.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAssignment(a.id)}
                                  className="px-2 py-0.5 rounded bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer"
                                >
                                  Remove
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteAssignmentId(null)}
                                  className="px-2 py-0.5 rounded border border-slate-300 text-slate-600 font-semibold cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAssignmentId(a.id)}
                                className="text-red-500 hover:text-red-700 cursor-pointer"
                                aria-label="Remove assignment"
                              >
                                <Trash2 className="w-3.5 h-3.5 inline" />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {section === 'parents' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
            <h2 className="text-base font-extrabold text-[#1e3a8a] mb-3">
              Register Parent / Guardian
            </h2>
            <form onSubmit={handleAddParent} className="space-y-3">
              <div>
                <label htmlFor="it-p-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Parent Full Name
                </label>
                <input
                  id="it-p-name"
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Parent Full Name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="it-p-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  id="it-p-phone"
                  type="text"
                  required
                  value={pPhone}
                  onChange={(e) => setPPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="it-p-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email (optional)
                </label>
                <input
                  id="it-p-email"
                  type="email"
                  value={pEmail}
                  onChange={(e) => setPEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="it-p-rel" className="block text-xs font-semibold text-slate-700 mb-1">
                  Relationship
                </label>
                <select
                  id="it-p-rel"
                  value={pRel}
                  onChange={(e) => setPRel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Guardian">Guardian</option>
                </select>
              </div>
              <div>
                <label htmlFor="it-p-stu" className="block text-xs font-semibold text-slate-700 mb-1">
                  Link Student (optional)
                </label>
                <select
                  id="it-p-stu"
                  value={pStudentId}
                  onChange={(e) => setPStudentId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">Link Student (Optional)</option>
                  {studentsList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName.toUpperCase()} ({s.studentIdNumber})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                Register Parent (Default PW: 123456)
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <h2 className="text-base font-extrabold text-[#1e3a8a] mb-3">
              Registered Parents &amp; Guardians ({parentsList.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                    <th className="text-left px-3 py-2">Parent Name</th>
                    <th className="text-left px-3 py-2">Phone / Email</th>
                    <th className="text-left px-3 py-2">Relationship</th>
                    <th className="text-left px-3 py-2">Linked Students</th>
                  </tr>
                </thead>
                <tbody>
                  {parentsList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                        No parents or guardians registered yet.
                      </td>
                    </tr>
                  ) : (
                    parentsList.map((p) => (
                      <tr key={p.id} className="border-b border-slate-100">
                        <td className="px-3 py-2.5 font-semibold text-slate-900">{p.fullName}</td>
                        <td className="px-3 py-2.5">
                          <div className="tabular-nums">{p.phoneNumber}</div>
                          <div className="text-slate-500">{p.email || ''}</div>
                        </td>
                        <td className="px-3 py-2.5">{p.relationship}</td>
                        <td className="px-3 py-2.5">
                          {p.children.length === 0 ? (
                            <span className="text-slate-400">None linked</span>
                          ) : (
                            p.children
                              .map((c) => `${c.fullName.toUpperCase()} (${c.studentIdNumber})`)
                              .join(', ')
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {importModalOpen && (
        <ItStudentImportModal
          grades={grades}
          classes={classes}
          onClose={() => setImportModalOpen(false)}
          onImported={async (importedCount) => {
            setImportModalOpen(false);
            setMsg(`Successfully imported ${importedCount} students from Excel.`);
            await load();
            onChanged();
          }}
        />
      )}
    </div>
  );
}
