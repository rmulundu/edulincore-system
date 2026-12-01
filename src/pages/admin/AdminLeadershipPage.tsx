import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, KeyRound, Landmark, Pencil, Search, Shield, Trash2, UserPlus } from 'lucide-react';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { PasswordStrengthMeter } from '../../components/PasswordStrengthMeter.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface AdminLeadershipPageProps {
  onChanged: () => void;
}

interface SchoolOption {
  id: number;
  schoolName: string;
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

interface PeoOfficerItem {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  province: string;
  officeTitle: string;
  requiresReset: number;
  isActive: number;
}

interface DistrictAdminItem {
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

type LeadershipTab = 'peo' | 'district_admins' | 'debs' | 'headteachers' | 'it';

export function AdminLeadershipPage({ onChanged }: AdminLeadershipPageProps) {
  const { idToken } = useAuth();
  const [roleTab, setRoleTab] = useState<LeadershipTab>('peo');
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [headteachers, setHeadteachers] = useState<StaffItem[]>([]);
  const [officers, setOfficers] = useState<StaffItem[]>([]);
  const [debsOfficers, setDebsOfficers] = useState<DebsOfficerItem[]>([]);
  const [districtAdmins, setDistrictAdmins] = useState<DistrictAdminItem[]>([]);
  const [peoOfficers, setPeoOfficers] = useState<PeoOfficerItem[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [provinces, setProvinces] = useState<string[]>([]);
  const [filterSchoolId, setFilterSchoolId] = useState('');
  const [filterDistrict, setFilterDistrict] = useState('');
  const [filterProvince, setFilterProvince] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Create / Edit Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [schoolId, setSchoolId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('Male');
  const [itRoleType, setItRoleType] = useState<'primary' | 'assistant'>('primary');
  const [district, setDistrict] = useState('Mansa');
  const [province, setProvince] = useState('Luapula');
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
      const [htRes, itRes, debsRes, daRes, peoRes] = await Promise.all([
        apiRequest<{ headteachers: StaffItem[]; schools: SchoolOption[] }>(
          '/api/admin/headteachers',
          { token: idToken }
        ),
        apiRequest<{ officers: StaffItem[]; schools: SchoolOption[] }>('/api/admin/school-it', {
          token: idToken,
        }),
        apiRequest<{ officers: DebsOfficerItem[]; districts: string[] }>(
          '/api/admin/debs-officers',
          { token: idToken }
        ),
        apiRequest<{ officers: DistrictAdminItem[]; districts: string[]; provinces?: string[] }>(
          '/api/admin/district-admins',
          { token: idToken }
        ),
        apiRequest<{ officers: PeoOfficerItem[]; provinces: string[] }>(
          '/api/admin/peo-officers',
          { token: idToken }
        ),
      ]);
      setHeadteachers(htRes.headteachers || []);
      setOfficers(itRes.officers || []);
      setSchools(htRes.schools || []);
      setDebsOfficers(debsRes.officers || []);
      setDistrictAdmins(daRes.officers || []);
      setDistricts(
        Array.from(new Set([...(debsRes.districts || []), ...(daRes.districts || [])])).sort()
      );
      setPeoOfficers(peoRes.officers || []);
      setProvinces(
        Array.from(new Set([...(peoRes.provinces || []), ...(daRes.provinces || [])])).sort()
      );
      if (htRes.schools?.length) {
        setSchoolId((prev) => prev || String(htRes.schools[0].id));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load leadership accounts.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = (tabOverride?: LeadershipTab) => {
    const activeTab = tabOverride || roleTab;
    setEditingId(null);
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setGender('Male');
    setItRoleType('primary');
    setDistrict(districts[0] || 'Mansa');
    setProvince(provinces[0] || 'Luapula');
    setOfficeTitle(
      activeTab === 'peo'
        ? 'Provincial Education Officer (PEO)'
        : activeTab === 'district_admins'
        ? 'District System Administrator'
        : 'District Education Board Secretary'
    );
    setIsActive(true);
    setPassword('123456');
    setForceChange(true);
    if (schools.length) setSchoolId(String(schools[0].id));
  };

  const switchRoleTab = (next: LeadershipTab) => {
    setRoleTab(next);
    resetForm(next);
    setDeleteTarget(null);
    setMsg('');
    setErr('');
  };

  const startEditStaff = (u: StaffItem) => {
    setEditingId(u.id);
    setSchoolId(String(u.schoolId));
    setFullName(u.fullName);
    setEmail(u.email || '');
    setPhoneNumber(u.phoneNumber);
    setGender(u.gender || 'Male');
    setItRoleType(u.roleType === 'assistant' ? 'assistant' : 'primary');
    setPassword('');
    setForceChange(
      u.requiresReset === 1 || u.forcePasswordChange === 1 || u.mustChangePassword === 1
    );
  };

  const startEditDebs = (o: DebsOfficerItem) => {
    setEditingId(o.id);
    setFullName(o.fullName);
    setEmail(o.email);
    setPhoneNumber(o.phoneNumber || '');
    setDistrict(o.district);
    setProvince(o.province || '');
    setOfficeTitle(o.officeTitle);
    setIsActive(o.isActive === 1);
    setPassword('');
    setForceChange(o.requiresReset === 1);
  };

  const startEditDistrictAdmin = (o: DistrictAdminItem) => {
    setEditingId(o.id);
    setFullName(o.fullName);
    setEmail(o.email);
    setPhoneNumber(o.phoneNumber || '');
    setDistrict(o.district);
    setProvince(o.province || '');
    setOfficeTitle(o.officeTitle);
    setIsActive(o.isActive === 1);
    setPassword('');
    setForceChange(o.requiresReset === 1);
  };

  const startEditPeo = (o: PeoOfficerItem) => {
    setEditingId(o.id);
    setFullName(o.fullName);
    setEmail(o.email);
    setPhoneNumber(o.phoneNumber || '');
    setProvince(o.province);
    setOfficeTitle(o.officeTitle);
    setIsActive(o.isActive === 1);
    setPassword('');
    setForceChange(o.requiresReset === 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');

    try {
      if (roleTab === 'peo') {
        const body = {
          fullName,
          email,
          phoneNumber,
          province,
          officeTitle,
          isActive,
          requiresReset: forceChange,
          ...(password.trim() ? { password: password.trim() } : {}),
        };
        if (editingId) {
          await apiRequest(`/api/admin/peo-officers/${editingId}`, {
            method: 'PUT',
            token: idToken,
            body,
          });
          setMsg('PEO Officer updated successfully.');
        } else {
          await apiRequest('/api/admin/peo-officers', {
            method: 'POST',
            token: idToken,
            body: { ...body, password: password || '123456' },
          });
          setMsg('PEO Officer account registered.');
        }
      } else if (roleTab === 'district_admins') {
        const body = {
          fullName,
          email,
          phoneNumber,
          district,
          province,
          officeTitle,
          isActive,
          requiresReset: forceChange,
          ...(password.trim() ? { password: password.trim() } : {}),
        };
        if (editingId) {
          await apiRequest(`/api/admin/district-admins/${editingId}`, {
            method: 'PUT',
            token: idToken,
            body,
          });
          setMsg('District System Admin updated successfully.');
        } else {
          await apiRequest('/api/admin/district-admins', {
            method: 'POST',
            token: idToken,
            body: { ...body, password: password || '123456' },
          });
          setMsg('District System Admin account registered.');
        }
      } else if (roleTab === 'debs') {
        const body = {
          fullName,
          email,
          phoneNumber,
          district,
          province,
          officeTitle,
          isActive,
          requiresReset: forceChange,
          ...(password.trim() ? { password: password.trim() } : {}),
        };
        if (editingId) {
          await apiRequest(`/api/admin/debs-officers/${editingId}`, {
            method: 'PUT',
            token: idToken,
            body,
          });
          setMsg('DEBS Officer updated successfully.');
        } else {
          await apiRequest('/api/admin/debs-officers', {
            method: 'POST',
            token: idToken,
            body: { ...body, password: password || '123456' },
          });
          setMsg('DEBS Officer account registered.');
        }
      } else {
        const endpointBase =
          roleTab === 'headteachers' ? '/api/admin/headteachers' : '/api/admin/school-it';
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
          await apiRequest(`${endpointBase}/${editingId}`, {
            method: 'PUT',
            token: idToken,
            body,
          });
          setMsg(
            `${
              roleTab === 'headteachers'
                ? 'Headteacher'
                : itRoleType === 'assistant'
                ? 'Assistant IT Officer'
                : 'Senior School IT Officer'
            } updated successfully.`
          );
        } else {
          await apiRequest(endpointBase, {
            method: 'POST',
            token: idToken,
            body: { ...body, password: password || '123456' },
          });
          setMsg(
            `${
              roleTab === 'headteachers'
                ? 'Headteacher'
                : itRoleType === 'assistant'
                ? 'Assistant IT Officer'
                : 'Senior School IT Officer'
            } registered.`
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
      roleTab === 'headteachers'
        ? `/api/admin/headteachers/${id}/reset-password`
        : roleTab === 'it'
        ? `/api/admin/school-it/${id}/reset-password`
        : roleTab === 'debs'
        ? `/api/admin/debs-officers/${id}/reset-password`
        : roleTab === 'district_admins'
        ? `/api/admin/district-admins/${id}/reset-password`
        : `/api/admin/peo-officers/${id}/reset-password`;
    try {
      const res = await apiRequest<{ message: string }>(endpoint, {
        method: 'POST',
        token: idToken,
      });
      setMsg(res.message || 'Password reset to temporary code 123456.');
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
      roleTab === 'headteachers'
        ? `/api/admin/headteachers/${id}`
        : roleTab === 'it'
        ? `/api/admin/school-it/${id}`
        : roleTab === 'debs'
        ? `/api/admin/debs-officers/${id}`
        : roleTab === 'district_admins'
        ? `/api/admin/district-admins/${id}`
        : `/api/admin/peo-officers/${id}`;
    try {
      await apiRequest(endpoint, { method: 'DELETE', token: idToken });
      if (editingId === id) resetForm();
      setDeleteTarget(null);
      setMsg('Account deleted and active session revoked.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed.');
    }
  };

  const staffList = useMemo(() => {
    if (roleTab !== 'headteachers' && roleTab !== 'it') return [];
    const base = roleTab === 'headteachers' ? headteachers : officers;
    const q = query.trim().toLowerCase();
    return base.filter((u) => {
      if (filterSchoolId && String(u.schoolId) !== filterSchoolId) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        u.phoneNumber.toLowerCase().includes(q) ||
        u.schoolName.toLowerCase().includes(q)
      );
    });
  }, [roleTab, headteachers, officers, filterSchoolId, query]);

  const debsList = useMemo(() => {
    if (roleTab !== 'debs') return [];
    const q = query.trim().toLowerCase();
    return debsOfficers.filter((o) => {
      if (filterDistrict && o.district.toLowerCase() !== filterDistrict.toLowerCase()) return false;
      if (!q) return true;
      return (
        o.fullName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.district.toLowerCase().includes(q) ||
        (o.officeTitle || '').toLowerCase().includes(q)
      );
    });
  }, [roleTab, debsOfficers, filterDistrict, query]);

  const districtAdminList = useMemo(() => {
    if (roleTab !== 'district_admins') return [];
    const q = query.trim().toLowerCase();
    return districtAdmins.filter((o) => {
      if (filterDistrict && o.district.toLowerCase() !== filterDistrict.toLowerCase()) return false;
      if (!q) return true;
      return (
        o.fullName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.district.toLowerCase().includes(q) ||
        (o.officeTitle || '').toLowerCase().includes(q)
      );
    });
  }, [roleTab, districtAdmins, filterDistrict, query]);

  const peoList = useMemo(() => {
    if (roleTab !== 'peo') return [];
    const q = query.trim().toLowerCase();
    return peoOfficers.filter((o) => {
      if (filterProvince && o.province.toLowerCase() !== filterProvince.toLowerCase()) return false;
      if (!q) return true;
      return (
        o.fullName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.province.toLowerCase().includes(q) ||
        (o.officeTitle || '').toLowerCase().includes(q)
      );
    });
  }, [roleTab, peoOfficers, filterProvince, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Provincial, District &amp; School Leadership Accounts
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Provision and manage PEO Officers, District System Admins, DEBS Officers, Headteachers,
            and Senior &amp; Assistant School IT Officers.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1">
          <button
            type="button"
            onClick={() => switchRoleTab('peo')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              roleTab === 'peo' ? 'bg-[#1e3a8a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            PEO Officers ({peoOfficers.length})
          </button>
          <button
            type="button"
            onClick={() => switchRoleTab('district_admins')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              roleTab === 'district_admins'
                ? 'bg-[#1e3a8a] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            District System Admins ({districtAdmins.length})
          </button>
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
            Senior &amp; Assistant IT ({officers.length})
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
            {roleTab === 'peo' ? (
              <Landmark className="w-4 h-4 text-[#1e3a8a]" />
            ) : roleTab === 'district_admins' ? (
              <Shield className="w-4 h-4 text-[#1e3a8a]" />
            ) : roleTab === 'debs' ? (
              <Building2 className="w-4 h-4 text-[#1e3a8a]" />
            ) : (
              <UserPlus className="w-4 h-4 text-[#1e3a8a]" />
            )}
            <span>
              {editingId
                ? roleTab === 'headteachers'
                  ? 'Edit Headteacher'
                  : roleTab === 'it'
                  ? 'Edit School IT Officer'
                  : roleTab === 'debs'
                  ? 'Edit DEBS Officer'
                  : roleTab === 'district_admins'
                  ? 'Edit District System Admin'
                  : 'Edit PEO Officer'
                : roleTab === 'headteachers'
                ? 'Register Headteacher'
                : roleTab === 'it'
                ? 'Register School IT Officer'
                : roleTab === 'debs'
                ? 'Register DEBS Officer'
                : roleTab === 'district_admins'
                ? 'Register District System Admin'
                : 'Register PEO Officer'}
            </span>
          </h2>

          <form onSubmit={handleSubmit} className="space-y-3">
            {roleTab === 'headteachers' || roleTab === 'it' ? (
              <>
                <div>
                  <label htmlFor="ldr-school" className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned School
                  </label>
                  <select
                    id="ldr-school"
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
                    <label htmlFor="ldr-it-tier" className="block text-xs font-semibold text-slate-700 mb-1">
                      School IT Role Level
                    </label>
                    <select
                      id="ldr-it-tier"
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
            ) : roleTab === 'debs' || roleTab === 'district_admins' ? (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="ldr-dist" className="block text-xs font-semibold text-slate-700 mb-1">
                      Assigned District
                    </label>
                    <input
                      id="ldr-dist"
                      type="text"
                      required
                      list="edulin-districts-list"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      placeholder="e.g. Mansa"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <datalist id="edulin-districts-list">
                      {districts.map((d) => (
                        <option key={d} value={d} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label htmlFor="ldr-prov" className="block text-xs font-semibold text-slate-700 mb-1">
                      Province
                    </label>
                    <input
                      id="ldr-prov"
                      type="text"
                      list="edulin-provinces-list"
                      value={province}
                      onChange={(e) => setProvince(e.target.value)}
                      placeholder="Luapula"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="ldr-debs-title" className="block text-xs font-semibold text-slate-700 mb-1">
                    Office Title
                  </label>
                  <input
                    id="ldr-debs-title"
                    type="text"
                    required
                    value={officeTitle}
                    onChange={(e) => setOfficeTitle(e.target.value)}
                    placeholder={
                      roleTab === 'district_admins'
                        ? 'District System Administrator'
                        : 'District Education Board Secretary'
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="ldr-peo-prov" className="block text-xs font-semibold text-slate-700 mb-1">
                    Assigned Province
                  </label>
                  <input
                    id="ldr-peo-prov"
                    type="text"
                    required
                    list="edulin-provinces-list"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="e.g. Luapula"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                  <datalist id="edulin-provinces-list">
                    {provinces.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="ldr-peo-title" className="block text-xs font-semibold text-slate-700 mb-1">
                    Office Title
                  </label>
                  <input
                    id="ldr-peo-title"
                    type="text"
                    required
                    value={officeTitle}
                    onChange={(e) => setOfficeTitle(e.target.value)}
                    placeholder="Provincial Education Officer (PEO)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label htmlFor="ldr-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                id="ldr-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label htmlFor="ldr-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Email{' '}
                {roleTab === 'debs' || roleTab === 'peo' || roleTab === 'district_admins'
                  ? '(Required for Login)'
                  : ''}
              </label>
              <input
                id="ldr-email"
                type="email"
                required={roleTab === 'debs' || roleTab === 'peo' || roleTab === 'district_admins'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  roleTab === 'peo'
                    ? 'peo@province.edu.zm'
                    : roleTab === 'district_admins'
                    ? 'districtadmin@district.edu.zm'
                    : roleTab === 'debs'
                    ? 'debs@district.edu.zm'
                    : 'staff@school.edu.zm'
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="ldr-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone
                </label>
                <input
                  id="ldr-phone"
                  type="text"
                  required={
                    roleTab !== 'debs' && roleTab !== 'peo' && roleTab !== 'district_admins'
                  }
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="097..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              {roleTab !== 'debs' && roleTab !== 'peo' && roleTab !== 'district_admins' ? (
                <div>
                  <label htmlFor="ldr-gender" className="block text-xs font-semibold text-slate-700 mb-1">
                    Gender
                  </label>
                  <select
                    id="ldr-gender"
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
              <label htmlFor="ldr-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                {editingId
                  ? 'New Password (leave blank to keep current)'
                  : 'Initial Password (min 6 chars)'}
              </label>
              <PasswordInput
                id="ldr-pass"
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
                {editingId
                  ? 'Save Changes'
                  : roleTab === 'headteachers'
                  ? 'Create Headteacher'
                  : roleTab === 'it'
                  ? 'Create School IT Officer'
                  : roleTab === 'debs'
                  ? 'Create DEBS Officer'
                  : roleTab === 'district_admins'
                  ? 'Create District System Admin'
                  : 'Create PEO Officer'}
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

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900 text-sm">
              {roleTab === 'headteachers'
                ? `Registered Headteachers (${staffList.length})`
                : roleTab === 'it'
                ? `Senior & Assistant School IT (${staffList.length})`
                : roleTab === 'debs'
                ? `Registered DEBS Board Officers (${debsList.length})`
                : roleTab === 'district_admins'
                ? `Registered District System Admins (${districtAdminList.length})`
                : `Registered PEO Provincial Officers (${peoList.length})`}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {roleTab === 'headteachers' || roleTab === 'it' ? (
                <select
                  aria-label="Filter by School"
                  value={filterSchoolId}
                  onChange={(e) => setFilterSchoolId(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white max-w-[180px]"
                >
                  <option value="">All Schools</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.schoolName}
                    </option>
                  ))}
                </select>
              ) : roleTab === 'debs' || roleTab === 'district_admins' ? (
                <select
                  aria-label="Filter by District"
                  value={filterDistrict}
                  onChange={(e) => setFilterDistrict(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white max-w-[180px]"
                >
                  <option value="">Filter by District</option>
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label="Filter by Province"
                  value={filterProvince}
                  onChange={(e) => setFilterProvince(e.target.value)}
                  className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white max-w-[180px]"
                >
                  <option value="">Filter by Province</option>
                  {provinces.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              )}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search accounts"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name, email..."
                  className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-44"
                />
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {loading &&
              !headteachers.length &&
              !officers.length &&
              !debsOfficers.length &&
              !districtAdmins.length &&
              !peoOfficers.length && (
                <div className="p-8 text-center text-xs text-slate-500">
                  Loading leadership accounts...
                </div>
              )}

            {(roleTab === 'headteachers' || roleTab === 'it') &&
              staffList.map((u) => (
                <div key={u.id} className="p-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{u.fullName}</span>
                        {roleTab === 'it' && (
                          <span className="text-xs font-semibold text-[#1e3a8a]">
                            &middot; {u.roleLabel || (u.roleType === 'assistant' ? 'Assistant IT' : 'Senior School IT')}
                          </span>
                        )}
                        {(u.requiresReset === 1 ||
                          u.forcePasswordChange === 1 ||
                          u.mustChangePassword === 1) && (
                          <span className="text-xs font-semibold text-amber-700">
                            &middot; Reset Required
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {u.schoolName} &middot; {u.email || 'No email'} &middot; {u.phoneNumber}{' '}
                        &middot; {u.gender}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditStaff(u)}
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
                        Remove {deleteTarget.label}? Active sessions will end immediately.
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

            {roleTab === 'debs' &&
              debsList.map((o) => (
                <div key={o.id} className="p-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm">{o.fullName}</span>
                        <span className="text-xs font-semibold text-[#1e3a8a]">
                          &middot; {o.district}
                        </span>
                        {o.isActive === 0 && (
                          <span className="text-xs font-semibold text-red-700">&middot; Inactive</span>
                        )}
                        {o.requiresReset === 1 && (
                          <span className="text-xs font-semibold text-amber-700">
                            &middot; Reset Required
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {o.officeTitle} &middot; {o.email} &middot; {o.phoneNumber || 'No phone'}
                        {o.province ? ` · ${o.province} Province` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditDebs(o)}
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
                        onClick={() =>
                          setDeleteTarget({ id: o.id, label: `${o.fullName} (${o.district})` })
                        }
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
                        Remove DEBS officer {deleteTarget.label}?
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

            {roleTab === 'peo' &&
              peoList.map((o) => (
                <div key={o.id} className="p-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm">{o.fullName}</span>
                        <span className="text-xs font-semibold text-[#1e3a8a]">
                          &middot; {o.province} Province
                        </span>
                        {o.isActive === 0 && (
                          <span className="text-xs font-semibold text-red-700">&middot; Inactive</span>
                        )}
                        {o.requiresReset === 1 && (
                          <span className="text-xs font-semibold text-amber-700">
                            &middot; Reset Required
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {o.officeTitle} &middot; {o.email} &middot; {o.phoneNumber || 'No phone'}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditPeo(o)}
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
                        onClick={() =>
                          setDeleteTarget({ id: o.id, label: `${o.fullName} (${o.province})` })
                        }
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
                        Remove PEO officer {deleteTarget.label}?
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

            {roleTab === 'district_admins' &&
              districtAdminList.map((o) => (
                <div key={o.id} className="p-4 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm">{o.fullName}</span>
                        <span className="text-xs font-semibold text-[#1e3a8a]">
                          &middot; {o.district}
                        </span>
                        {o.isActive === 0 && (
                          <span className="text-xs font-semibold text-red-700">&middot; Inactive</span>
                        )}
                        {o.requiresReset === 1 && (
                          <span className="text-xs font-semibold text-amber-700">
                            &middot; Reset Required
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {o.officeTitle} &middot; {o.email} &middot; {o.phoneNumber || 'No phone'}
                        {o.province ? ` · ${o.province} Province` : ''}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditDistrictAdmin(o)}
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
                        onClick={() =>
                          setDeleteTarget({ id: o.id, label: `${o.fullName} (${o.district})` })
                        }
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
                        Remove District System Admin {deleteTarget.label}?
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

            {!loading &&
              (((roleTab === 'headteachers' || roleTab === 'it') && staffList.length === 0) ||
                (roleTab === 'debs' && debsList.length === 0) ||
                (roleTab === 'district_admins' && districtAdminList.length === 0) ||
                (roleTab === 'peo' && peoList.length === 0)) && (
                <div className="p-8 text-center text-xs text-slate-500">
                  No{' '}
                  {roleTab === 'headteachers'
                    ? 'headteacher'
                    : roleTab === 'it'
                    ? 'School IT'
                    : roleTab === 'debs'
                    ? 'DEBS officer'
                    : roleTab === 'district_admins'
                    ? 'District System Admin'
                    : 'PEO officer'}{' '}
                  accounts found.
                </div>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}
