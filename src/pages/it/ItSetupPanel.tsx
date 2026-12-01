import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface ItSetupPanelProps {
  onChanged: () => void;
}

export function ItSetupPanel({ onChanged }: ItSetupPanelProps) {
  const { idToken } = useAuth();
  const [grades, setGrades] = useState<Array<{ id: number; gradeName: string }>>([]);
  const [classes, setClasses] = useState<Array<{ id: number; className: string }>>([]);
  const [subjects, setSubjects] = useState<Array<{ id: number; subjectName: string; shortName: string }>>([]);

  const [newGrade, setNewGrade] = useState('');
  const [newClass, setNewClass] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [newShort, setNewShort] = useState('');
  const [loading, setLoading] = useState(true);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    try {
      const [g, c, s] = await Promise.all([
        apiRequest<{ grades: Array<{ id: number; gradeName: string }> }>('/api/it/setup/grades', { token: idToken }),
        apiRequest<{ classes: Array<{ id: number; className: string }> }>('/api/it/setup/classes', { token: idToken }),
        apiRequest<{ subjects: Array<{ id: number; subjectName: string; shortName: string }> }>('/api/it/setup/subjects', { token: idToken }),
      ]);
      setGrades(g.grades || []);
      setClasses(c.classes || []);
      setSubjects(s.subjects || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load setup lists.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const addGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/it/setup/grades', {
        method: 'POST',
        token: idToken,
        body: { gradeName: newGrade },
      });
      setNewGrade('');
      setMsg('Grade level added.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to add grade.');
    }
  };

  const addClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/it/setup/classes', {
        method: 'POST',
        token: idToken,
        body: { className: newClass },
      });
      setNewClass('');
      setMsg('Class stream added.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to add class.');
    }
  };

  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiRequest('/api/it/setup/subjects', {
        method: 'POST',
        token: idToken,
        body: { subjectName: newSubject, shortName: newShort },
      });
      setNewSubject('');
      setNewShort('');
      setMsg('Subject added.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to add subject.');
    }
  };

  const removeItem = async (key: string, path: string, label: string) => {
    setErr('');
    setMsg('');
    setDeletingKey(key);
    try {
      await apiRequest(path, { method: 'DELETE', token: idToken });
      setConfirmDeleteKey(null);
      setMsg(`${label} deleted.`);
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed.');
    } finally {
      setDeletingKey(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#1e3a8a]">School Academic Setup</h1>
        <p className="text-xs text-slate-500">
          Configure Grade Levels (e.g. ECE, Grade 1–7, Form 1–5), Class Streams (A, B, C), and Subjects.
        </p>
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{err}</span>
          <button
            type="button"
            onClick={load}
            className="px-2.5 py-1 rounded bg-white border border-red-300 text-red-700 font-semibold hover:bg-red-100 cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}
      {msg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Grade Levels */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900">Grade Levels ({grades.length})</h2>
          <form onSubmit={addGrade} className="flex gap-2">
            <input
              type="text"
              required
              value={newGrade}
              onChange={(e) => setNewGrade(e.target.value)}
              placeholder="e.g. Form 1 or Grade 7"
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
            >
              Add
            </button>
          </form>
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {loading && grades.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading grade levels...</div>
            ) : grades.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No grade levels added yet.</div>
            ) : (
              grades.map((g) => {
                const key = `grade-${g.id}`;
                return (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <span className="font-semibold">{g.gradeName}</span>
                    {confirmDeleteKey === key ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => removeItem(key, `/api/it/setup/grades/${g.id}`, `Grade level "${g.gradeName}"`)}
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingKey === key ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-slate-600 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(key)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        aria-label={`Delete grade ${g.gradeName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Classes */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900">Class Streams ({classes.length})</h2>
          <form onSubmit={addClass} className="flex gap-2">
            <input
              type="text"
              required
              value={newClass}
              onChange={(e) => setNewClass(e.target.value)}
              placeholder="e.g. A, B, East"
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
            >
              Add
            </button>
          </form>
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {loading && classes.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading class streams...</div>
            ) : classes.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No class streams added yet.</div>
            ) : (
              classes.map((c) => {
                const key = `class-${c.id}`;
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <span className="font-semibold">{c.className}</span>
                    {confirmDeleteKey === key ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => removeItem(key, `/api/it/setup/classes/${c.id}`, `Class stream "${c.className}"`)}
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingKey === key ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-slate-600 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(key)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        aria-label={`Delete class ${c.className}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Subjects */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-900">Subjects ({subjects.length})</h2>
          <form onSubmit={addSubject} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="Subject Name"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="text"
                value={newShort}
                onChange={(e) => setNewShort(e.target.value)}
                placeholder="Code"
                className="w-20 px-2.5 py-2 border border-slate-300 rounded-lg text-sm uppercase"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
            >
              Add Subject
            </button>
          </form>
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {loading && subjects.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">Loading subjects...</div>
            ) : subjects.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">No subjects added yet.</div>
            ) : (
              subjects.map((s) => {
                const key = `subject-${s.id}`;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm"
                  >
                    <div>
                      <span className="font-semibold">{s.subjectName}</span>
                      <span className="ml-2 text-xs font-mono text-slate-500">({s.shortName})</span>
                    </div>
                    {confirmDeleteKey === key ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => removeItem(key, `/api/it/setup/subjects/${s.id}`, `Subject "${s.subjectName}"`)}
                          className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingKey === key ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingKey === key}
                          onClick={() => setConfirmDeleteKey(null)}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-slate-600 text-[11px] font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(key)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        aria-label={`Delete subject ${s.subjectName}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
