import { useCallback, useEffect, useMemo, useState } from 'react';
import { History, KeyRound, Search, Trash2, Users } from 'lucide-react';
import { AlertBanner } from '../../components/MotionPrimitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface DistrictAdminDirectoryPanelProps {
  onChanged: () => void;
}

interface DistrictDirectoryResponse {
  district: string;
  teachers: Array<{
    id: number;
    schoolId: number;
    fullName: string;
    email: string | null;
    phoneNumber: string;
    level: string;
    requiresReset: number;
    schoolName: string;
  }>;
  students: Array<{
    id: number;
    schoolId: number;
    studentIdNumber: string;
    fullName: string;
    gender: string;
    status: string;
    schoolName: string;
  }>;
  parents: Array<{
    id: number;
    schoolId: number;
    fullName: string;
    phoneNumber: string;
    email: string | null;
    relationship: string;
    requiresReset: number;
    schoolName: string;
  }>;
  pendingResets: Array<{
    role: string;
    id: number;
    fullName: string;
    identity: string;
    schoolName: string;
  }>;
  auditLogs: Array<{
    id: number;
    adminName: string;
    action: string;
    targetType: string;
    targetName: string | null;
    details: string | null;
    createdAt: string;
  }>;
}

export function DistrictAdminDirectoryPanel({ onChanged }: DistrictAdminDirectoryPanelProps) {
  const { idToken } = useAuth();
  const [subTab, setSubTab] = useState<'resets' | 'directory' | 'audit'>('resets');
  const [data, setData] = useState<DistrictDirectoryResponse | null>(null);
  const [query, setQuery] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'teacher' | 'student' | 'parent';
    id: number;
    label: string;
  } | null>(null);

  const load = useCallback(async () => {
    if (!idToken) return;
    setErr('');
    try {
      const res = await apiRequest<DistrictDirectoryResponse>('/api/district-admin/directory', {
        token: idToken,
      });
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load district directory.');
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const resetUserPassword = async (role: string, id: number) => {
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/district-admin/users/${role}/${id}/reset-password`,
        { method: 'POST', token: idToken }
      );
      setMsg(res.message || 'Password reset to 123456.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Password reset failed.');
    }
  };

  const deleteUser = async (role: string, id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/district-admin/users/${role}/${id}`, {
        method: 'DELETE',
        token: idToken,
      });
      setConfirmDelete(null);
      setMsg('District user account removed and session revoked.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Remove failed.');
    }
  };

  const q = query.trim().toLowerCase();

  const filteredTeachers = useMemo(
    () =>
      (data?.teachers || []).filter(
        (t) =>
          !q ||
          t.fullName.toLowerCase().includes(q) ||
          t.schoolName.toLowerCase().includes(q) ||
          t.phoneNumber.toLowerCase().includes(q)
      ),
    [data, q]
  );

  const filteredStudents = useMemo(
    () =>
      (data?.students || []).filter(
        (s) =>
          !q ||
          s.fullName.toLowerCase().includes(q) ||
          s.studentIdNumber.toLowerCase().includes(q) ||
          s.schoolName.toLowerCase().includes(q)
      ),
    [data, q]
  );

  const filteredParents = useMemo(
    () =>
      (data?.parents || []).filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          p.schoolName.toLowerCase().includes(q) ||
          p.phoneNumber.toLowerCase().includes(q)
      ),
    [data, q]
  );

  const filteredLogs = useMemo(
    () =>
      (data?.auditLogs || []).filter(
        (l) =>
          !q ||
          l.adminName.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          (l.targetName || '').toLowerCase().includes(q) ||
          (l.details || '').toLowerCase().includes(q)
      ),
    [data, q]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            {data?.district ? `${data.district} Users, Resets & Audit` : 'District Directory'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Resolve pending password resets, inspect teachers/students/parents in your district,
            and review district actions.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setSubTab('resets')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'resets' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Pending Resets ({data?.pendingResets.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'directory'
                ? 'bg-[#1e3a8a] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            District User Directory
          </button>
          <button
            type="button"
            onClick={() => setSubTab('audit')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'audit' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            District Audit Log ({data?.auditLogs.length ?? 0})
          </button>
        </div>
      </div>

      <AlertBanner
        visible={Boolean(err)}
        className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700"
      >
        {err}
      </AlertBanner>
      <AlertBanner
        visible={Boolean(msg)}
        className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
      >
        {msg}
      </AlertBanner>

      {confirmDelete && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-300 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-red-900 font-semibold">
            Remove {confirmDelete.kind} account &ldquo;{confirmDelete.label}&rdquo;? Active sessions
            will be revoked immediately.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => deleteUser(confirmDelete.kind, confirmDelete.id)}
              className="px-3 py-1.5 rounded bg-red-700 text-white font-semibold hover:bg-red-800 cursor-pointer"
            >
              Confirm Remove
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="px-3 py-1.5 rounded border border-slate-300 bg-white text-slate-700 font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {subTab === 'resets' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#1e3a8a]" />
            <span>Pending Password Resets in District</span>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.pendingResets || []).map((r) => (
              <div
                key={`${r.role}-${r.id}`}
                className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    <span className={r.role !== 'parent' ? 'uppercase' : ''}>{r.fullName}</span>{' '}
                    <span className="text-xs font-semibold text-amber-700 capitalize ml-1">
                      · {r.role.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {r.schoolName} · {r.identity}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => resetUserPassword(r.role, r.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white font-semibold cursor-pointer whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Reset to 123456</span>
                </button>
              </div>
            ))}
            {(!data?.pendingResets || data.pendingResets.length === 0) && (
              <div className="p-8 text-center text-xs text-slate-500">
                No pending password resets in your district right now.
              </div>
            )}
          </div>
        </div>
      )}

      {(subTab === 'directory' || subTab === 'audit') && (
        <div className="flex justify-end">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter district records..."
              className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white w-64"
            />
          </div>
        </div>
      )}

      {subTab === 'directory' && data && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-[#1e3a8a]" />
              <span>Teachers ({filteredTeachers.length})</span>
            </h3>
            <div className="space-y-2 max-h-[28rem] overflow-y-auto text-xs">
              {filteredTeachers.map((t) => (
                <div
                  key={t.id}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate uppercase">{t.fullName}</div>
                    <div className="text-slate-500 truncate">
                      {t.schoolName} · {t.level}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => resetUserPassword('teacher', t.id)}
                      className="p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                      title="Reset password"
                    >
                      <KeyRound className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ kind: 'teacher', id: t.id, label: t.fullName })
                      }
                      className="p-1.5 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remove teacher"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-[#1e3a8a]" />
              <span>Students ({filteredStudents.length})</span>
            </h3>
            <div className="space-y-2 max-h-[28rem] overflow-y-auto text-xs">
              {filteredStudents.map((s) => (
                <div
                  key={s.id}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate uppercase">
                      {s.fullName} ({s.studentIdNumber})
                    </div>
                    <div className="text-slate-500 truncate">
                      {s.schoolName} · {s.gender} · {s.status}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDelete({ kind: 'student', id: s.id, label: s.fullName })
                    }
                    className="p-1.5 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                    title="Remove student"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
              <Users className="w-4 h-4 text-[#1e3a8a]" />
              <span>Parents &amp; Guardians ({filteredParents.length})</span>
            </h3>
            <div className="space-y-2 max-h-[28rem] overflow-y-auto text-xs">
              {filteredParents.map((p) => (
                <div
                  key={p.id}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate">{p.fullName}</div>
                    <div className="text-slate-500 truncate">
                      {p.schoolName} · {p.relationship} · {p.phoneNumber}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => resetUserPassword('parent', p.id)}
                      className="p-1.5 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                      title="Reset password"
                    >
                      <KeyRound className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ kind: 'parent', id: p.id, label: p.fullName })
                      }
                      className="p-1.5 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Remove parent"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center gap-2">
            <History className="w-4 h-4 text-[#1e3a8a]" />
            <span>District Administration Audit Log ({filteredLogs.length})</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">District Admin</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{l.adminName}</td>
                    <td className="px-4 py-2.5 font-bold text-[#1e3a8a]">{l.action}</td>
                    <td className="px-4 py-2.5 text-slate-800">{l.targetName || l.targetType}</td>
                    <td className="px-4 py-2.5 text-slate-500">{l.details || '—'}</td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      No district admin events logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
