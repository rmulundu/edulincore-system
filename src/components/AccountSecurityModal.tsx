import React, { useEffect, useState } from 'react';
import { CheckCircle2, Link2, ShieldCheck, Smartphone, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { SocialLinkedAccount } from '../types/edulincore.ts';

interface AccountSecurityModalProps {
  open: boolean;
  onClose: () => void;
}

export function AccountSecurityModal({ open, onClose }: AccountSecurityModalProps) {
  const {
    idToken,
    portalSession,
    rememberedDevices,
    rememberCurrentDevice,
    forgetDevice,
    linkGoogleAccount,
    refreshRememberedDevices,
  } = useAuth();

  const [links, setLinks] = useState<SocialLinkedAccount[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(false);
  const [busyAction, setBusyAction] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const [error, setError] = useState<string>('');

  const loadLinks = async () => {
    if (!idToken) return;
    setLoadingLinks(true);
    try {
      const res = await apiRequest<{ links: SocialLinkedAccount[] }>('/api/auth/social-links', {
        token: idToken,
      });
      setLinks(res.links || []);
    } catch {
      // ignore
    } finally {
      setLoadingLinks(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setNotice('');
    setError('');
    void loadLinks();
    void refreshRememberedDevices();
  }, [open, idToken]);

  if (!open || !portalSession) return null;

  const isCurrentRemembered = rememberedDevices.some(
    (d) => d.role === portalSession.role && d.entityId === portalSession.entityId
  );

  const handleRememberDevice = async () => {
    setError('');
    setNotice('');
    setBusyAction('remember');
    try {
      await rememberCurrentDevice();
      setNotice('This browser is now remembered. Next time, tap your saved profile to enter without a password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this device.');
    } finally {
      setBusyAction('');
    }
  };

  const handleForgetCurrent = async () => {
    const match = rememberedDevices.find(
      (d) => d.role === portalSession.role && d.entityId === portalSession.entityId
    );
    if (!match) return;
    setError('');
    setNotice('');
    setBusyAction('forget');
    try {
      await forgetDevice(match.id);
      setNotice('This account was removed from remembered devices on this browser.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove saved device.');
    } finally {
      setBusyAction('');
    }
  };

  const handleLinkGoogle = async () => {
    setError('');
    setNotice('');
    setBusyAction('google');
    try {
      const res = await linkGoogleAccount();
      await loadLinks();
      setNotice(
        `Google account ${res.email || ''} linked! You can now click "Continue with Google" on any login screen.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to link Google account.');
    } finally {
      setBusyAction('');
    }
  };

  const handleUnlink = async (id: number) => {
    if (!idToken) return;
    setError('');
    setBusyAction(`unlink-${id}`);
    try {
      await apiRequest(`/api/auth/social-links/${id}`, {
        method: 'DELETE',
        token: idToken,
      });
      setLinks((prev) => prev.filter((l) => l.id !== id));
      setNotice('Google login link removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to unlink Google account.');
    } finally {
      setBusyAction('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account and Device Security"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#1e3a8a]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Device &amp; Social Login Security</h2>
              <p className="text-xs text-slate-500">
                <span className={portalSession.role !== 'parent' ? 'uppercase' : ''}>
                  {portalSession.profile.fullName}
                </span>{' '}
                · {portalSession.schoolName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close security modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}
          {notice && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              {notice}
            </div>
          )}

          {/* Remember This Device Section */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-[#1e3a8a] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Remember This Device (Passwordless 1-Tap Return)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Save your profile on this browser so you stay signed in across refreshes and can return with 1 tap after signing out—just like Facebook.
                  </p>
                </div>
              </div>
            </div>

            {isCurrentRemembered ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  This device is remembered
                </span>
                <button
                  type="button"
                  disabled={busyAction === 'forget'}
                  onClick={() => void handleForgetCurrent()}
                  className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {busyAction === 'forget' ? 'Removing...' : 'Forget This Device'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busyAction === 'remember'}
                onClick={() => void handleRememberDevice()}
                className="px-3.5 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {busyAction === 'remember' ? 'Saving Device...' : 'Remember This Device'}
              </button>
            )}
          </div>

          {/* Google Social Login Linking Section */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Link2 className="w-4 h-4 text-[#1e3a8a] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold text-slate-900">Google Social Sign-In</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Link your Google account so you can enter EduLinCore in one click without typing passwords every time.
                  </p>
                </div>
              </div>
            </div>

            {loadingLinks ? (
              <div className="text-xs text-slate-400">Checking linked accounts...</div>
            ) : links.length > 0 ? (
              <div className="space-y-2">
                {links.map((lnk) => (
                  <div
                    key={lnk.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">{lnk.email}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        Google · {lnk.displayName || 'Connected'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction === `unlink-${lnk.id}`}
                      onClick={() => void handleUnlink(lnk.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-red-50 hover:text-red-700 text-xs font-medium text-slate-600 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Unlink</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500">No Google account linked yet.</div>
            )}

            <button
              type="button"
              disabled={busyAction === 'google'}
              onClick={() => void handleLinkGoogle()}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {busyAction === 'google' ? 'Linking Google...' : 'Link Google Account'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
