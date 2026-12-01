import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, Phone, Send, ShieldCheck, X } from 'lucide-react';
import { apiRequest } from '../lib/api.ts';

interface DemoRequestModalProps {
  open: boolean;
  onClose: () => void;
  defaultRoleUsed?: string;
}

export function DemoRequestModal({
  open,
  onClose,
  defaultRoleUsed = '',
}: DemoRequestModalProps) {
  const [requesterName, setRequesterName] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState<
    | 'school_secondary'
    | 'school_primary'
    | 'school_combined'
    | 'debs_district'
    | 'district_admin_office'
    | 'peo_province'
  >(
    defaultRoleUsed === 'peo'
      ? 'peo_province'
      : defaultRoleUsed === 'district_admin'
      ? 'district_admin_office'
      : defaultRoleUsed === 'debs'
      ? 'debs_district'
      : 'school_secondary'
  );
  const [district, setDistrict] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setOrganizationType(
      defaultRoleUsed === 'peo'
        ? 'peo_province'
        : defaultRoleUsed === 'district_admin'
        ? 'district_admin_office'
        : defaultRoleUsed === 'debs'
        ? 'debs_district'
        : 'school_secondary'
    );
    setError('');
    setSuccessMsg('');
  }, [open, defaultRoleUsed]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{ success: boolean; message: string }>(
        '/api/public/demo-version-request',
        {
          method: 'POST',
          body: {
            requesterName,
            organizationName,
            organizationType,
            district,
            phoneNumber,
            email,
            demoRoleUsed: defaultRoleUsed || 'demo_portal',
            message,
          },
        }
      );
      setSuccessMsg(
        res.message ||
          'Request sent! The Super Admin will contact you shortly to activate your full version.'
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send your request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-request-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
        <div className="bg-[#1e3a8a] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-200 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Full Institutional License</span>
            </div>
            <h2 id="demo-request-title" className="text-lg font-extrabold mt-0.5">
              Request Full Version
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-blue-100 hover:bg-white/15 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-slate-700 space-y-1.5">
            <div className="font-bold text-[#1e3a8a]">
              To activate the full version for your school, district, or province, please contact the
              Super Admin:
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 font-medium text-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#1e3a8a]" />
                <span>+260 977 323 918</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#1e3a8a]" />
                <span>admin@edulincore.com</span>
              </span>
            </div>
          </div>

          {successMsg ? (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-sm font-medium leading-relaxed">{successMsg}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSuccessMsg('');
                  onClose();
                }}
                className="w-full py-2 rounded-lg bg-[#1e3a8a] text-white text-xs font-semibold hover:bg-blue-950 cursor-pointer"
              >
                Return to Demo
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              {error && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="demo-requester-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Your Full Name
                  </label>
                  <input
                    id="demo-requester-name"
                    type="text"
                    required
                    value={requesterName}
                    onChange={(e) => setRequesterName(e.target.value)}
                    placeholder="e.g. Banda Mwansa"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="demo-phone"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Phone / WhatsApp
                  </label>
                  <input
                    id="demo-phone"
                    type="tel"
                    required
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="e.g. 0977123456"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="demo-org-name"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    School or DEBS Office Name
                  </label>
                  <input
                    id="demo-org-name"
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="e.g. Kasama Secondary School"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="demo-org-type"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Account Type
                  </label>
                  <select
                    id="demo-org-type"
                    value={organizationType}
                    onChange={(e) =>
                      setOrganizationType(
                        e.target.value as
                          | 'school_secondary'
                          | 'school_primary'
                          | 'school_combined'
                          | 'debs_district'
                          | 'district_admin_office'
                          | 'peo_province'
                      )
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  >
                    <option value="school_secondary">Secondary School</option>
                    <option value="school_primary">Primary / Basic School</option>
                    <option value="school_combined">Combined Primary &amp; Secondary</option>
                    <option value="debs_district">DEBS District Office</option>
                    <option value="district_admin_office">District System Admin Office</option>
                    <option value="peo_province">Provincial Education Office (PEO)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="demo-district"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    District
                  </label>
                  <input
                    id="demo-district"
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Mansa"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="demo-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Email (Optional)
                  </label>
                  <input
                    id="demo-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@school.edu.zm"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="demo-details"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Additional Details (Optional)
                </label>
                <textarea
                  id="demo-details"
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Approximate pupil/student enrollment or onboarding timeline"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Sending...' : 'Send Request to Super Admin'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
