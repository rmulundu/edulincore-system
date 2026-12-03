import React, { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { AlertBanner, AuthCardFrame } from '../../components/MotionPrimitives.tsx';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { PasswordStrengthMeter } from '../../components/PasswordStrengthMeter.tsx';
import {
  QuickAccessAuthPanel,
  RememberDeviceCheckbox,
} from '../../components/QuickAccessAuthPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { getDashboardPathForSession } from '../../lib/portalNavigation.ts';
import { PortalSession } from '../../types/edulincore.ts';

interface AdminLoginPageProps {
  onNavigate: (path: string) => void;
}

export function AdminLoginPage({ onNavigate }: AdminLoginPageProps) {
  const { idToken, completePortalLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Secret proof code recovery state
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        authToken?: string;
        requiresReset: boolean;
        portalSession: PortalSession;
      }>('/api/auth/admin-login', {
        method: 'POST',
        token: idToken,
        body: { email, password, rememberDevice },
      });
      completePortalLogin(res.portalSession, res.authToken);
      onNavigate(res.requiresReset ? '/auth/force_new_password' : '/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSecretRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!/^\d{4,12}$/.test(recoveryCode.trim())) {
      setError('Enter your 4-digit (or numeric) secret proof code.');
      return;
    }
    if (recoveryNewPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setRecoveryBusy(true);
    try {
      const res = await apiRequest<{ success: boolean; message: string }>(
        '/api/auth/admin-secret-reset',
        {
          method: 'POST',
          body: {
            email: recoveryEmail.trim(),
            secretCode: recoveryCode.trim(),
            newPassword: recoveryNewPassword,
          },
        }
      );
      setNotice(res.message || 'Super Admin password updated. Sign in with your new password.');
      setEmail(recoveryEmail.trim());
      setPassword('');
      setRecoveryCode('');
      setRecoveryNewPassword('');
      setShowRecovery(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Secret code verification failed.');
    } finally {
      setRecoveryBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <AuthCardFrame className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8">
        <div className="text-center mb-5">
          <img
            src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
            alt="EduLinCore"
            className="h-12 w-auto mx-auto mb-2.5 object-contain"
          />
          <h1 className="text-xl font-extrabold text-[#1e3a8a]">Super Admin Portal</h1>
          <p className="text-xs text-slate-500 mt-1">
            Highest national authority &middot; Sign in with your Super Admin credentials
          </p>
        </div>

        <AlertBanner
          visible={Boolean(error)}
          className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
        >
          {error}
        </AlertBanner>
        <AlertBanner
          visible={Boolean(notice)}
          className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium"
        >
          {notice}
        </AlertBanner>

        <QuickAccessAuthPanel
          preferredRole="admin"
          rememberDevice={rememberDevice}
          onSuccess={(session) => onNavigate(getDashboardPathForSession(session))}
          onError={setError}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#1e3a8a] mb-1">
              Administrator Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@edulincore.com"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1e3a8a] mb-1">Password</label>
            <PasswordInput
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <RememberDeviceCheckbox checked={rememberDevice} onChange={setRememberDevice} />

          <button
            type="submit"
            disabled={submitting}
            className="edulin-btn w-full py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white font-semibold text-sm disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Verifying...' : 'Sign In as Super Admin →'}
          </button>
        </form>

        {/* Secret Proof Code Password Recovery */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              setShowRecovery((v) => !v);
              if (!recoveryEmail && email) setRecoveryEmail(email);
              setError('');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e3a8a] hover:underline cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>
              {showRecovery
                ? 'Hide Secret Code Recovery'
                : 'Forgot Password? Recover with 4-Digit Secret Code'}
            </span>
          </button>

          {showRecovery && (
            <form
              onSubmit={handleSecretRecovery}
              className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
            >
              <div className="text-xs font-bold text-slate-800">
                Super Admin Secret Code Password Recovery
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Super Admin Email
                </label>
                <input
                  type="email"
                  required
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                  placeholder="Your Super Admin email"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  4-Digit Secret Proof Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value.replace(/\D/g, '').slice(0, 12))}
                  placeholder="e.g. 4848"
                  className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white font-mono tracking-widest"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  New Password (min 6 chars)
                </label>
                <PasswordInput
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={recoveryNewPassword}
                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                  placeholder="Enter new Super Admin password"
                />
                <PasswordStrengthMeter password={recoveryNewPassword} />
              </div>
              <button
                type="submit"
                disabled={recoveryBusy}
                className="w-full py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                {recoveryBusy ? 'Resetting Password...' : 'Verify Secret Code & Reset Password'}
              </button>
            </form>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setEmail('admin@edulincore.com');
              setPassword('admin123');
            }}
            className="text-blue-600 font-semibold hover:underline cursor-pointer"
          >
            Fill Demo Super Admin
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('/school')}
              className="text-slate-600 font-semibold hover:underline cursor-pointer"
            >
              School Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/debs')}
              className="text-[#1e3a8a] font-semibold hover:underline cursor-pointer"
            >
              DEBS
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/district-admin')}
              className="text-[#1e3a8a] font-semibold hover:underline cursor-pointer"
            >
              District Admin
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/peo')}
              className="text-[#1e3a8a] font-semibold hover:underline cursor-pointer"
            >
              PEO
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/home')}
              className="text-slate-500 font-semibold hover:underline cursor-pointer"
            >
              Home
            </button>
          </div>
        </div>
      </AuthCardFrame>
    </div>
  );
}
