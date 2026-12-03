import React, { useState } from 'react';
import { CheckCircle2, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { PortalSession, RememberedDeviceAccount, SocialMatchOption } from '../types/edulincore.ts';

interface QuickAccessAuthPanelProps {
  preferredRole?: string;
  rememberDevice: boolean;
  onSuccess: (session: PortalSession) => void;
  onError?: (msg: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Super Admin',
  peo: 'Provincial Education Officer',
  district_admin: 'District System Admin',
  debs: 'DEBS Officer',
  headteacher: 'Headteacher',
  school_it: 'School IT Officer',
  teacher: 'Teacher',
  parent: 'Parent / Guardian',
  student: 'Student / Pupil',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ED';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function QuickAccessAuthPanel({
  preferredRole,
  rememberDevice,
  onSuccess,
  onError,
}: QuickAccessAuthPanelProps) {
  const {
    rememberedDevices,
    loginWithDevice,
    forgetDevice,
    socialLoginWithGoogle,
  } = useAuth();

  const [busyDeviceId, setBusyDeviceId] = useState<number | null>(null);
  const [removingDeviceId, setRemovingDeviceId] = useState<number | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleMatches, setGoogleMatches] = useState<SocialMatchOption[] | null>(null);
  const [pendingGoogleToken, setPendingGoogleToken] = useState<string>('');
  const [pendingGoogleEmail, setPendingGoogleEmail] = useState<string | null>(null);
  const [unlinkedNotice, setUnlinkedNotice] = useState<string>('');
  const [localError, setLocalError] = useState<string>('');

  const reportError = (msg: string) => {
    setLocalError(msg);
    if (onError) onError(msg);
  };

  const handleDeviceTap = async (device: RememberedDeviceAccount) => {
    setLocalError('');
    setUnlinkedNotice('');
    setBusyDeviceId(device.id);
    try {
      const session = await loginWithDevice(device.id);
      onSuccess(session);
    } catch (err) {
      reportError(err instanceof Error ? err.message : 'Unable to resume saved account.');
    } finally {
      setBusyDeviceId(null);
    }
  };

  const handleForgetDevice = async (e: React.MouseEvent, deviceId: number) => {
    e.stopPropagation();
    setRemovingDeviceId(deviceId);
    try {
      await forgetDevice(deviceId);
    } catch {
      // ignore
    } finally {
      setRemovingDeviceId(null);
    }
  };

  const handleGoogleSignIn = async (selectedAccount?: {
    role: string;
    entityId: number;
    schoolId: number | null;
  }) => {
    setLocalError('');
    setUnlinkedNotice('');
    setGoogleLoading(true);
    try {
      const outcome = await socialLoginWithGoogle({
        preferredRole,
        rememberDevice,
        selectedAccount,
        existingGoogleIdToken: selectedAccount ? pendingGoogleToken : undefined,
      });

      if (outcome.status === 'logged_in' && outcome.session) {
        setGoogleMatches(null);
        setPendingGoogleToken('');
        onSuccess(outcome.session);
        return;
      }

      if (outcome.status === 'requires_selection' && outcome.matches) {
        setGoogleMatches(outcome.matches);
        setPendingGoogleToken(outcome.googleIdToken || '');
        setPendingGoogleEmail(outcome.googleEmail ?? null);
        return;
      }

      if (outcome.status === 'not_linked') {
        const emailLabel = outcome.googleEmail ? ` (${outcome.googleEmail})` : '';
        setUnlinkedNotice(
          `No EduLinCore account is linked to your Google account${emailLabel} yet. Sign in once below with your portal ID/password, then open "Device & Social Security" inside your portal to link Google.`
        );
      }
    } catch (err) {
      reportError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="space-y-3 mb-4">
      {rememberedDevices.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e3a8a]">
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Saved on This Device · Tap to Continue</span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
              No password needed
            </span>
          </div>
          <div className="space-y-1.5">
            {rememberedDevices.slice(0, 4).map((dev) => {
              const isBusy = busyDeviceId === dev.id;
              const isRemoving = removingDeviceId === dev.id;
              return (
                <div
                  key={dev.id}
                  onClick={() => !isBusy && !isRemoving && void handleDeviceTap(dev)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !isBusy && !isRemoving) {
                      e.preventDefault();
                      void handleDeviceTap(dev);
                    }
                  }}
                  className="group flex items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-2 hover:border-blue-400 hover:bg-blue-50/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#1e3a8a] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(dev.displayName)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">
                        Continue as {dev.displayName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {ROLE_LABELS[dev.role] || dev.role}
                        {dev.schoolName ? ` · ${dev.schoolName}` : ''}
                        {dev.schoolCode ? ` (${dev.schoolCode})` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-semibold text-blue-700 group-hover:underline whitespace-nowrap">
                      {isBusy ? 'Opening...' : 'Continue →'}
                    </span>
                    <button
                      type="button"
                      disabled={isRemoving}
                      onClick={(e) => void handleForgetDevice(e, dev.id)}
                      aria-label={`Remove ${dev.displayName} from this device`}
                      title="Remove from this device"
                      className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {googleMatches && googleMatches.length > 0 && (
        <div className="rounded-xl border border-blue-300 bg-blue-50 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#1e3a8a]">
              Choose EduLinCore Account ({pendingGoogleEmail || 'Google'})
            </div>
            <button
              type="button"
              onClick={() => {
                setGoogleMatches(null);
                setPendingGoogleToken('');
              }}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="space-y-1.5">
            {googleMatches.map((m) => (
              <button
                key={`${m.role}-${m.entityId}`}
                type="button"
                disabled={googleLoading}
                onClick={() =>
                  void handleGoogleSignIn({
                    role: m.role,
                    entityId: m.entityId,
                    schoolId: m.schoolId,
                  })
                }
                className="w-full text-left flex items-center justify-between gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 truncate">{m.displayName}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {ROLE_LABELS[m.role] || m.role} · {m.schoolName}
                    {m.schoolCode ? ` (${m.schoolCode})` : ''}
                  </div>
                </div>
                <span className="text-xs font-semibold text-blue-700 shrink-0 whitespace-nowrap">
                  Open →
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {localError && !onError && (
        <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {localError}
        </div>
      )}

      {unlinkedNotice && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{unlinkedNotice}</span>
        </div>
      )}

      <button
        type="button"
        disabled={googleLoading}
        onClick={() => void handleGoogleSignIn()}
        className="edulin-btn w-full py-2.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-2xs disabled:opacity-60 cursor-pointer whitespace-nowrap"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>{googleLoading ? 'Connecting Google...' : 'Continue with Google'}</span>
      </button>

      <div className="flex items-center gap-2 text-[11px] text-slate-400">
        <div className="flex-1 h-px bg-slate-200" />
        <span>or use portal credentials</span>
        <div className="flex-1 h-px bg-slate-200" />
      </div>
    </div>
  );
}

export function RememberDeviceCheckbox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 rounded border-slate-300 text-[#1e3a8a] focus:ring-blue-500/30 cursor-pointer"
      />
      <span className="font-medium">
        Remember this device <span className="text-slate-500">(sign in without password next time)</span>
      </span>
      {checked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
    </label>
  );
}
