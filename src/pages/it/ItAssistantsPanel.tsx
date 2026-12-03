import React, { useCallback, useEffect, useState } from 'react';
import {
  KeyRound,
  Power,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { PasswordStrengthMeter } from '../../components/PasswordStrengthMeter.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface SchoolItOfficerRow {
  id: number;
  schoolId: number;
  fullName: string;
  email: string | null;
  phoneNumber: string;
  gender: string;
  roleType: string;
  isActive: number;
  requiresReset: number;
  createdAt: string;
}

interface AssistantsResponse {
  currentOfficerId: number | null;
  currentOfficerRoleType: 'primary' | 'assistant';
  officers: SchoolItOfficerRow[];
}

interface ItAssistantsPanelProps {
  onChanged: () => Promise<void>;
}

export function ItAssistantsPanel({ onChanged }: ItAssistantsPanelProps) {
  const { idToken } = useAuth();
  const [data, setData] = useState<AssistantsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Form state for adding Assistant School IT
  const [fullName, setFullName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('Male');
  const [password, setPassword] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    try {
      const res = await apiRequest<AssistantsResponse>('/api/it/assistants', { token: idToken });
      setData(res);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load School IT team.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setMsg('');
    setErr('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/it/assistants', {
        method: 'POST',
        token: idToken,
        body: { fullName, phoneNumber, email, gender, password },
      });
      setMsg(res.message);
      setFullName('');
      setPhoneNumber('');
      setEmail('');
      setPassword('');
      await load();
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to add Assistant School IT.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (officer: SchoolItOfficerRow) => {
    if (!idToken) return;
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(`/api/it/assistants/${officer.id}/status`, {
        method: 'PATCH',
        token: idToken,
      });
      setMsg(res.message);
      await load();
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to update status.');
    }
  };

  const handleResetPassword = async (officer: SchoolItOfficerRow) => {
    if (!idToken) return;
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(
        `/api/it/assistants/${officer.id}/reset-password`,
        {
          method: 'POST',
          token: idToken,
        }
      );
      setMsg(res.message);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to reset password.');
    }
  };

  const handleDeleteAssistant = async (officer: SchoolItOfficerRow) => {
    if (!idToken) return;
    setMsg('');
    setErr('');
    try {
      const res = await apiRequest<{ message: string }>(`/api/it/assistants/${officer.id}`, {
        method: 'DELETE',
        token: idToken,
      });
      setConfirmDeleteId(null);
      setMsg(res.message);
      await load();
      await onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to remove Assistant School IT.');
    }
  };

  const isPrimary = data?.currentOfficerRoleType !== 'assistant';
  const officers = data?.officers || [];
  const assistantCount = officers.filter((o) => o.roleType === 'assistant').length;
  const activeCount = officers.filter((o) => o.isActive === 1).length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-[#1e3a8a] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" />
            <span>School IT Team &amp; Assistant IT</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Add an Assistant IT Officer for your school so enrollment, teacher allocations,
            and report cards stay on schedule when you are busy.
          </p>
        </div>
        <div className="text-xs text-slate-600 tabular-nums shrink-0">
          <span className="font-semibold text-slate-900">{officers.length}</span> total
          {' \u00b7 '}
          <span className="font-semibold text-emerald-700">{activeCount}</span> active
          {' \u00b7 '}
          <span className="font-semibold text-[#1e3a8a]">{assistantCount}</span> assistant
          {assistantCount === 1 ? '' : 's'}
        </div>
      </div>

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
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {msg}
        </div>
      )}

      {!loading && !isPrimary && (
        <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
          You are signed in as an <strong>Assistant IT Officer</strong>. You have full access
          to manage students, teachers, parents, academic setup, and school reports. Only the
          Senior School IT Officer or Headteacher can add or deactivate IT Officer accounts.
        </div>
      )}

      <div className={`grid grid-cols-1 ${isPrimary ? 'lg:grid-cols-3' : ''} gap-6`}>
        {isPrimary && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div>
              <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#1e3a8a]" />
                <span>Add Assistant IT</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                They sign in under the School IT portal using their phone number or email.
              </p>
            </div>

            <form onSubmit={handleAddAssistant} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. CHANDA MULENGA"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  required
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="097..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email (optional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="assistant@school.zm"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Initial Password
                  </label>
                  <PasswordInput
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Default: 123456"
                  />
                </div>
              </div>
              <PasswordStrengthMeter password={password} />

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {submitting ? 'Adding Assistant IT...' : 'Add Assistant IT'}
              </button>
            </form>
          </div>
        )}

        <div
          className={`${
            isPrimary ? 'lg:col-span-2' : ''
          } bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden`}
        >
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900 text-sm">
              School IT Officers ({officers.length})
            </h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Loading School IT accounts...
            </div>
          ) : officers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No School IT accounts found for this school.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {officers.map((officer) => {
                const isSelf = officer.id === data?.currentOfficerId;
                const isAssistantRow = officer.roleType === 'assistant';
                const canManageRow = isPrimary && isAssistantRow && !isSelf;

                return (
                  <div
                    key={officer.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900 uppercase">
                          {officer.fullName}
                        </span>
                        {isSelf && (
                          <span className="text-[11px] font-semibold text-[#1e3a8a]">(You)</span>
                        )}
                      </div>
                      <div className="text-slate-500 mt-0.5 tabular-nums">
                        {isAssistantRow ? 'Assistant IT' : 'Senior School IT'}
                        {' \u00b7 '}
                        {officer.phoneNumber}
                        {officer.email ? ` \u00b7 ${officer.email}` : ''}
                        {' \u00b7 '}
                        {officer.gender}
                        {' \u00b7 '}
                        <span
                          className={
                            officer.isActive === 1
                              ? 'text-emerald-700 font-semibold'
                              : 'text-red-600 font-semibold'
                          }
                        >
                          {officer.isActive === 1 ? 'Active' : 'Inactive'}
                        </span>
                        {officer.requiresReset === 1 ? ' \u00b7 Password change pending' : ''}
                      </div>
                    </div>

                    {canManageRow ? (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleResetPassword(officer)}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Reset PW</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(officer)}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                        >
                          <Power className="w-3.5 h-3.5" />
                          <span>{officer.isActive === 1 ? 'Deactivate' : 'Activate'}</span>
                        </button>
                        {confirmDeleteId === officer.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteAssistant(officer)}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 cursor-pointer whitespace-nowrap"
                            >
                              Confirm Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(officer.id)}
                            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50 cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 shrink-0">
                        {isAssistantRow ? 'Managed by Senior School IT / Headteacher' : 'Senior School IT Account'}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
