import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardList, MessageSquareWarning, RefreshCw, Send } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { TERMS } from '../../lib/grading.ts';
import { PeoDirectiveItem } from '../../types/edulincore.ts';

export interface DirectivePrefill {
  district?: string;
  schoolId?: number;
  title?: string;
  category?: string;
  directiveText?: string;
}

interface PeoDirectivesResponse {
  effectiveProvince: string;
  districts: string[];
  schools: Array<{ id: number; schoolName: string; district: string | null }>;
  directives: PeoDirectiveItem[];
  districtFollowups: Array<{
    id: number;
    schoolId: number;
    schoolName: string;
    academicYear: string;
    term: string;
    category: string;
    priority: string;
    status: string;
    note: string;
    createdAt: string | null;
  }>;
}

interface PeoDirectivesPageProps {
  prefill?: DirectivePrefill | null;
  onUpdated?: () => void;
}

export function PeoDirectivesPage({ prefill, onUpdated }: PeoDirectivesPageProps) {
  const { idToken } = useAuth();
  const [data, setData] = useState<PeoDirectivesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');

  // Form state
  const [targetDistrict, setTargetDistrict] = useState(prefill?.district || '');
  const [targetSchoolId, setTargetSchoolId] = useState(prefill?.schoolId ? String(prefill.schoolId) : '');
  const [category, setCategory] = useState(prefill?.category || 'policy_implementation');
  const [priority, setPriority] = useState('high');
  const [academicYear, setAcademicYear] = useState('2026');
  const [term, setTerm] = useState('Term 1');
  const [dueDate, setDueDate] = useState('');
  const [title, setTitle] = useState(prefill?.title || '');
  const [directiveText, setDirectiveText] = useState(prefill?.directiveText || '');
  const [submitting, setSubmitting] = useState(false);

  // Resolution state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [responseDraft, setResponseDraft] = useState('');

  useEffect(() => {
    if (!prefill) return;
    if (prefill.district !== undefined) setTargetDistrict(prefill.district);
    if (prefill.schoolId !== undefined) setTargetSchoolId(String(prefill.schoolId));
    if (prefill.category) setCategory(prefill.category);
    if (prefill.title) setTitle(prefill.title);
    if (prefill.directiveText) setDirectiveText(prefill.directiveText);
  }, [prefill]);

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<PeoDirectivesResponse>('/api/peo/directives', {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load provincial directives.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setError('');
    setStatusNote('');
    setSubmitting(true);
    try {
      await apiRequest('/api/peo/directives', {
        method: 'POST',
        token: idToken,
        body: {
          targetDistrict: targetDistrict || null,
          targetSchoolId: targetSchoolId ? Number(targetSchoolId) : null,
          category,
          priority,
          academicYear,
          term,
          dueDate: dueDate || null,
          title,
          directiveText,
        },
      });
      setTitle('');
      setDirectiveText('');
      setDueDate('');
      setStatusNote('Provincial policy directive issued and logged.');
      await load();
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to issue directive.');
    } finally {
      setSubmitting(false);
    }
  };

  const updateDirectiveStatus = async (id: number, status: 'acknowledged' | 'resolved', responseText?: string) => {
    if (!idToken) return;
    setError('');
    try {
      await apiRequest(`/api/peo/directives/${id}`, {
        method: 'PATCH',
        token: idToken,
        body: {
          status,
          ...(responseText !== undefined ? { responseText } : {}),
        },
      });
      setEditingId(null);
      setResponseDraft('');
      await load();
      onUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update directive status.');
    }
  };

  const districtFilteredSchools = (data?.schools || []).filter((s) =>
    targetDistrict ? (s.district || '').toLowerCase() === targetDistrict.toLowerCase() : true
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#1e3a8a]">
            Provincial Policy Directives &amp; DEBS Oversight
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Issue actionable policy mandates to District Education Board Secretaries and schools across{' '}
            {data?.effectiveProvince || 'the province'}, and track DEBS district follow-ups.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-xs text-red-700">
          <span className="font-medium">{error}</span>
          <button
            type="button"
            onClick={load}
            className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {statusNote && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {statusNote}
        </div>
      )}

      {/* Issue Policy Directive Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
          <Send className="w-4 h-4 text-[#1e3a8a]" />
          <span>Issue Provincial Policy Directive</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="dir-dist" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Target District (Optional)
            </label>
            <select
              id="dir-dist"
              value={targetDistrict}
              onChange={(e) => {
                setTargetDistrict(e.target.value);
                setTargetSchoolId('');
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="">All Districts (Province-Wide)</option>
              {(data?.districts || []).map((d) => (
                <option key={d} value={d}>
                  {d} District
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dir-school" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Specific School (Optional)
            </label>
            <select
              id="dir-school"
              value={targetSchoolId}
              onChange={(e) => setTargetSchoolId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="">Entire District / Province</option>
              {districtFilteredSchools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.schoolName} ({s.district})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dir-cat" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Policy Category
            </label>
            <select
              id="dir-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="policy_implementation">Policy Implementation</option>
              <option value="curriculum_remediation">Curriculum Remediation</option>
              <option value="gender_equity">Gender Equity &amp; Retention</option>
              <option value="exam_compliance">Exam Compliance</option>
              <option value="absenteeism">Absenteeism Intervention</option>
            </select>
          </div>

          <div>
            <label htmlFor="dir-prio" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Priority Level
            </label>
            <select
              id="dir-prio"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="normal">Normal</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="dir-year" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Academic Year
            </label>
            <select
              id="dir-year"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option value="2026">2026</option>
              <option value="2025">2025</option>
            </select>
          </div>
          <div>
            <label htmlFor="dir-term" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Term
            </label>
            <select
              id="dir-term"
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
          <div>
            <label htmlFor="dir-due" className="block text-[11px] font-semibold text-slate-600 mb-1">
              Target Due Date (Optional)
            </label>
            <input
              id="dir-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="dir-title" className="block text-[11px] font-semibold text-slate-600 mb-1">
            Directive Title
          </label>
          <input
            id="dir-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Term 2 STEM Remediation & Attendance Verification"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
          />
        </div>

        <div>
          <label htmlFor="dir-body" className="block text-[11px] font-semibold text-slate-600 mb-1">
            Policy Instructions &amp; Measurable Targets
          </label>
          <textarea
            id="dir-body"
            rows={3}
            required
            value={directiveText}
            onChange={(e) => setDirectiveText(e.target.value)}
            placeholder="Describe required district actions, compliance timelines, and reporting metrics..."
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Issuing Directive...' : 'Issue Provincial Directive'}
        </button>
      </form>

      {/* Active Directives List */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-[#1e3a8a]" />
          <h2 className="font-bold text-slate-900 text-sm">
            Issued Provincial Directives ({data?.directives.length ?? 0})
          </h2>
        </div>

        <div className="divide-y divide-slate-100">
          {(data?.directives || []).map((d) => {
            const statusTone =
              d.status === 'resolved'
                ? 'text-emerald-700'
                : d.status === 'acknowledged'
                ? 'text-blue-700'
                : 'text-amber-700';

            return (
              <div key={d.id} className="p-5 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{d.title}</h3>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {d.targetDistrict ? `${d.targetDistrict} District` : 'Province-Wide'}
                      {d.schoolName ? ` · ${d.schoolName}` : ''} &middot; {d.term} {d.academicYear}{' '}
                      &middot; Priority: <span className="font-semibold capitalize">{d.priority}</span>
                      {d.dueDate ? ` · Due ${d.dueDate}` : ''}
                    </div>
                  </div>
                  <span className={`text-xs font-bold capitalize ${statusTone}`}>{d.status}</span>
                </div>

                <p className="text-xs text-slate-700 leading-relaxed">{d.directiveText}</p>

                {d.responseText && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    <span className="font-bold text-slate-900">Implementation Update: </span>
                    {d.responseText}
                  </div>
                )}

                {d.status !== 'resolved' && (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    {d.status === 'issued' && (
                      <button
                        type="button"
                        onClick={() => updateDirectiveStatus(d.id, 'acknowledged')}
                        className="px-3 py-1 rounded-lg border border-blue-600 text-blue-700 hover:bg-blue-50 text-xs font-semibold cursor-pointer"
                      >
                        Mark Acknowledged
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(editingId === d.id ? null : d.id);
                        setResponseDraft(d.responseText || '');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Resolve Directive</span>
                    </button>
                  </div>
                )}

                {editingId === d.id && (
                  <div className="pt-2 space-y-2">
                    <textarea
                      rows={2}
                      value={responseDraft}
                      onChange={(e) => setResponseDraft(e.target.value)}
                      placeholder="Optional compliance confirmation note..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateDirectiveStatus(d.id, 'resolved', responseDraft)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                      >
                        Confirm Resolution
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {(!data?.directives || data.directives.length === 0) && (
            <div className="p-8 text-center text-xs text-slate-500">
              No provincial directives logged yet. Use the form above to issue a directive.
            </div>
          )}
        </div>
      </div>

      {/* DEBS Follow-ups Rollup */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
          <MessageSquareWarning className="w-4 h-4 text-amber-600" />
          <h2 className="font-bold text-slate-900 text-sm">
            District DEBS Follow-Ups Rollup ({data?.districtFollowups.length ?? 0})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">School</th>
                <th className="px-3 py-2.5">Period</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Priority</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">DEBS Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(data?.districtFollowups || []).map((f) => (
                <tr key={f.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2.5 font-bold text-slate-900">{f.schoolName}</td>
                  <td className="px-3 py-2.5">
                    {f.term} {f.academicYear}
                  </td>
                  <td className="px-3 py-2.5 capitalize">{f.category.replace(/_/g, ' ')}</td>
                  <td className="px-3 py-2.5 capitalize font-semibold">{f.priority}</td>
                  <td
                    className={`px-3 py-2.5 capitalize font-bold ${
                      f.status === 'resolved' ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {f.status}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">{f.note}</td>
                </tr>
              ))}
              {(!data?.districtFollowups || data.districtFollowups.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No district DEBS follow-ups logged across the province.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
