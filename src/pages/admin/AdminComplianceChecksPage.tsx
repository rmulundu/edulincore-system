import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  PauseCircle,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface AdminComplianceChecksPageProps {
  onChanged: () => void;
}

interface ComplianceIssue {
  severity: 'critical' | 'warning';
  area: string;
  message: string;
}

interface ComplianceCheckRow {
  schoolId: number;
  schoolName: string;
  schoolCode: string | null;
  schoolLevel: string;
  district: string | null;
  isSuspended: number;
  suspensionReason: string | null;
  complianceStatus: string;
  complianceNotes: string | null;
  lastCheckedAt: string | null;
  recommendedStatus: 'compliant' | 'warning' | 'non_compliant';
  outstandingBalance: number;
  pendingSubmissions: number;
  headteachersCount: number;
  schoolItCount: number;
  teachersCount: number;
  studentsCount: number;
  subjectsCount: number;
  marksCount: number;
  pendingResetsCount: number;
  gradeSetupDone: boolean;
  issues: ComplianceIssue[];
}

export function AdminComplianceChecksPage({ onChanged }: AdminComplianceChecksPageProps) {
  const { idToken } = useAuth();
  const [checks, setChecks] = useState<ComplianceCheckRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'non_compliant' | 'warning' | 'compliant'>('all');
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [bulkReason, setBulkReason] = useState('Non-compliance with institutional requirements');
  const [pendingAction, setPendingAction] = useState<{
    command: 'suspend' | 'remove' | 'delete' | 'clear';
    schoolIds: number[];
    label: string;
  } | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const res = await apiRequest<{ checks: ComplianceCheckRow[] }>('/api/admin/compliance', {
        token: idToken,
      });
      setChecks(res.checks || []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load compliance checks.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const runCheck = async (autoSuspendNonCompliant: boolean, schoolId?: number) => {
    setRunning(true);
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ checks: ComplianceCheckRow[]; suspendedCount: number }>(
        '/api/admin/compliance/run',
        {
          method: 'POST',
          token: idToken,
          body: { schoolId, autoSuspendNonCompliant },
        }
      );
      setChecks(res.checks || []);
      setMsg(
        autoSuspendNonCompliant
          ? `Compliance check completed. ${res.suspendedCount} non-compliant institution(s) suspended.`
          : `Compliance check completed across ${res.checks?.length ?? 0} institution(s).`
      );
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Compliance check failed.');
    } finally {
      setRunning(false);
    }
  };

  const executeEnforcement = async (
    command: 'suspend' | 'remove' | 'delete' | 'clear',
    schoolIds: number[]
  ) => {
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ affected: number }>('/api/admin/compliance/enforce', {
        method: 'POST',
        token: idToken,
        body: { schoolIds, command, reason: bulkReason },
      });
      setPendingAction(null);
      setSelectedIds([]);
      setMsg(`Command "${command.toUpperCase()}" executed on ${res.affected} institution(s).`);
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Enforcement command failed.');
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filteredChecks = useMemo(() => {
    if (filterStatus === 'all') return checks;
    return checks.filter((c) => c.recommendedStatus === filterStatus);
  }, [checks, filterStatus]);

  const counts = useMemo(
    () => ({
      total: checks.length,
      nonCompliant: checks.filter((c) => c.recommendedStatus === 'non_compliant').length,
      warning: checks.filter((c) => c.recommendedStatus === 'warning').length,
      compliant: checks.filter((c) => c.recommendedStatus === 'compliant').length,
    }),
    [checks]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Compliance &amp; System Checks
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect billing balances, leadership provisioning, academic setup, and security posture;
            suspend, remove, or delete non-compliant schools.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={running}
            onClick={() => runCheck(false)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>Run All Checks</span>
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => runCheck(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Check &amp; Suspend Non-Compliant</span>
          </button>
        </div>
      </div>

      {err && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-2 text-xs text-red-700">
          <span>{err}</span>
          <button
            type="button"
            onClick={load}
            className="px-3 py-1 rounded bg-red-700 hover:bg-red-800 text-white font-semibold cursor-pointer"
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

      {/* Summary KPIs & Filter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { id: 'all' as const, label: 'All Audited', val: counts.total, tone: 'text-[#1e3a8a]' },
          {
            id: 'non_compliant' as const,
            label: 'Non-Compliant',
            val: counts.nonCompliant,
            tone: 'text-red-700',
          },
          { id: 'warning' as const, label: 'Warnings', val: counts.warning, tone: 'text-amber-700' },
          {
            id: 'compliant' as const,
            label: 'Compliant',
            val: counts.compliant,
            tone: 'text-emerald-700',
          },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setFilterStatus(card.id)}
            className={`text-left bg-white rounded-xl p-4 border transition cursor-pointer ${
              filterStatus === card.id
                ? 'border-[#1e3a8a] ring-1 ring-[#1e3a8a]'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="text-[11px] font-bold uppercase text-slate-500">{card.label}</div>
            <div className={`text-xl font-extrabold mt-1 tabular-nums ${card.tone}`}>{card.val}</div>
          </button>
        ))}
      </div>

      {/* Bulk Command Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold">
            {selectedIds.length} institution(s) selected for enforcement
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={bulkReason}
              onChange={(e) => setBulkReason(e.target.value)}
              placeholder="Compliance command reason"
              className="px-2.5 py-1.5 rounded bg-slate-800 border border-slate-700 text-xs text-white min-w-[240px]"
            />
            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  command: 'suspend',
                  schoolIds: selectedIds,
                  label: `Suspend ${selectedIds.length} selected school(s)`,
                })
              }
              className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-xs font-semibold cursor-pointer"
            >
              Suspend Selected
            </button>
            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  command: 'remove',
                  schoolIds: selectedIds,
                  label: `Remove ${selectedIds.length} selected school(s) to archive`,
                })
              }
              className="px-3 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-xs font-semibold cursor-pointer"
            >
              Remove Selected
            </button>
            <button
              type="button"
              onClick={() =>
                setPendingAction({
                  command: 'delete',
                  schoolIds: selectedIds,
                  label: `PERMANENTLY DELETE ${selectedIds.length} selected school(s) and all records`,
                })
              }
              className="px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 text-xs font-semibold cursor-pointer"
            >
              Delete Permanently
            </button>
          </div>
        </div>
      )}

      {/* Inline Confirm Banner */}
      {pendingAction && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="font-bold text-red-900">
            Confirm System Command: {pendingAction.label}?
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => executeEnforcement(pendingAction.command, pendingAction.schoolIds)}
              className="px-3.5 py-1.5 rounded-lg bg-red-700 text-white font-semibold cursor-pointer"
            >
              Execute Command
            </button>
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="px-3 py-1.5 rounded-lg border border-red-300 text-red-800 font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Compliance Checks Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
              <tr>
                <th className="px-3 py-3 w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all filtered schools"
                    checked={
                      filteredChecks.length > 0 &&
                      filteredChecks.every((c) => selectedIds.includes(c.schoolId))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(filteredChecks.map((c) => c.schoolId));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                  />
                </th>
                <th className="px-4 py-3">Institution</th>
                <th className="px-4 py-3">Billing</th>
                <th className="px-4 py-3">Leadership</th>
                <th className="px-4 py-3">Setup &amp; Data</th>
                <th className="px-4 py-3">Check Findings</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Admin Commands</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && checks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Running live compliance checks...
                  </td>
                </tr>
              ) : filteredChecks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No schools match this compliance filter.
                  </td>
                </tr>
              ) : (
                filteredChecks.map((c) => (
                  <tr key={c.schoolId} className="hover:bg-slate-50 align-top">
                    <td className="px-3 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${c.schoolName}`}
                        checked={selectedIds.includes(c.schoolId)}
                        onChange={() => toggleSelect(c.schoolId)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{c.schoolName}</div>
                      <div className="text-[11px] text-slate-500">
                        {c.schoolCode || 'No code'} &middot; {c.district || 'Zambia'}
                      </div>
                      {c.lastCheckedAt && (
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Checked {new Date(c.lastCheckedAt).toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div
                        className={`font-bold ${
                          c.outstandingBalance > 0 ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {c.outstandingBalance > 0
                          ? `Owes ZMW ${c.outstandingBalance.toLocaleString()}`
                          : 'Paid / Clear'}
                      </div>
                      {c.pendingSubmissions > 0 && (
                        <div className="text-[11px] text-amber-700">
                          {c.pendingSubmissions} pending proof(s)
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className={c.headteachersCount === 0 ? 'text-red-700 font-semibold' : ''}>
                        HT: {c.headteachersCount}
                      </div>
                      <div className={c.schoolItCount === 0 ? 'text-red-700 font-semibold' : ''}>
                        IT: {c.schoolItCount}
                      </div>
                      <div className="text-slate-500">Teachers: {c.teachersCount}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        Grades:{' '}
                        <span className={c.gradeSetupDone ? 'text-emerald-700' : 'text-amber-700'}>
                          {c.gradeSetupDone ? 'Ready' : 'Pending'}
                        </span>
                      </div>
                      <div>Subjects: {c.subjectsCount}</div>
                      <div className="text-slate-500">
                        {c.studentsCount} students &middot; {c.marksCount} marks
                      </div>
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      {c.issues.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>All checks passed</span>
                        </span>
                      ) : (
                        <ul className="space-y-1">
                          {c.issues.map((issue, idx) => (
                            <li
                              key={idx}
                              className={`flex items-start gap-1 text-[11px] ${
                                issue.severity === 'critical' ? 'text-red-700' : 'text-amber-800'
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                              <span>
                                <strong>{issue.area}:</strong> {issue.message}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        {c.isSuspended === 1 ? (
                          <span className="font-bold text-red-700 text-xs">&bull; Suspended</span>
                        ) : (
                          <span className="font-bold text-emerald-700 text-xs">&bull; Live</span>
                        )}
                        <div className="text-[11px] font-semibold capitalize text-slate-500">
                          Audit: {c.recommendedStatus.replace('_', ' ')}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => runCheck(false, c.schoolId)}
                          title="Re-run check"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Check</span>
                        </button>
                        {c.isSuspended === 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                command: 'suspend',
                                schoolIds: [c.schoolId],
                                label: `Suspend ${c.schoolName}`,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-amber-300 text-amber-800 hover:bg-amber-50 font-semibold cursor-pointer"
                          >
                            <PauseCircle className="w-3 h-3" />
                            <span>Suspend</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => executeEnforcement('clear', [c.schoolId])}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-300 text-emerald-700 hover:bg-emerald-50 font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Activate</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              command: 'remove',
                              schoolIds: [c.schoolId],
                              label: `Remove ${c.schoolName} from active directory`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold cursor-pointer"
                        >
                          <Archive className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              command: 'delete',
                              schoolIds: [c.schoolId],
                              label: `PERMANENTLY DELETE ${c.schoolName}`,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-300 text-red-700 hover:bg-red-50 font-semibold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
