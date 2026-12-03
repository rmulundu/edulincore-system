import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, KeyRound, Pencil, Search, Trash2, UserPlus } from 'lucide-react';
import { AlertBanner } from '../../components/MotionPrimitives.tsx';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { PasswordStrengthMeter } from '../../components/PasswordStrengthMeter.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface DistrictAdminLeadershipPanelProps {
  onChanged: () => void;
}

interface SchoolOption {
  id: number;
  schoolName: string;
}

interface DebsOfficerItem {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  district: string;
  province: string | null;
  officeTitle: string;
  requiresReset: number;
  isActive: number;
}

interface StaffItem {
  id: number;
  schoolId: number;
  schoolName: string;
  fullName: string;
  email: string | null;
  phoneNumber: string;
  gender: string;
  roleType?: string;
  roleLabel?: string;
  requiresReset: number;
  mustChangePassword?: number;
  forcePasswordChange?: number;
}

export function DistrictAdminLeadershipPanel({ onChanged }: DistrictAdminLeadershipPanelProps) {
  const { idToken } = useAuth();
  const [roleTab, setRoleTab] = useState<'debs' | 'headteachers' | 'it'>('debs');
  const [district, setDistrict] = useState('');
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [debsOfficers, setDebsOfficers] = useState<DebsOfficerItem[]>([]);
  const [headteachers, setHeadteachers] = useState<StaffItem[]>([]);
  const [itOfficers, setItOfficers] = useState<StaffItem[]>([]);
  const [filterSchoolId, setFilterSchoolId] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [schoolId, setSchoolId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('Male');
  const [itRoleType, setItRoleType] = useState<'primary' | 'assistant'>('primary');
  const [officeTitle, setOfficeTitle] = useState('District Education Board Secretary');
  const [isActive, setIsActive] = useState(true);
  const [password, setPassword] = useState('123456');
  const [forceChange, setForceChange] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; label: string } | null>(null);

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const res = await apiRequest<{
        district: string;
        schools: SchoolOption[];
        debsOfficers: DebsOfficerItem[];
        headteachers: StaffItem[];
        schoolItOfficers: StaffItem[];
      }>('/api/district-admin/leadership', { token: idToken });
      setDistrict(res.district);
      setSchools(res.schools || []);
      setDebsOfficers(res.debsOfficers || []);
      setHeadteachers(res.headteachers || []);
      setItOfficers(res.schoolItOfficers || []);
      if (res.schools?.length) {
        setSchoolId((prev) => prev || String(res.schools[0].id));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load district leadership.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = (nextTab?: typeof roleTab) => {
    const active = nextTab || roleTab;
    setEditingId(null);
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setGender('Male');
    setItRoleType('primary');
    setOfficeTitle(
      active === 'debs' ? 'District Education Board Secretary' : ''
    );
    setIsActive(true);
    setPassword('123456');
    setForceChange(true);
    if (schools.length) setSchoolId(String(schools[0].id));
  };

  const switchRoleTab = (next: 'debs' | 'headteachers' | 'it') => {
    setRoleTab(next);
    resetForm(next);
    setDeleteTarget(null);
    setMsg('');
    setErr('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');

    try {
      if (roleTab === 'debs') {
        const body = {
          fullName,
          email,
          phoneNumber,
          officeTitle,
          isActive,
          requiresReset: forceChange,
          ...(password.trim() ? { password: password.trim() } : {}),
        };
        if (editingId) {
          await apiRequest(`/api/district-admin/debs-officers/${editingId}`, {
            method: 'PUT',
            token: idToken,
            body,
          });
          setMsg('DEBS Officer updated.');
        } else {
          await apiRequest('/api/district-admin/debs-officers', {
            method: 'POST',
            token: idToken,
            body: { ...body, password: password || '123456' },
          });
          setMsg(`DEBS Officer registered for ${district} District.`);
        }
      } else {
        const base =
          roleTab === 'headteachers'
            ? '/api/district-admin/headteachers'
            : '/api/district-admin/school-it';
        const body = {
          schoolId: Number(schoolId),
          fullName,
          email,
          phoneNumber,
          gender,
          ...(roleTab === 'it' ? { roleType: itRoleType } : {}),
          ...(password.trim() ? { password: password.trim() } : {}),
          ...(roleTab === 'headteachers'
            ? { requiresReset: forceChange }
            : { forcePasswordChange: forceChange }),
        };
        if (editingId) {
          await apiRequest(`${base}/${editingId}`, {
            method: 'PUT',
            token: idToken,
            body,
          });
          setMsg(
            roleTab === 'headteachers'
              ? 'Headteacher updated.'
              : `${itRoleType === 'assistant' ? 'Assistant IT' : 'Senior School IT'} updated.`
          );
        } else {
          await apiRequest(base, {
            method: 'POST',
            token: idToken,
            body: { ...body, password: password || '123456' },
          });
          setMsg(
            roleTab === 'headteachers'
              ? 'Headteacher registered.'
              : `${itRoleType === 'assistant' ? 'Assistant IT' : 'Senior School IT'} registered.`
          );
        }
      }
      resetForm();
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save account.');
    }
  };

  const resetPassword = async (id: number) => {
    setMsg('');
    setErr('');
    const endpoint =
      roleTab === 'debs'
        ? `/api/district-admin/debs-officers/${id}/reset-password`
        : roleTab === 'headteachers'
        ? `/api/district-admin/headteachers/${id}/reset-password`
        : `/api/district-admin/school-it/${id}/reset-password`;
    try {
      const res = await apiRequest<{ message: string }>(endpoint, {
        method: 'POST',
        token: idToken,
      });
      setMsg(res.message || 'Password reset to 123456.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Password reset failed.');
    }
  };

  const confirmDelete = async (id: number) => {
    setMsg('');
    setErr('');
    const endpoint =
      roleTab === 'debs'
        ? `/api/district-admin/debs-officers/${id}`
        : roleTab === 'headteachers'
        ? `/api/district-admin/headteachers/${id}`
        : `/api/district-admin/school-it/${id}`;
    try {
      await apiRequest(endpoint, { method: 'DELETE', token: idToken });
      if (editingId === id) resetForm();
      setDeleteTarget(null);
      setMsg('Account removed and active session revoked.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed.');
    }
  };

  const filteredDebs = useMemo(() => {
    if (roleTab !== 'debs') return [];
    const q = query.trim().toLowerCase();
    return debsOfficers.filter(
      (o) =>
        !q ||
        o.fullName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        (o.officeTitle || '').toLowerCase().includes(q)
    );
  }, [roleTab, debsOfficers, query]);

  const filteredStaff = useMemo(() => {
    if (roleTab === 'debs') return [];
    const list = roleTab === 'headteachers' ? headteachers : itOfficers;
    const q = query.trim().toLowerCase();
    return list.filter((u) => {
      if (filterSchoolId && String(u.schoolId) !== filterSchoolId) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.phoneNumber.toLowerCase().includes(q) ||
        u.schoolName.toLowerCase().includes(q)
      );
    });
  }, [roleTab, headteachers, itOfficers, filterSchoolId, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            {district ? `${district} DEBS & School Leaders` : 'DEBS & School Leaders'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Provision DEBS Officers, Headteachers, and Senior &amp; Assistant School IT within{' '}
            {district || 'your'} District.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1">
          <button
            type="button"
            onClick={() => switchRoleTab('debs')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              roleTab === 'debs' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            DEBS Officers ({debsOfficers.length})
          </button>
          <button
            type="button"
            onClick={() => switchRoleTab('headteachers')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              roleTab === 'headteachers'
                ? 'bg-[#1e3a8a] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Headteachers ({headteachers.length})
          </button>
          <button
            type="button"
            onClick={() => switchRoleTab('it')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              roleTab === 'it' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Senior &amp; Assistant IT ({itOfficers.length})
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 h-fit">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-3 text-sm">
            {roleTab === 'debs' ? (
              <Building2 className="w-4 h-4 text-[#1e3a8a]" />
            ) : (
              <UserPlus className="w-4 h-4 text-[#1e3a8a]" />
            )}
            <span>
              {editingId
                ? roleTab === 'debs'
                  ? 'Edit DEBS Officer'
                  : roleTab === 'headteachers'
                  ? 'Edit Headteacher'
                  : 'Edit School IT Officer'
                : roleTab === 'debs'
                ? 'Register DEBS Officer'
                : roleTab === 'headteachers'
                ? 'Register Headteacher'
                : 'Register School IT Officer'}
            </span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            {roleTab === 'debs' ? (
              <div>
                <label htmlFor="da-debs-title" className="block text-xs font-semibold text-slate-700 mb-1">
                  Office Title ({district} District)
                </label>
                <input
                  id="da-debs-title"
                  type="text"
                  required
                  value={officeTitle}
                  onChange={(e) => setOfficeTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="da-ldr-school" className="block text-xs font-semibold text-slate-700 mb-1">
                    District School
                  </label>
                  <select
                    id="da-ldr-school"
                    required
                    value={schoolId}
                    onChange={(e) => setSchoolId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.schoolName}
                      </option>
                    ))}
                  </select>
                </div>
                {roleTab === 'it' && (
                  <div>
                    <label htmlFor="da-it-tier" className="block text-xs font-semibold text-slate-700 mb-1">
                      School IT Role Level
                    </label>
                    <select
                      id="da-it-tier"
                      value={itRoleType}
                      onChange={(e) =>
                        setItRoleType(e.target.value === 'assistant' ? 'assistant' : 'primary')
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="primary">Senior School IT</option>
                      <option value="assistant">Assistant IT</option>
                    </select>
                  </div>
                )}
              </>
            )}

            <div>
              <label htmlFor="da-ldr-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="da-ldr-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label htmlFor="da-ldr-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email {roleTab === 'debs' ? '(Required for Login)' : ''}
              </label>
              <input
                id="da-ldr-email"
                type="email"
                required={roleTab === 'debs'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={roleTab === 'debs' ? 'debs@district.edu.zm' : 'staff@school.edu.zm'}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="da-ldr-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone
                </label>
                <input
                  id="da-ldr-phone"
                  type="text"
                  required={roleTab !== 'debs'}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="097..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              {roleTab !== 'debs' ? (
                <div>
                  <label htmlFor="da-ldr-gender" className="block text-xs font-semibold text-slate-700 mb-1">
                    Gender
                  </label>
                  <select
                    id="da-ldr-gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              ) : (
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                    />
                    <span>Active Account</span>
                  </label>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="da-ldr-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                {editingId
                  ? 'New Password (leave blank to keep current)'
                  : 'Initial Password (min 6 chars)'}
              </label>
              <PasswordInput
                id="da-ldr-pass"
                required={!editingId}
                minLength={editingId ? undefined : 6}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editingId ? 'Optional new password' : '123456'}
              />
              <PasswordStrengthMeter password={password} />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={forceChange}
                onChange={(e) => setForceChange(e.target.checked)}
              />
              <span>Require password update on next login</span>
            </label>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                {editingId ? 'Save Changes' : 'Register Account'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900 text-sm">
              {roleTab === 'debs'
                ? `${district} DEBS Officers (${filteredDebs.length})`
                : roleTab === 'headteachers'
                ? `District Headteachers (${filteredStaff.length})`
                : `Senior & Assistant School IT (${filteredStaff.length})`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {roleTab !== 'debs' && (
                <select
                  aria-label="Filter by District School"
                  value={filterSchoolId}
                  onChange={(e) => setFilterSchoolId(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white max-w-[180px]"
                >
                  <option value="">All District Schools</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.schoolName}
                    </option>
                  ))}
                </select>
              )}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, email..."
                  className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-44"
                />
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {loading && !debsOfficers.length && !headteachers.length && !itOfficers.length && (
              <div className="p-8 text-center text-xs text-slate-500">
                Loading district leadership accounts...
              </div>
            )}

            {roleTab === 'debs' &&
              filteredDebs.map((o) => (
                <div key={o.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        <span className="uppercase">{o.fullName}</span>
                        {o.isActive === 0 && (
                          <span className="text-xs font-semibold text-red-700 ml-1.5">
                            · Inactive
                          </span>
                        )}
                        {o.requiresReset === 1 && (
                          <span className="text-xs font-semibold text-amber-700 ml-1.5">
                            · Reset Required
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {o.officeTitle} · {o.email} · {o.phoneNumber || 'No phone'}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(o.id);
                          setFullName(o.fullName);
                          setEmail(o.email);
                          setPhoneNumber(o.phoneNumber || '');
                          setOfficeTitle(o.officeTitle);
                          setIsActive(o.isActive === 1);
                          setPassword('');
                          setForceChange(o.requiresReset === 1);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => resetPassword(o.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Reset PW</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ id: o.id, label: o.fullName })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                  {deleteTarget?.id === o.id && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs">
                      <span className="font-semibold text-red-800">
                        Remove DEBS officer {deleteTarget.label}? Active sessions end immediately.
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => confirmDelete(o.id)}
                          className="px-3 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(null)}
                          className="px-2.5 py-1 rounded border border-red-300 text-red-800 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}

            {roleTab !== 'debs' &&
              filteredStaff.map((u) => (
                <div key={u.id} className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        <span className="uppercase">{u.fullName}</span>
                        {roleTab === 'it' && (
                          <span className="text-xs font-semibold text-[#1e3a8a] ml-1.5">
                            · {u.roleLabel || (u.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT')}
                          </span>
                        )}
                        {(u.requiresReset === 1 ||
                          u.forcePasswordChange === 1 ||
                          u.mustChangePassword === 1) && (
                          <span className="text-xs font-semibold text-amber-700 ml-1.5">
                            · Reset Required
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {u.schoolName} · {u.email || 'No email'} · {u.phoneNumber} · {u.gender}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(u.id);
                          setSchoolId(String(u.schoolId));
                          setFullName(u.fullName);
                          setEmail(u.email || '');
                          setPhoneNumber(u.phoneNumber);
                          setGender(u.gender || 'Male');
                          setItRoleType(u.roleType === 'assistant' ? 'assistant' : 'primary');
                          setPassword('');
                          setForceChange(
                            u.requiresReset === 1 ||
                              u.forcePasswordChange === 1 ||
                              u.mustChangePassword === 1
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => resetPassword(u.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>Reset PW</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ id: u.id, label: `${u.fullName} (${u.schoolName})` })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                  {deleteTarget?.id === u.id && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs">
                      <span className="font-semibold text-red-800">
                        Remove {deleteTarget.label}? Active sessions end immediately.
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => confirmDelete(u.id)}
                          className="px-3 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(null)}
                          className="px-2.5 py-1 rounded border border-red-300 text-red-800 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
