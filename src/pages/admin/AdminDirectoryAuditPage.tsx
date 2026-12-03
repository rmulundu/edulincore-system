import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { History, KeyRound, Pencil, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { PasswordStrengthMeter } from '../../components/PasswordStrengthMeter.tsx';
import { SuperAdminSetupPanel } from '../../components/SuperAdminSetupPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface AdminDirectoryAuditPageProps {
  onChanged: () => void;
}

interface DirectoryResponse {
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
  admins: Array<{
    id: number;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    roleLabel: string;
    setupCompleted?: number;
    isDefaultSeeded?: number;
    hasSecretCode?: boolean;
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
    actorRole?: string;
    scopeDistrict?: string | null;
    action: string;
    targetType: string;
    targetName: string | null;
    details: string | null;
    createdAt: string;
  }>;
}

export function AdminDirectoryAuditPage({ onChanged }: AdminDirectoryAuditPageProps) {
  const { idToken } = useAuth();
  const [subTab, setSubTab] = useState<'admins' | 'resets' | 'directory' | 'audit'>('admins');
  const [directory, setDirectory] = useState<DirectoryResponse | null>(null);
  const [query, setQuery] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Admin CRUD state
  const [editingAdminId, setEditingAdminId] = useState<number | null>(null);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [adminRoleLabel, setAdminRoleLabel] = useState('Super Admin');
  const [adminPassword, setAdminPassword] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'admin' | 'teacher' | 'student' | 'parent';
    id: number;
    label: string;
  } | null>(null);

  const load = useCallback(async () => {
    if (!idToken) return;
    setErr('');
    try {
      const res = await apiRequest<DirectoryResponse>('/api/admin/directory', {
        token: idToken,
      });
      setDirectory(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load directory & audit records.');
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const resetAdminForm = () => {
    setEditingAdminId(null);
    setAdminName('');
    setAdminEmail('');
    setAdminPhone('');
    setAdminRoleLabel('Super Admin');
    setAdminPassword('');
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      if (editingAdminId) {
        await apiRequest(`/api/admin/administrators/${editingAdminId}`, {
          method: 'PUT',
          token: idToken,
          body: {
            fullName: adminName,
            email: adminEmail,
            phoneNumber: adminPhone,
            roleLabel: adminRoleLabel,
            ...(adminPassword.trim() ? { password: adminPassword.trim() } : {}),
          },
        });
        setMsg('Super Admin account updated.');
      } else {
        await apiRequest('/api/admin/administrators', {
          method: 'POST',
          token: idToken,
          body: {
            fullName: adminName,
            email: adminEmail,
            phoneNumber: adminPhone,
            roleLabel: adminRoleLabel,
            password: adminPassword,
          },
        });
        setMsg('Super Admin account created.');
      }
      resetAdminForm();
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save administrator.');
    }
  };

  const deleteAdmin = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/administrators/${id}`, { method: 'DELETE', token: idToken });
      if (editingAdminId === id) resetAdminForm();
      setConfirmDelete(null);
      setMsg('Administrator removed.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed.');
    }
  };

  const resetUserPassword = async (role: string, id: number) => {
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/admin/users/${role}/${id}/reset-password`,
        { method: 'POST', token: idToken }
      );
      setMsg(res.message || 'Password reset to 123456.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Reset failed.');
    }
  };

  const deleteUser = async (role: string, id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/users/${role}/${id}`, { method: 'DELETE', token: idToken });
      setConfirmDelete(null);
      setMsg('Account removed and session revoked.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Remove failed.');
    }
  };

  const q = query.trim().toLowerCase();

  const filteredTeachers = useMemo(
    () =>
      (directory?.teachers || []).filter(
        (t) =>
          !q ||
          t.fullName.toLowerCase().includes(q) ||
          t.schoolName.toLowerCase().includes(q) ||
          t.phoneNumber.toLowerCase().includes(q)
      ),
    [directory, q]
  );

  const filteredStudents = useMemo(
    () =>
      (directory?.students || []).filter(
        (s) =>
          !q ||
          s.fullName.toLowerCase().includes(q) ||
          s.studentIdNumber.toLowerCase().includes(q) ||
          s.schoolName.toLowerCase().includes(q)
      ),
    [directory, q]
  );

  const filteredParents = useMemo(
    () =>
      (directory?.parents || []).filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          p.schoolName.toLowerCase().includes(q) ||
          p.phoneNumber.toLowerCase().includes(q)
      ),
    [directory, q]
  );

  const filteredLogs = useMemo(
    () =>
      (directory?.auditLogs || []).filter(
        (l) =>
          !q ||
          l.adminName.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          (l.targetName || '').toLowerCase().includes(q) ||
          (l.details || '').toLowerCase().includes(q)
      ),
    [directory, q]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Super Admins, Directory &amp; Audit Trail
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage top-level Super Admin accounts, resolve national password resets, inspect school
            users, and audit every administrative command.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {(
            [
              { id: 'admins', label: `Super Admins (${directory?.admins.length ?? 0})` },
              {
                id: 'resets',
                label: `Pending Resets (${directory?.pendingResets.length ?? 0})`,
              },
              { id: 'directory', label: 'Cross-School Directory' },
              { id: 'audit', label: `Audit Log (${directory?.auditLogs.length ?? 0})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-[#1e3a8a] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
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
      {confirmDelete && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-300 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-red-900 font-semibold">
            Remove {confirmDelete.kind} account &ldquo;{confirmDelete.label}&rdquo;? Active sessions will be
            revoked immediately.
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                confirmDelete.kind === 'admin'
                  ? deleteAdmin(confirmDelete.id)
                  : deleteUser(confirmDelete.kind, confirmDelete.id)
              }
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

      {subTab === 'admins' && (
        <div className="space-y-6">
          <SuperAdminSetupPanel
            mode="full"
            onDataChanged={() => {
              void load();
              onChanged();
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#1e3a8a]" />
              <span>
                {editingAdminId ? 'Edit Super Admin' : 'Add Super Admin'}
              </span>
            </h2>
            <form onSubmit={handleSaveAdmin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={adminPhone}
                  onChange={(e) => setAdminPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Role Title
                </label>
                <input
                  type="text"
                  required
                  value={adminRoleLabel}
                  onChange={(e) => setAdminRoleLabel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {editingAdminId ? 'New Password (optional)' : 'Password (min 6 chars)'}
                </label>
                <PasswordInput
                  required={!editingAdminId}
                  minLength={editingAdminId ? undefined : 6}
                  autoComplete="new-password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder={editingAdminId ? 'Leave blank to keep current' : 'Enter strong password'}
                />
                <PasswordStrengthMeter password={adminPassword} showWhenEmpty={!editingAdminId} />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
                >
                  {editingAdminId ? 'Save Changes' : 'Create Administrator'}
                </button>
                {editingAdminId && (
                  <button
                    type="button"
                    onClick={resetAdminForm}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900 text-sm">
              Super Admins ({directory?.admins.length ?? 0})
            </div>
            <div className="divide-y divide-slate-100">
              {(directory?.admins || []).map((a) => (
                <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm uppercase">{a.fullName}</div>
                    <div className="text-xs text-slate-500">
                      {a.email} &middot; {a.phoneNumber || 'No phone'} &middot; {a.roleLabel}
                      {a.setupCompleted === 1
                        ? a.hasSecretCode
                          ? ' · Setup complete · 4-digit secret active'
                          : ' · Setup complete'
                        : ' · First-time setup pending'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAdminId(a.id);
                        setAdminName(a.fullName);
                        setAdminEmail(a.email);
                        setAdminPhone(a.phoneNumber || '');
                        setAdminRoleLabel(a.roleLabel);
                        setAdminPassword('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ kind: 'admin', id: a.id, label: a.fullName })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      )}

      {subTab === 'resets' && (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#1e3a8a]" />
            <span>Pending Password Resets Across All Schools</span>
          </div>
          <div className="divide-y divide-slate-100">
            {(directory?.pendingResets || []).map((r) => (
              <div
                key={`${r.role}-${r.id}`}
                className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900 text-sm">
                    <span className={r.role !== 'parent' ? 'uppercase' : ''}>{r.fullName}</span>{' '}
                    <span className="text-xs font-semibold text-amber-700 capitalize ml-1">
                      &middot; {r.role.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {r.schoolName} &middot; {r.identity}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => resetUserPassword(r.role, r.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1e3a8a] text-white font-semibold cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Reset to 123456</span>
                </button>
              </div>
            ))}
            {(!directory?.pendingResets || directory.pendingResets.length === 0) && (
              <div className="p-8 text-center text-xs text-slate-500">
                No pending password resets right now.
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
              placeholder="Filter records..."
              className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white w-64"
            />
          </div>
        </div>
      )}

      {subTab === 'directory' && directory && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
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
                      {t.schoolName} &middot; {t.level}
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

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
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
                      {s.schoolName} &middot; {s.gender} &middot; {s.status}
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

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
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
                      {p.schoolName} &middot; {p.relationship} &middot; {p.phoneNumber}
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
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 font-bold text-slate-900 text-sm flex items-center gap-2">
            <History className="w-4 h-4 text-[#1e3a8a]" />
            <span>National Platform Audit Log ({filteredLogs.length})</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Command</th>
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
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-slate-900">{l.adminName}</div>
                      <div className="text-[11px] text-slate-500">
                        {l.actorRole === 'district_admin'
                          ? `District Admin${l.scopeDistrict ? ` · ${l.scopeDistrict}` : ''}`
                          : 'Super Admin'}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#1e3a8a]">{l.action}</td>
                    <td className="px-4 py-2.5 text-slate-800">
                      {l.targetName || l.targetType}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">{l.details || '—'}</td>
                  </tr>
                ))}
                {filteredLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                      No audit events logged yet.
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
