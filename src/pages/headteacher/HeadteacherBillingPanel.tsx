import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PricingPlan } from '../../types/edulincore.ts';

export interface BillingInvoice {
  id: number;
  billingPeriod: string;
  academicYear: string;
  amountDue: number;
  amountPaid: number;
  paymentStatus: string;
  paymentDate: string | null;
  paymentReference: string | null;
}

export interface PaymentSubmissionItem {
  id: number;
  amount: number;
  transactionReference: string;
  paymentDate: string | null;
  verificationStatus: string;
  verificationNotes: string | null;
}

interface HeadteacherBillingPanelProps {
  isDemo?: boolean;
  pricingPlan: PricingPlan | null;
  billing: {
    totalDue: number;
    totalPaid: number;
    balance: number;
    paymentPercentage: number;
    paymentStatus: string;
  };
  recentPayments: BillingInvoice[];
  paymentSubmissions: PaymentSubmissionItem[];
  onRefresh: () => Promise<void>;
}

export function HeadteacherBillingPanel({
  isDemo = false,
  pricingPlan,
  billing,
  recentPayments,
  paymentSubmissions,
  onRefresh,
}: HeadteacherBillingPanelProps) {
  const { idToken } = useAuth();
  const [amount, setAmount] = useState('');
  const [txRef, setTxRef] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceId, setInvoiceId] = useState('');
  const [notes, setNotes] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErr('Please enter a valid positive payment amount.');
      return;
    }
    setSubmitting(true);
    try {
      await apiRequest('/api/headteacher/payment-submissions', {
        method: 'POST',
        token: idToken,
        body: {
          amount: parsedAmount,
          transactionReference: txRef,
          paymentDate,
          schoolPaymentId: invoiceId ? Number(invoiceId) : null,
          paymentMessage: notes,
        },
      });
      setMsg('Payment submission sent to EduLinCore Administration for verification.');
      setAmount('');
      setTxRef('');
      setNotes('');
      await onRefresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Payment submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#1e3a8a]">Subscription &amp; Billing</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Track institutional invoices, settlement progress, and submit payment proofs for
          verification.
        </p>
      </div>

      {err && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {err}
        </div>
      )}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Assigned Plan</div>
          <div className="text-base font-extrabold text-[#1e3a8a] mt-1">
            {pricingPlan?.planName || 'Not Assigned'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {pricingPlan ? `ZMW ${pricingPlan.price.toLocaleString()} / ${pricingPlan.billingPeriod}` : 'Contact Admin'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total Billed</div>
          <div className="text-2xl font-extrabold text-slate-900 tabular-nums mt-1">
            ZMW {billing.totalDue.toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total Paid</div>
          <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
            ZMW {billing.totalPaid.toLocaleString()}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Outstanding Balance</div>
          <div className="text-2xl font-extrabold text-red-600 tabular-nums mt-1">
            ZMW {billing.balance.toLocaleString()}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Status: {billing.paymentStatus}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div>
            <h2 className="text-base font-extrabold text-[#1e3a8a]">Invoices &amp; History</h2>
            <p className="text-xs text-slate-500">Official EduLinCore platform billing ledger</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse tabular-nums">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase">
                  <th className="text-left px-3 py-2">Period</th>
                  <th className="text-right px-3 py-2">Due</th>
                  <th className="text-right px-3 py-2">Paid</th>
                  <th className="text-left px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id} className="border-b border-slate-100">
                    <td className="px-3 py-2.5 font-semibold">
                      {p.billingPeriod} ({p.academicYear})
                    </td>
                    <td className="px-3 py-2.5 text-right">ZMW {p.amountDue.toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-right text-emerald-700">
                      ZMW {p.amountPaid.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 capitalize font-semibold">{p.paymentStatus}</td>
                  </tr>
                ))}
                {recentPayments.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                      No invoices issued yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800 mb-2">Submitted Verifications</h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {paymentSubmissions.map((s) => (
                <div key={s.id} className="p-3 text-xs flex justify-between items-center gap-3">
                  <div>
                    <div className="font-bold text-slate-900 tabular-nums">
                      ZMW {s.amount.toLocaleString()} &middot; Ref: {s.transactionReference}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {s.paymentDate || '-'}
                      {s.verificationNotes ? ` · ${s.verificationNotes}` : ''}
                    </div>
                  </div>
                  <span
                    className={`font-semibold capitalize text-xs shrink-0 ${
                      s.verificationStatus === 'approved'
                        ? 'text-emerald-700'
                        : s.verificationStatus === 'rejected'
                        ? 'text-red-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {s.verificationStatus}
                  </span>
                </div>
              ))}
              {paymentSubmissions.length === 0 && (
                <div className="p-4 text-center text-xs text-slate-500">
                  No payment proofs submitted yet.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs h-fit">
          <h2 className="text-base font-extrabold text-[#1e3a8a] mb-1">Submit Payment Proof</h2>
          <p className="text-xs text-slate-500 mb-4">
            Submit mobile money or bank transaction details for platform verification.
          </p>
          {isDemo ? (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
              <div className="font-bold">Demo Sandbox Mode</div>
              <p>
                Billing payment proof submissions are disabled in the Client Demo Sandbox. To
                activate and license a full school account, please contact the Super Admin
                at <strong>admin@edulincore.com</strong> or <strong>+260 977 323 918</strong>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmitPayment} className="space-y-3.5">
              <div>
                <label htmlFor="ht-bill-invoice" className="block text-xs font-semibold text-slate-700 mb-1">
                  Link to Invoice (Optional)
                </label>
                <select
                  id="ht-bill-invoice"
                  value={invoiceId}
                  onChange={(e) => setInvoiceId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="">General Account Payment</option>
                  {recentPayments.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.billingPeriod} {p.academicYear} (Due: ZMW {p.amountDue})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ht-bill-amount" className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount Paid (ZMW)
                </label>
                <input
                  id="ht-bill-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="ht-bill-ref" className="block text-xs font-semibold text-slate-700 mb-1">
                  Transaction Reference
                </label>
                <input
                  id="ht-bill-ref"
                  type="text"
                  required
                  value={txRef}
                  onChange={(e) => setTxRef(e.target.value)}
                  placeholder="e.g. MM-8839201"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="ht-bill-date" className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Date
                </label>
                <input
                  id="ht-bill-date"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label htmlFor="ht-bill-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                  Message / Notes
                </label>
                <textarea
                  id="ht-bill-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Payment Verification'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
