import React, { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { TERMS } from '../../lib/grading.ts';

interface DebsFollowupsProps {
  onUpdated: () => void;
}

interface FollowupsResponse {
  effectiveDistrict: string;
  schools: Array<{ id: number; schoolName: string; district: string | null }>;
  followups: Array<{
    id: number;
    schoolId: number;
    schoolName: string;
    schoolCode: string | null;
    district: string;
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

export function DebsFollowupsPage({ onUpdated }: DebsFollowupsProps) {
  const { idToken } = useAuth();
  const [data, setData] = useState<FollowupsResponse | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Form
  const [schoolId, setSchoolId] = useState('');
  const [academicYear, setAcademicYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [category, setCategory] = useState('assessment_missing');
  const [subjectOrGrade, setSubjectOrGrade] = useState('');
  const [priority, setPriority] = useState('high');
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const res = await apiRequest<FollowupsResponse>('/api/debs/followups', {
        token: idToken,
      });
      setData(res);
      if (res.schools.length) {
        setSchoolId((prev) => prev || String(res.schools[0].id));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load follow-up directives.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiRequest('/api/debs/followups', {
        method: 'POST',
        token: idToken,
        body: {
          schoolId: Number(schoolId),
          academicYear,
          term,
          category,
          subjectOrGrade,
          priority,
          notes,
        },
      });
      setMsg('Follow-up directive issued to school Headteacher.');
      setSubjectOrGrade('');
      setNotes('');
      await load();
      onUpdated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to create directive.');
    }
  };

  const updateStatus = async (id: number, status: 'open' | 'acknowledged' | 'resolved') => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/debs/followups/${id}`, {
        method: 'PATCH',
        token: idToken,
        body: { status },
      });
      setMsg(`Directive marked as ${status}.`);
      await load();
      onUpdated();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Status update failed.');
    }
  };

  const list = (data?.followups || []).filter(
    (f) => statusFilter === 'all' || f.status === statusFilter
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1e3a8a]">DEBS School Follow-Ups</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Send follow-up notes to schools about missing tests, high absenteeism, or weak subjects,
          and review Headteacher replies.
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
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm mb-3">
            <Send className="w-4 h-4 text-[#1e3a8a]" />
            <span>Send New Follow-Up</span>
          </h2>
          <form onSubmit={handleCreate} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target School</label>
              <select
                required
                value={schoolId}
                onChange={(e) => setSchoolId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                {(data?.schools || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.schoolName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Year</label>
                <input
                  type="text"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Term</label>
                <select
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  {TERMS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="assessment_missing">Missing Assessment</option>
                  <option value="poor_subject_performance">Weak Subject</option>
                  <option value="high_absenteeism">High Absenteeism</option>
                  <option value="general_inspection">General Inspection</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                  <option value="normal">Normal</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subject or Grade Focus
              </label>
              <input
                type="text"
                value={subjectOrGrade}
                onChange={(e) => setSubjectOrGrade(e.target.value)}
                placeholder="e.g. Mathematics (Form 1) or End of Term Test"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Directive Notes
              </label>
              <textarea
                rows={3}
                required
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="State required corrective action and inspection timeline..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
            >
              Send Follow-Up
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#1e3a8a]" />
              <span>Sent Follow-Ups ({list.length})</span>
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open</option>
              <option value="acknowledged">Acknowledged by School</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          {loading && !data ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading directives...</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {list.map((f) => (
                <div key={f.id} className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                          f.priority === 'critical'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {f.priority}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">{f.schoolName}</span>
                      {f.subjectOrGrade && (
                        <span className="text-xs font-semibold text-[#1e3a8a]">
                          &middot; {f.subjectOrGrade}
                        </span>
                      )}
                      <span className="text-xs text-slate-500">
                        ({f.term} {f.academicYear})
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-semibold capitalize px-2 py-0.5 rounded border ${
                        f.status === 'resolved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : f.status === 'acknowledged'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{f.notes}</p>

                  {f.schoolResponse && (
                    <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-200 text-xs text-slate-800">
                      <span className="font-bold text-[#1e3a8a]">Headteacher Response: </span>
                      {f.schoolResponse}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {f.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(f.id, 'resolved')}
                        className="px-2.5 py-1 rounded bg-emerald-700 text-white text-[11px] font-semibold hover:bg-emerald-800 cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    )}
                    {f.status === 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updateStatus(f.id, 'open')}
                        className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 text-[11px] font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {list.length === 0 && (
                <div className="p-8 text-center text-xs text-slate-500">
                  No follow-up directives match this filter.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
