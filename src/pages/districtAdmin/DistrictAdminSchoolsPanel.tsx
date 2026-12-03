import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Building2, CheckCircle2, PauseCircle, Pencil, PlusCircle, Search } from 'lucide-react';
import { AlertBanner } from '../../components/MotionPrimitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PricingPlan } from '../../types/edulincore.ts';

interface DistrictSchoolItem {
  id: number;
  schoolName: string;
  schoolCode: string | null;
  schoolLevel: string;
  pricingPlanId: number | null;
  district: string | null;
  province: string | null;
  isSuspended: number;
  suspensionReason: string | null;
  complianceStatus: string;
  complianceNotes: string | null;
  pricingPlan: PricingPlan | null;
  headteachersCount: number;
  schoolItCount: number;
  teachersCount: number;
  studentsCount: number;
}

interface DistrictAdminSchoolsPanelProps {
  onChanged: () => void;
}

export function DistrictAdminSchoolsPanel({ onChanged }: DistrictAdminSchoolsPanelProps) {
  const { idToken } = useAuth();
  const [district, setDistrict] = useState('');
  const [schools, setSchools] = useState<DistrictSchoolItem[]>([]);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Form State
  const [editingId, setEditingId] = useState<number | null>(null);
  const [schoolName, setSchoolName] = useState('');
  const [schoolCode, setSchoolCode] = useState('');
  const [schoolLevel, setSchoolLevel] = useState<'primary' | 'secondary' | 'combined'>('secondary');
  const [pricingPlanId, setPricingPlanId] = useState('');
  const [complianceStatus, setComplianceStatus] = useState<'compliant' | 'warning' | 'non_compliant'>(
    'compliant'
  );
  const [complianceNotes, setComplianceNotes] = useState('');

  const [suspendTarget, setSuspendTarget] = useState<DistrictSchoolItem | null>(null);
  const [suspendReason, setSuspendReason] = useState('');

  const load = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    setErr('');
    try {
      const res = await apiRequest<{
        district: string;
        schools: DistrictSchoolItem[];
        pricingPlans: PricingPlan[];
      }>('/api/district-admin/schools', { token: idToken });
      setDistrict(res.district);
      setSchools(res.schools || []);
      setPlans(res.pricingPlans || []);
      if (res.pricingPlans?.length) {
        setPricingPlanId((prev) => prev || String(res.pricingPlans[0].id));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load district schools.');
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setEditingId(null);
    setSchoolName('');
    setSchoolCode('');
    setSchoolLevel('secondary');
    if (plans.length) setPricingPlanId(String(plans[0].id));
    setComplianceStatus('compliant');
    setComplianceNotes('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const body = {
        schoolName,
        schoolCode,
        schoolLevel,
        pricingPlanId: Number(pricingPlanId),
        complianceStatus,
        complianceNotes,
      };
      if (editingId) {
        await apiRequest(`/api/district-admin/schools/${editingId}`, {
          method: 'PUT',
          token: idToken,
          body,
        });
        setMsg(`Updated ${schoolName} in ${district} District.`);
      } else {
        await apiRequest('/api/district-admin/schools', {
          method: 'POST',
          token: idToken,
          body,
        });
        setMsg(`Registered ${schoolName} under ${district} District.`);
      }
      resetForm();
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save school.');
    }
  };

  const handleSuspend = async (school: DistrictSchoolItem) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/district-admin/schools/${school.id}/suspend`, {
        method: 'POST',
        token: idToken,
        body: { reason: suspendReason.trim() || 'Administrative suspension by District Admin' },
      });
      setSuspendTarget(null);
      setSuspendReason('');
      setMsg(`${school.schoolName} suspended and active sessions revoked.`);
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Suspend failed.');
    }
  };

  const handleActivate = async (school: DistrictSchoolItem) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/district-admin/schools/${school.id}/activate`, {
        method: 'POST',
        token: idToken,
      });
      setMsg(`${school.schoolName} activated.`);
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Activation failed.');
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schools.filter((s) => {
      if (statusFilter === 'active' && s.isSuspended === 1) return false;
      if (statusFilter === 'suspended' && s.isSuspended === 0) return false;
      if (!q) return true;
      return (
        s.schoolName.toLowerCase().includes(q) ||
        (s.schoolCode || '').toLowerCase().includes(q) ||
        s.schoolLevel.toLowerCase().includes(q)
      );
    });
  }, [schools, query, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            {district ? `${district} District Schools` : 'District Schools'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Register, update, suspend, or reactivate schools strictly inside your assigned district.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1 text-xs">
            {(['all', 'active', 'suspended'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded font-semibold capitalize cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-[#1e3a8a] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search district school..."
              className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white w-48"
            />
          </div>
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
            <PlusCircle className="w-4 h-4 text-[#1e3a8a]" />
            <span>{editingId ? 'Edit District School' : 'Register District School'}</span>
          </h2>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <label htmlFor="da-school-name" className="block text-xs font-semibold text-slate-700 mb-1">
                School Name
              </label>
              <input
                id="da-school-name"
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="e.g. Senama Secondary School"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="da-school-code" className="block text-xs font-semibold text-slate-700 mb-1">
                  School Center Code <span className="text-red-600">*</span>
                </label>
                <input
                  id="da-school-code"
                  type="text"
                  required
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                  placeholder="e.g. ECZ-502"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono uppercase"
                />
              </div>
              <div>
                <label htmlFor="da-school-level" className="block text-xs font-semibold text-slate-700 mb-1">
                  School Level
                </label>
                <select
                  id="da-school-level"
                  value={schoolLevel}
                  onChange={(e) =>
                    setSchoolLevel(e.target.value as 'primary' | 'secondary' | 'combined')
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="primary">Primary (Grades 1–7)</option>
                  <option value="secondary">Secondary (Form 1–6 / Grade 10–12)</option>
                  <option value="combined">Combined (Primary &amp; Secondary)</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="da-school-plan" className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned License Tier
              </label>
              <select
                id="da-school-plan"
                required
                value={pricingPlanId}
                onChange={(e) => setPricingPlanId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.planName} (ZMW {p.price}/{p.billingPeriod})
                  </option>
                ))}
              </select>
            </div>

            {editingId && (
              <div>
                <label htmlFor="da-school-comp" className="block text-xs font-semibold text-slate-700 mb-1">
                  Readiness Status
                </label>
                <select
                  id="da-school-comp"
                  value={complianceStatus}
                  onChange={(e) =>
                    setComplianceStatus(
                      e.target.value as 'compliant' | 'warning' | 'non_compliant'
                    )
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="compliant">Compliant / Ready</option>
                  <option value="warning">Warning / Needs Attention</option>
                  <option value="non_compliant">Non-Compliant</option>
                </select>
              </div>
            )}

            <div>
              <label htmlFor="da-school-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                Notes (Optional)
              </label>
              <input
                id="da-school-notes"
                type="text"
                value={complianceNotes}
                onChange={(e) => setComplianceNotes(e.target.value)}
                placeholder="Onboarding or setup status note"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer whitespace-nowrap"
              >
                {editingId ? 'Save Changes' : 'Register School'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <span className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#1e3a8a]" />
              <span>Registered Schools ({filtered.length})</span>
            </span>
            <span className="text-xs text-slate-500">{district} District Scope</span>
          </div>

          <div className="divide-y divide-slate-100">
            {loading && schools.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">
                Loading schools in {district || 'your district'}...
              </div>
            )}
            {!loading && filtered.length === 0 && (
              <div className="p-8 text-center text-xs text-slate-500">
                No district schools match your current filter.
              </div>
            )}
            {filtered.map((s) => (
              <div key={s.id} className="p-4 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 text-sm">{s.schoolName}</div>
                    <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      <span className="capitalize">{s.schoolLevel}</span>
                      {' · '}
                      Code {s.schoolCode || '—'}
                      {' · '}
                      {s.pricingPlan ? s.pricingPlan.planName : 'No plan'}
                      {' · '}
                      <span
                        className={
                          s.isSuspended === 1
                            ? 'text-red-700 font-semibold'
                            : s.complianceStatus === 'non_compliant'
                            ? 'text-amber-700 font-semibold'
                            : 'text-emerald-700 font-semibold'
                        }
                      >
                        {s.isSuspended === 1
                          ? 'Suspended'
                          : s.complianceStatus === 'non_compliant'
                          ? 'Needs Attention'
                          : s.complianceStatus === 'warning'
                          ? 'Warning'
                          : 'Active'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      Headteachers: {s.headteachersCount} · School IT: {s.schoolItCount} · Teachers:{' '}
                      {s.teachersCount} · Students: {s.studentsCount}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(s.id);
                        setSchoolName(s.schoolName);
                        setSchoolCode(s.schoolCode || '');
                        setSchoolLevel(
                          s.schoolLevel === 'primary'
                            ? 'primary'
                            : s.schoolLevel === 'combined' || s.schoolLevel === 'both'
                            ? 'combined'
                            : 'secondary'
                        );
                        setPricingPlanId(s.pricingPlanId ? String(s.pricingPlanId) : plans[0] ? String(plans[0].id) : '');
                        setComplianceStatus(
                          s.complianceStatus === 'non_compliant'
                            ? 'non_compliant'
                            : s.complianceStatus === 'warning'
                            ? 'warning'
                            : 'compliant'
                        );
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
                        onClick={() => {
                          setSuspendTarget(s);
                          setSuspendReason('');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-amber-300 text-xs font-semibold text-amber-800 hover:bg-amber-50 cursor-pointer"
                      >
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>Suspend</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleActivate(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Activate</span>
                      </button>
                    )}
                  </div>
                </div>

                {suspendTarget?.id === s.id && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex flex-wrap items-center gap-2 text-xs">
                    <input
                      type="text"
                      value={suspendReason}
                      onChange={(e) => setSuspendReason(e.target.value)}
                      placeholder="Reason for district suspension..."
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 border border-amber-300 rounded bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleSuspend(s)}
                      className="px-3 py-1.5 rounded bg-amber-700 text-white font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Confirm Suspend
                    </button>
                    <button
                      type="button"
                      onClick={() => setSuspendTarget(null)}
                      className="px-2.5 py-1.5 rounded border border-amber-300 text-amber-900 font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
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
