import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PasswordInput } from './PasswordInput.tsx';
import { PasswordStrengthMeter } from './PasswordStrengthMeter.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { PortalSession } from '../types/edulincore.ts';

interface SetupStatusResponse {
  setupCompleted: boolean;
  isDefaultSeeded: boolean;
  hasSecretCode: boolean;
  secretCodeUpdatedAt: string | null;
  admin: {
    id: number;
    fullName: string;
    email: string;
    phoneNumber: string | null;
    roleLabel: string;
  };
  demoCounts: {
    schools: number;
    officers: number;
    requests: number;
  };
}

interface SuperAdminSetupPanelProps {
  mode: 'banner' | 'full';
  onDataChanged?: () => void;
}

export function SuperAdminSetupPanel({ mode, onDataChanged }: SuperAdminSetupPanelProps) {
  const { idToken, completePortalLogin } = useAuth();
  const [status, setStatus] = useState<SetupStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // First-time onboarding form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [roleLabel, setRoleLabel] = useState('Super Administrator');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [currentSecretForEdit, setCurrentSecretForEdit] = useState('');
  const [resetMode, setResetMode] = useState<'admin_only' | 'wipe_demo_defaults'>('admin_only');
  const [savingSetup, setSavingSetup] = useState(false);

  // Rotate secret code state (post-setup)
  const [rotateAuthMode, setRotateAuthMode] = useState<'password' | 'secret'>('password');
  const [rotateCurrentPassword, setRotateCurrentPassword] = useState('');
  const [rotateCurrentSecret, setRotateCurrentSecret] = useState('');
  const [rotateNewSecret, setRotateNewSecret] = useState('');
  const [rotatingSecret, setRotatingSecret] = useState(false);

  // Reset demo defaults state (post-setup)
  const [resetSecretInput, setResetSecretInput] = useState('');
  const [resettingDefaults, setResettingDefaults] = useState(false);

  // Feedback & one-time reveal card
  const [revealedCode, setRevealedCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadStatus = useCallback(async () => {
    if (!idToken) return;
    setLoading(true);
    try {
      const res = await apiRequest<SetupStatusResponse>('/api/admin/setup-status', {
        token: idToken,
      });
      setStatus(res);
      setFullName(res.admin.fullName || '');
      setEmail(res.admin.email || '');
      setPhoneNumber(res.admin.phoneNumber || '');
      setRoleLabel(res.admin.roleLabel || 'Super Administrator');
    } catch {
      // ignore if user is not admin
    } finally {
      setLoading(false);
    }
  }, [idToken]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleGenerateCode = async (target: 'setup' | 'rotate') => {
    if (!idToken) return;
    setError('');
    setGeneratingCode(true);
    try {
      const res = await apiRequest<{ secretCode: string }>('/api/admin/generate-secret-code', {
        method: 'POST',
        token: idToken,
      });
      if (target === 'setup') {
        setSecretCode(res.secretCode);
      } else {
        setRotateNewSecret(res.secretCode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate 4-digit secret code.');
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleCopyRevealed = async () => {
    if (!revealedCode) return;
    try {
      await navigator.clipboard.writeText(revealedCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleFirstTimeSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setError('');
    setNotice('');

    if (newPassword && newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (status?.isDefaultSeeded && !newPassword) {
      setError('Please enter a new personal password to replace the default admin123 password.');
      return;
    }
    if (secretCode && !/^\d{4,12}$/.test(secretCode.trim())) {
      setError('Secret proof code must be numeric and at least 4 digits.');
      return;
    }

    setSavingSetup(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        secretCode: string;
        authToken: string;
        portalSession: PortalSession;
        resetSummary: { demoSchoolsRemoved: number } | null;
      }>('/api/admin/first-time-setup', {
        method: 'POST',
        token: idToken,
        body: {
          fullName: fullName.trim().replace(/\s+/g, ' ').toUpperCase(),
          email: email.trim(),
          phoneNumber: phoneNumber.trim(),
          roleLabel: roleLabel.trim(),
          newPassword: newPassword || undefined,
          secretCode: secretCode.trim() || undefined,
          resetMode,
          currentSecretCode: currentSecretForEdit.trim() || undefined,
        },
      });

      completePortalLogin(res.portalSession, res.authToken);
      setRevealedCode(res.secretCode);
      setCopiedCode(false);
      setNewPassword('');
      setConfirmPassword('');
      setSecretCode('');
      setCurrentSecretForEdit('');
      setNotice(
        res.resetSummary
          ? `Super Admin setup completed and ${res.resetSummary.demoSchoolsRemoved} demo school(s) cleared.`
          : 'Super Admin credentials updated and your 4-digit secret proof code is active.'
      );
      await loadStatus();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save Super Admin setup.');
    } finally {
      setSavingSetup(false);
    }
  };

  const handleRotateSecret = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setError('');
    setNotice('');

    if (rotateNewSecret && !/^\d{4,12}$/.test(rotateNewSecret.trim())) {
      setError('New secret proof code must be numeric and at least 4 digits.');
      return;
    }

    setRotatingSecret(true);
    try {
      const res = await apiRequest<{ success: boolean; secretCode: string }>(
        '/api/admin/security/rotate-secret',
        {
          method: 'POST',
          token: idToken,
          body: {
            currentPassword: rotateAuthMode === 'password' ? rotateCurrentPassword : undefined,
            currentSecretCode: rotateAuthMode === 'secret' ? rotateCurrentSecret.trim() : undefined,
            newSecretCode: rotateNewSecret.trim() || undefined,
          },
        }
      );

      setRevealedCode(res.secretCode);
      setCopiedCode(false);
      setRotateCurrentPassword('');
      setRotateCurrentSecret('');
      setRotateNewSecret('');
      setNotice('Your 4-digit Super Admin secret proof code has been updated.');
      await loadStatus();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rotate secret code.');
    } finally {
      setRotatingSecret(false);
    }
  };

  const handleResetDemoDefaults = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idToken) return;
    setError('');
    setNotice('');

    if (!/^\d{4,12}$/.test(resetSecretInput.trim())) {
      setError('Enter your 4-digit secret proof code to authorize clearing demo defaults.');
      return;
    }

    setResettingDefaults(true);
    try {
      const res = await apiRequest<{ success: boolean; message: string }>(
        '/api/admin/security/reset-defaults',
        {
          method: 'POST',
          token: idToken,
          body: { secretCode: resetSecretInput.trim() },
        }
      );
      setResetSecretInput('');
      setNotice(res.message);
      await loadStatus();
      if (onDataChanged) onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset demo defaults.');
    } finally {
      setResettingDefaults(false);
    }
  };

  if (loading && !status) {
    return null;
  }

  if (!status) {
    return null;
  }

  if (mode === 'banner' && (bannerDismissed || (status.setupCompleted && !revealedCode))) {
    return null;
  }

  const showOnboardingForm = !status.setupCompleted || status.isDefaultSeeded;

  return (
    <div className="space-y-4">
      {revealedCode && (
        <div className="rounded-xl border-2 border-emerald-500 bg-emerald-50 p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-900">
                <KeyRound className="w-4 h-4" />
                <span>Your 4-Digit Super Admin Secret Proof Code</span>
              </div>
              <p className="text-xs text-emerald-800 max-w-2xl leading-relaxed">
                Store this code safely. It is stored as a one-way cryptographic hash and will not be
                shown again. Use it to recover your Super Admin password or authorize platform resets.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <span className="inline-flex items-center px-4 py-2 rounded-lg bg-white border border-emerald-300 font-mono text-2xl font-extrabold tracking-[0.28em] text-[#1e3a8a] tabular-nums">
                  {revealedCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyRevealed()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRevealedCode('')}
              className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              I&apos;ve Saved My Code &mdash; Dismiss
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}
      {notice && !revealedCode && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {notice}
        </div>
      )}

      {showOnboardingForm ? (
        <div className="rounded-xl border border-amber-300 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#1e3a8a]">
                  First-Time Super System Admin Setup &amp; Secret Proof Code
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
                  Replace the default seeded credentials (<span className="font-mono">admin@edulincore.com</span>) with
                  your personal Super Admin details, choose whether to keep or clear demo data, and generate an
                  easy-to-remember 4-digit secret code.
                </p>
              </div>
            </div>
            {mode === 'banner' && (
              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer whitespace-nowrap"
              >
                Remind me later
              </button>
            )}
          </div>

          <form onSubmit={handleFirstTimeSetup} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Super Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+260..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role Title</label>
                <input
                  type="text"
                  required
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Personal Password (min 6 chars)
                </label>
                <PasswordInput
                  required={status.isDefaultSeeded}
                  minLength={newPassword ? 6 : undefined}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                />
                <PasswordStrengthMeter password={newPassword} showWhenEmpty={status.isDefaultSeeded} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New Password
                </label>
                <PasswordInput
                  required={Boolean(newPassword)}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 4-Digit Secret Code Generator */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#1e3a8a]">
                    Easy-to-Remember 4-Digit Secret Proof Code
                  </label>
                  <button
                    type="button"
                    disabled={generatingCode}
                    onClick={() => void handleGenerateCode('setup')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-blue-300 hover:bg-blue-50 text-[#1e3a8a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{generatingCode ? 'Generating...' : 'Generate Easy 4-Digit Code'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={secretCode}
                  onChange={(e) => setSecretCode(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="Click Generate or enter 4+ digits (leave blank to auto-generate)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-mono tracking-[0.2em]"
                />
                <p className="text-[11px] text-slate-500">
                  Auto-generated codes follow memorable patterns (e.g. 4848, 2299, 5775, 4080). Used
                  for password recovery and authorizing platform resets.
                </p>
              </div>

              {/* Reset Defaults Choice */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="text-xs font-bold text-slate-800">Platform Defaults Option</div>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="resetMode"
                    checked={resetMode === 'admin_only'}
                    onChange={() => setResetMode('admin_only')}
                    className="mt-0.5 cursor-pointer"
                  />
                  <span>
                    <strong>Admin Defaults Only</strong> &mdash; Replace default Super Admin details
                    and keep demo sandbox schools for testing.
                  </span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="resetMode"
                    checked={resetMode === 'wipe_demo_defaults'}
                    onChange={() => setResetMode('wipe_demo_defaults')}
                    className="mt-0.5 cursor-pointer"
                  />
                  <span>
                    <strong>Wipe Demo Defaults</strong> &mdash; Clear {status.demoCounts.schools} demo
                    school(s), {status.demoCounts.officers} demo officer(s), and{' '}
                    {status.demoCounts.requests} demo request(s). Preserves live schools, pricing plans,
                    and Zambia provinces/districts.
                  </span>
                </label>
              </div>
            </div>

            {status.setupCompleted && status.hasSecretCode && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current 4-Digit Secret Proof Code (required to update security details)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={currentSecretForEdit}
                  onChange={(e) => setCurrentSecretForEdit(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="Enter current secret proof code"
                  className="w-full max-w-xs px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tracking-widest"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="submit"
                disabled={savingSetup}
                className="px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-bold disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {savingSetup
                  ? 'Saving Super Admin Setup...'
                  : 'Save Details & Issue 4-Digit Secret Code'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        mode === 'full' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Rotate 4-Digit Secret Code */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#1e3a8a]" />
                    <span>Super Admin 4-Digit Secret Proof Code</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {status.hasSecretCode
                      ? `Secret code active${
                          status.secretCodeUpdatedAt
                            ? ` · Last rotated ${new Date(status.secretCodeUpdatedAt).toLocaleDateString()}`
                            : ''
                        }`
                      : 'No secret code set yet'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleRotateSecret} className="space-y-3">
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setRotateAuthMode('password')}
                    className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                      rotateAuthMode === 'password'
                        ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    Verify with Password
                  </button>
                  {status.hasSecretCode && (
                    <button
                      type="button"
                      onClick={() => setRotateAuthMode('secret')}
                      className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                        rotateAuthMode === 'secret'
                          ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                          : 'bg-white text-slate-600 border-slate-300'
                      }`}
                    >
                      Verify with Current Code
                    </button>
                  )}
                </div>

                {rotateAuthMode === 'password' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Current Super Admin Password
                    </label>
                    <PasswordInput
                      required
                      value={rotateCurrentPassword}
                      onChange={(e) => setRotateCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Current 4-Digit Secret Proof Code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={rotateCurrentSecret}
                      onChange={(e) =>
                        setRotateCurrentSecret(e.target.value.replace(/\D/g, '').slice(0, 12))
                      }
                      placeholder="Enter current 4-digit code"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tracking-widest"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      New 4-Digit Secret Code (optional — blank auto-generates)
                    </label>
                    <button
                      type="button"
                      disabled={generatingCode}
                      onClick={() => void handleGenerateCode('rotate')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1e3a8a] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Generate Easy Code</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={rotateNewSecret}
                    onChange={(e) => setRotateNewSecret(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    placeholder="e.g. 4848 or leave blank to auto-generate"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tracking-widest"
                  />
                </div>

                <button
                  type="submit"
                  disabled={rotatingSecret}
                  className="px-4 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {rotatingSecret ? 'Updating Secret Code...' : 'Issue New 4-Digit Secret Code'}
                </button>
              </form>
            </div>

            {/* Reset Platform Demo Defaults */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Reset Demo Sandbox Defaults
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Remove seeded demo schools ({status.demoCounts.schools}), demo Ministry officers (
                    {status.demoCounts.officers}), and demo evaluation requests (
                    {status.demoCounts.requests}) before national production rollout. Live schools,
                    billing plans, and Zambia provinces/districts remain untouched.
                  </p>
                </div>
              </div>

              <form onSubmit={handleResetDemoDefaults} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Authorize with 4-Digit Secret Proof Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={resetSecretInput}
                    onChange={(e) =>
                      setResetSecretInput(e.target.value.replace(/\D/g, '').slice(0, 12))
                    }
                    placeholder="Enter 4-digit secret code"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tracking-widest"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resettingDefaults}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{resettingDefaults ? 'Clearing Defaults...' : 'Clear Demo Defaults Now'}</span>
                </button>
              </form>
            </div>
          </div>
        )
      )}
    </div>
  );
}
