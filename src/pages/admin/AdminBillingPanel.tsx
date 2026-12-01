import React, { useCallback, useEffect, useState } from 'react';
import { CreditCard, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PricingPlan } from '../../types/edulincore.ts';

interface AdminBillingPanelProps {
  onChanged: () => void;
}

interface SchoolOption {
  id: number;
  schoolName: string;
}

interface PaymentInvoiceItem {
  id: number;
  schoolId: number;
  billingPeriod: string;
  academicYear: string;
  termName: string | null;
  amountDue: number;
  amountPaid: number;
  paymentStatus: string;
  paymentDate: string | null;
  paymentMethod: string | null;
  paymentReference: string | null;
  notes: string | null;
}

export function AdminBillingPanel({ onChanged }: AdminBillingPanelProps) {
  const { idToken } = useAuth();
  const [subTab, setSubTab] = useState<'invoices' | 'plans'>('invoices');
  const [schools, setSchools] = useState<SchoolOption[]>([]);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [payments, setPayments] = useState<PaymentInvoiceItem[]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Plan form
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [planName, setPlanName] = useState('');
  const [planCode, setPlanCode] = useState('');
  const [planPrice, setPlanPrice] = useState('');
  const [planPeriod, setPlanPeriod] = useState('term');
  const [planDesc, setPlanDesc] = useState('');
  const [planActive, setPlanActive] = useState(true);

  // Invoice form
  const [editingInvId, setEditingInvId] = useState<number | null>(null);
  const [invSchoolId, setInvSchoolId] = useState('');
  const [invPeriod, setInvPeriod] = useState('Term 1');
  const [invYear, setInvYear] = useState('2026');
  const [invDue, setInvDue] = useState('');
  const [invPaid, setInvPaid] = useState('0');
  const [invStatus, setInvStatus] = useState('pending');
  const [invMethod, setInvMethod] = useState('Bank Transfer');
  const [invRef, setInvRef] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<{
    kind: 'invoice' | 'plan';
    id: number;
    label: string;
  } | null>(null);

  const load = useCallback(async () => {
    if (!idToken) return;
    setErr('');
    try {
      const res = await apiRequest<{
        schools: SchoolOption[];
        pricingPlans: PricingPlan[];
        payments: PaymentInvoiceItem[];
      }>('/api/admin/schools', { token: idToken });
      setSchools(res.schools || []);
      setPlans(res.pricingPlans || []);
      setPayments(res.payments || []);
      if (res.schools?.length) {
        setInvSchoolId((prev) => prev || String(res.schools[0].id));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to load billing data.');
    }
  }, [idToken]);

  useEffect(() => {
    load();
  }, [load]);

  const resetPlanForm = () => {
    setEditingPlanId(null);
    setPlanName('');
    setPlanCode('');
    setPlanPrice('');
    setPlanPeriod('term');
    setPlanDesc('');
    setPlanActive(true);
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      const payload = {
        planName,
        planCode,
        price: Number(planPrice),
        billingPeriod: planPeriod,
        description: planDesc,
        isActive: planActive,
      };
      if (editingPlanId) {
        await apiRequest(`/api/admin/pricing-plans/${editingPlanId}`, {
          method: 'PUT',
          token: idToken,
          body: payload,
        });
        setMsg('Pricing plan updated.');
      } else {
        await apiRequest('/api/admin/pricing-plans', {
          method: 'POST',
          token: idToken,
          body: payload,
        });
        setMsg('Pricing plan created.');
      }
      resetPlanForm();
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save plan.');
    }
  };

  const deletePlan = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/pricing-plans/${id}`, { method: 'DELETE', token: idToken });
      setConfirmDelete(null);
      setMsg('Pricing plan deleted.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to delete plan.');
    }
  };

  const resetInvoiceForm = () => {
    setEditingInvId(null);
    setInvPeriod('Term 1');
    setInvYear('2026');
    setInvDue('');
    setInvPaid('0');
    setInvStatus('pending');
    setInvMethod('Bank Transfer');
    setInvRef('');
  };

  const saveInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      if (editingInvId) {
        await apiRequest(`/api/admin/payments/${editingInvId}`, {
          method: 'PUT',
          token: idToken,
          body: {
            amountDue: Number(invDue),
            amountPaid: Number(invPaid || 0),
            paymentStatus: invStatus,
            paymentMethod: invMethod,
            paymentReference: invRef,
            paymentDate: Number(invPaid) > 0 ? new Date().toISOString().slice(0, 10) : '',
          },
        });
        setMsg('Invoice updated.');
      } else {
        await apiRequest('/api/admin/payments', {
          method: 'POST',
          token: idToken,
          body: {
            schoolId: Number(invSchoolId),
            billingPeriod: invPeriod,
            academicYear: invYear,
            termName: invPeriod,
            amountDue: Number(invDue),
            amountPaid: Number(invPaid || 0),
            paymentStatus: invStatus,
            paymentMethod: invMethod,
            paymentReference: invRef,
            paymentDate: Number(invPaid) > 0 ? new Date().toISOString().slice(0, 10) : '',
          },
        });
        setMsg('Invoice record saved.');
      }
      resetInvoiceForm();
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to save invoice.');
    }
  };

  const deleteInvoice = async (id: number) => {
    setMsg('');
    setErr('');
    try {
      await apiRequest(`/api/admin/payments/${id}`, { method: 'DELETE', token: idToken });
      if (editingInvId === id) resetInvoiceForm();
      setConfirmDelete(null);
      setMsg('Invoice removed.');
      await load();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to remove invoice.');
    }
  };

  const schoolNameMap = new Map(schools.map((s) => [s.id, s.schoolName]));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e3a8a]">
            Institutional Billing &amp; Pricing Plans
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure subscription tiers and issue, update, or settle institutional termly invoices.
          </p>
        </div>

        <div className="flex gap-1 bg-white border border-slate-200 rounded-lg p-1">
          <button
            type="button"
            onClick={() => setSubTab('invoices')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'invoices'
                ? 'bg-[#1e3a8a] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Invoices Ledger ({payments.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('plans')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === 'plans'
                ? 'bg-[#1e3a8a] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Pricing Plans ({plans.length})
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
      {confirmDelete && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-red-800">
            Delete {confirmDelete.kind} &ldquo;{confirmDelete.label}&rdquo;?
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                confirmDelete.kind === 'invoice'
                  ? deleteInvoice(confirmDelete.id)
                  : deletePlan(confirmDelete.id)
              }
              className="px-3 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer"
            >
              Confirm Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(null)}
              className="px-2.5 py-1 rounded border border-red-300 text-red-800 font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {subTab === 'invoices' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
              <CreditCard className="w-4 h-4 text-[#1e3a8a]" />
              <span>{editingInvId ? 'Update Invoice Record' : 'Issue School Invoice'}</span>
            </h2>
            <form onSubmit={saveInvoice} className="space-y-3">
              {!editingInvId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">School</label>
                  <select
                    required
                    value={invSchoolId}
                    onChange={(e) => setInvSchoolId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.schoolName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Period</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingInvId)}
                    value={invPeriod}
                    onChange={(e) => setInvPeriod(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Year</label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingInvId)}
                    value={invYear}
                    onChange={(e) => setInvYear(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm disabled:bg-slate-50"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Amount Due (ZMW)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={invDue}
                    onChange={(e) => setInvDue(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Paid (ZMW)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={invPaid}
                    onChange={(e) => setInvPaid(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={invStatus}
                    onChange={(e) => setInvStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="partial">Partial</option>
                    <option value="paid">Paid</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Method</label>
                  <input
                    type="text"
                    value={invMethod}
                    onChange={(e) => setInvMethod(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reference
                </label>
                <input
                  type="text"
                  value={invRef}
                  onChange={(e) => setInvRef(e.target.value)}
                  placeholder="Optional payment ref"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
                >
                  {editingInvId ? 'Save Invoice Update' : 'Save Invoice Record'}
                </button>
                {editingInvId && (
                  <button
                    type="button"
                    onClick={resetInvoiceForm}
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
              Institutional Billing Ledger ({payments.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">School</th>
                    <th className="px-4 py-2.5">Period</th>
                    <th className="px-4 py-2.5">Due</th>
                    <th className="px-4 py-2.5">Paid</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">
                        {schoolNameMap.get(p.schoolId) || `School #${p.schoolId}`}
                      </td>
                      <td className="px-4 py-2.5">
                        {p.billingPeriod} ({p.academicYear})
                      </td>
                      <td className="px-4 py-2.5">ZMW {p.amountDue.toLocaleString()}</td>
                      <td className="px-4 py-2.5 text-emerald-700 font-semibold">
                        ZMW {p.amountPaid.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`text-xs font-bold capitalize ${
                            p.paymentStatus === 'paid'
                              ? 'text-emerald-700'
                              : p.paymentStatus === 'partial'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          &bull; {p.paymentStatus}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInvId(p.id);
                              setInvSchoolId(String(p.schoolId));
                              setInvPeriod(p.billingPeriod);
                              setInvYear(p.academicYear);
                              setInvDue(String(p.amountDue));
                              setInvPaid(String(p.amountPaid));
                              setInvStatus(p.paymentStatus);
                              setInvMethod(p.paymentMethod || 'Bank Transfer');
                              setInvRef(p.paymentReference || '');
                            }}
                            className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            title="Edit invoice"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                kind: 'invoice',
                                id: p.id,
                                label: `${schoolNameMap.get(p.schoolId) || 'School'} · ${p.billingPeriod} ${p.academicYear}`,
                              })
                            }
                            className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete invoice"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {payments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                        No invoices recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs h-fit">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Plus className="w-4 h-4 text-[#1e3a8a]" />
              <span>{editingPlanId ? 'Edit Pricing Plan' : 'Create Pricing Plan'}</span>
            </h2>
            <form onSubmit={savePlan} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Plan Name
                </label>
                <input
                  type="text"
                  required
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  placeholder="e.g. Combined Institution Termly"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Code</label>
                  <input
                    type="text"
                    required
                    value={planCode}
                    onChange={(e) => setPlanCode(e.target.value)}
                    placeholder="COMB-TERM"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (ZMW)
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={planPrice}
                    onChange={(e) => setPlanPrice(e.target.value)}
                    placeholder="950"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Billing Period
                </label>
                <select
                  value={planPeriod}
                  onChange={(e) => setPlanPeriod(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="term">Per Term</option>
                  <option value="annual">Annual</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={planDesc}
                  onChange={(e) => setPlanDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              {editingPlanId && (
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={planActive}
                    onChange={(e) => setPlanActive(e.target.checked)}
                  />
                  <span>Plan active for public &amp; new registrations</span>
                </label>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
                >
                  {editingPlanId ? 'Save Plan' : 'Create Plan'}
                </button>
                {editingPlanId && (
                  <button
                    type="button"
                    onClick={resetPlanForm}
                    className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {plans.map((p) => (
              <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold uppercase text-blue-600">
                      {p.planCode} {p.isActive === 0 ? '· INACTIVE' : ''}
                    </div>
                    <div className="font-bold text-slate-900 mt-0.5">{p.planName}</div>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlanId(p.id);
                        setPlanName(p.planName);
                        setPlanCode(p.planCode);
                        setPlanPrice(String(p.price));
                        setPlanPeriod(p.billingPeriod);
                        setPlanDesc(p.description || '');
                        setPlanActive(p.isActive === 1);
                      }}
                      className="p-1.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                      title="Edit plan"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDelete({ kind: 'plan', id: p.id, label: p.planName })
                      }
                      className="p-1.5 rounded border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Delete plan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-2xl font-extrabold text-[#1e3a8a] mt-2 tabular-nums">
                  ZMW {p.price.toLocaleString()}{' '}
                  <span className="text-xs font-normal text-slate-500">/ {p.billingPeriod}</span>
                </div>
                {p.description && <p className="text-xs text-slate-600 mt-2">{p.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
