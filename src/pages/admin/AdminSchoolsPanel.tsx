import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Building2,
  CheckCircle2,
  PauseCircle,
  Pencil,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { ProvinceDistrictSelect } from '../../components/ProvinceDistrictSelect.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PricingPlan } from '../../types/edulincore.ts';

interface AdminSchoolsPanelProps {
  onChanged: () => void;
}

export interface AdminSchoolItem {
  id: number;
  schoolName: string;
  schoolCode: string | null;
  schoolLevel: string;
  pricingPlanId: number | null;
  pricingPlan: PricingPlan | null;
  district: string | null;
  province: string | null;
  isSuspended: number;
  isDeleted: number;
  suspensionReason: string | null;
  complianceStatus: string;
  complianceNotes: string | null;
  lastCheckedAt: string | null;
  amountDue: number;
  amountPaid: number;
  paymentCount: number;
  pendingSubmissions: number;
  headteachersCount: number;
  schoolItCount: number;
  teachersCount: number;
  studentsCount: number;
}

export function AdminSchoolsPanel({ onChanged }: AdminSchoolsPanelProps) {
  const { idToken } = useAuth();
  const [schools, setSchools] = useState<AdminSchoolItem[]>([]);
  const [archivedSchools, setArchivedSchools] = useState<AdminSchoolItem[]>([]);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [viewFilter, setViewFilter] = useState<'all' | 'active' | 'suspended' | 'archived'>('all');
  const [query, setQuery] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // School form
  const [editingId, setEditingId] = useState<number | null>(null);
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolLevel, setSchoolLevel] = useState('secondary');
  const [pricingPlanId, setPricingPlanId] = useState('');
  const [district, setDistrict] = useState('');
  const [province, setProvince] = useState('');
  const [complianceStatus, setComplianceStatus] = useState('compliant');
  const [complianceNotes, setComplianceNotes] = useState('');

  // Inline action prompts (no window.confirm / window.alert)
  const [suspendTarget, setSuspendTarget] = useState<number | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<{
    id: number;
    mode: 'remove' | 'permanent';
  } | null>(null);

  const load = useCallback(async () => {
    if (!idToken) return;
    setErr('');
    try {
      const res = await apiRequest<{
        schools: AdminSchoolItem[];
        archivedSchools: AdminSchoolItem[];
        pricingPlans: PricingPlan[];
      }>('/api/admin/schools', { token: idToken });
      setSchools(res.schools || []);
      setArchivedSchools(res.archivedSchools || []);
      setPlans(res.pricingPlans || []);
      if (res.pricingPlans?.length) {
        setPricingPlanId((prev) => prev || String(res.pricingPlans[0].id));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load schools.');
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const resetSchoolForm = () => {
    setEditingId(null);
    setSchoolName('');
    setSchoolCode('');
    setSchoolLevel('secondary');
    setDistrict('');
    setProvince('');
    setComplianceStatus('compliant');
    setComplianceNotes('');
    if (plans.length) setPricingPlanId(String(plans[0].id));
  };

  const saveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const payload = {
        schoolName,
        schoolCode,
        schoolLevel,
        pricingPlanId: Number(pricingPlanId),
        district,
        province,
        complianceStatus,
        complianceNotes,
      };
      if (editingId) {
        await apiRequest(`/api/admin/schools/${editingId}`, {
          method: 'PUT',
          token: idToken,
          body: payload,
        });
        setMsg(`Updated ${schoolName}.`);
      } else {
        await apiRequest('/api/admin/schools', {
          method: 'POST',
          token: idToken,
          body: payload,
        });
        setMsg(`Registered ${schoolName}.`);
      }
      resetSchoolForm();
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to save school.');
    }
  };

  const confirmSuspend = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/schools/${id}/suspend`, {
        method: 'POST',
        token: idToken,
        body: { reason: suspendReason || 'Non-compliance / Administrative suspension' },
      });
      setSuspendTarget(null);
      setSuspendReason('');
      setMsg('School suspended and all active user sessions revoked.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Suspend failed.');
    }
  };

  const activateSchool = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/schools/${id}/activate`, {
        method: 'POST',
        token: idToken,
      });
      setMsg('School reactivated and marked compliant.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Activation failed.');
    }
  };

  const restoreSchool = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/schools/${id}/restore`, {
        method: 'POST',
        token: idToken,
      });
      setMsg('School restored to active registry.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Restore failed.');
    }
  };

  const executeDelete = async (id: number, mode: 'remove' | 'permanent') => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/schools/${id}?mode=${mode}`, {
        method: 'DELETE',
        token: idToken,
      });
      setDeleteConfirm(null);
      if (editingId === id) resetSchoolForm();
      setMsg(
        mode === 'permanent'
          ? 'School permanently deleted from the database.'
          : 'School removed to archive and all sessions revoked.'
      );
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Delete failed.');
    }
  };

  const displayedSchools = useMemo(() => {
    const base =
      viewFilter === 'archived'
        ? archivedSchools
        : viewFilter === 'active'
        ? schools.filter((s) => s.isSuspended === 0)
        : viewFilter === 'suspended'
        ? schools.filter((s) => s.isSuspended === 1)
        : schools;

    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        s.schoolName.toLowerCase().includes(q) ||
        (s.schoolCode || '').toLowerCase().includes(q) ||
        (s.district || '').toLowerCase().includes(q) ||
        (s.province || '').toLowerCase().includes(q)
    );
  }, [schools, archivedSchools, viewFilter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">Partner Schools Registry</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Register institutions by Province, District &amp; unique School Center Code (schools with
            identical names are cleanly distinguished by Center Code and District).
          </p>
        </div>

        <div className="flex flex-wrap gap-1 bg-white border border-slate-200 rounded-lg p-1">
          {(
            [
              { id: 'all', label: `All Live (${schools.length})` },
              {
                id: 'active',
                label: `Active (${schools.filter((s) => s.isSuspended === 0).length})`,
              },
              {
                id: 'suspended',
                label: `Suspended (${schools.filter((s) => s.isSuspended === 1).length})`,
              },
              { id: 'archived', label: `Removed (${archivedSchools.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setViewFilter(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                viewFilter === t.id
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Add / Edit School Form */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
            <Building2 className="w-4 h-4 text-[#1e3a8a]" />
            <span>{editingId ? 'Edit School Profile' : 'Register New School'}</span>
          </h2>
          <form onSubmit={saveSchool} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                School Name <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Mansa Secondary School"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  School Center Code <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                  placeholder="e.g. ECZ-1042"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Level</label>
                <select
                  value={schoolLevel}
                  onChange={(e) => setSchoolLevel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="primary">Primary (Grades 1–7)</option>
                  <option value="secondary">Secondary (Form 1–6 / Grade 10–12)</option>
                  <option value="both">Combined (Primary &amp; Secondary)</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pricing Plan
              </label>
              <select
                required
                value={pricingPlanId}
                onChange={(e) => setPricingPlanId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.planName} (ZMW {p.price})
                  </option>
                ))}
              </select>
            </div>
            <ProvinceDistrictSelect
              province={province}
              onProvinceChange={setProvince}
              district={district}
              onDistrictChange={setDistrict}
              required
              provinceLabel="Province"
              districtLabel="District"
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Compliance Status
              </label>
              <select
                value={complianceStatus}
                onChange={(e) => setComplianceStatus(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="compliant">Compliant</option>
                <option value="warning">Warning / Needs Review</option>
                <option value="non_compliant">Non-Compliant</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Compliance / Admin Notes
              </label>
              <input
                type="text"
                value={complianceNotes}
                onChange={(e) => setComplianceNotes(e.target.value)}
                placeholder="Optional inspection note"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Register School'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetSchoolForm}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Schools List */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="font-bold text-slate-900 text-sm">
              {viewFilter === 'archived'
                ? `Removed / Archived Institutions (${displayedSchools.length})`
                : `Registered Institutions (${displayedSchools.length})`}
            </span>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search school, center code, district..."
                className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs w-60"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {displayedSchools.map((s) => {
              const balance = Math.max(0, s.amountDue - s.amountPaid);
              return (
                <div key={s.id} className="p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{s.schoolName}</span>
                        {s.isDeleted === 1 ? (
                          <span className="text-xs font-semibold text-slate-500">
                            &middot; Removed
                          </span>
                        ) : s.isSuspended === 1 ? (
                          <span className="text-xs font-bold text-red-700">
                            &middot; Suspended
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-700">
                            &middot; Active
                          </span>
                        )}
                        {s.complianceStatus === 'non_compliant' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                            <ShieldAlert className="w-3.5 h-3.5" />
                            <span>Non-Compliant</span>
                          </span>
                        )}
                        {s.complianceStatus === 'warning' && (
                          <span className="text-xs font-semibold text-amber-700">
                            &middot; Review Needed
                          </span>
                        )}
                      </div>

                      <div className="text-xs text-slate-600 mt-1 tabular-nums">
                        Center Code:{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {s.schoolCode || 'Unassigned'}
                        </span>{' '}
                        &middot;{' '}
                        <span className="capitalize">{s.schoolLevel === 'both' ? 'Combined' : s.schoolLevel}</span>{' '}
                        &middot;{' '}
                        {s.district ? `${s.district} District` : 'District unset'}
                        {s.province ? `, ${s.province} Province` : ''}
                      </div>
                      <div className="text-xs text-slate-600 mt-1 tabular-nums">
                        Plan: <span className="font-semibold">{s.pricingPlan?.planName || 'None'}</span>{' '}
                        &middot; Staff: {s.headteachersCount} HT / {s.schoolItCount} IT /{' '}
                        {s.teachersCount} Teachers &middot; Students: {s.studentsCount} &middot;
                        Balance:{' '}
                        <span
                          className={`font-semibold ${
                            balance > 0 ? 'text-red-600' : 'text-emerald-700'
                          }`}
                        >
                          ZMW {balance.toLocaleString()}
                        </span>
                      </div>
                      {(s.suspensionReason || s.complianceNotes) && (
                        <div className="text-[11px] text-slate-500 mt-1">
                          Note: {s.suspensionReason || s.complianceNotes}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {s.isDeleted === 0 ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(s.id);
                              setSchoolName(s.schoolName);
                              setSchoolCode(s.schoolCode || '');
                              setSchoolLevel(s.schoolLevel);
                              setPricingPlanId(String(s.pricingPlanId || plans[0]?.id || ''));
                              setDistrict(s.district || '');
                              setProvince(s.province || '');
                              setComplianceStatus(s.complianceStatus || 'compliant');
                              setComplianceNotes(s.complianceNotes || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Edit</span>
                          </button>

                          {s.isSuspended === 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setSuspendTarget(suspendTarget === s.id ? null : s.id)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                            >
                              <PauseCircle className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => activateSchool(s.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Activate</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setDeleteConfirm({ id: s.id, mode: 'remove' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm({ id: s.id, mode: 'permanent' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => restoreSchool(s.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm({ id: s.id, mode: 'permanent' })}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete Permanently</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {suspendTarget === s.id && (
                    <div className="flex flex-wrap items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      <input
                        type="text"
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        placeholder="Reason for suspension (e.g. Non-compliant billing / missing leadership)"
                        className="flex-1 min-w-[200px] px-2.5 py-1.5 border border-amber-300 rounded text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => confirmSuspend(s.id)}
                        className="px-3 py-1.5 rounded bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Suspend
                      </button>
                      <button
                        type="button"
                        onClick={() => setSuspendTarget(null)}
                        className="px-2.5 py-1.5 rounded border border-amber-300 text-xs font-semibold text-amber-900 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  {deleteConfirm?.id === s.id && (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs">
                      <span className="font-semibold text-red-800">
                        {deleteConfirm.mode === 'permanent'
                          ? `Permanently delete ${s.schoolName} and ALL its students, marks, and staff? This cannot be undone.`
                          : `Remove ${s.schoolName} from active institutions and revoke all portal sessions?`}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => executeDelete(s.id, deleteConfirm.mode)}
                          className="px-3 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
                        >
                          {deleteConfirm.mode === 'permanent'
                            ? 'Confirm Permanent Delete'
                            : 'Confirm Remove'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirm(null)}
                          className="px-2.5 py-1 rounded border border-red-300 text-red-800 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {displayedSchools.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">
                No institutions match the selected filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
