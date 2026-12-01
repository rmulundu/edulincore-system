import React, { useState } from 'react';
import { AlertBanner, AuthCardFrame } from '../../components/MotionPrimitives.tsx';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { PasswordStrengthMeter } from '../../components/PasswordStrengthMeter.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface ForcePasswordPageProps {
  onNavigate: (path: string) => void;
}

export function ForcePasswordPage({ onNavigate }: ForcePasswordPageProps) {
  const { idToken, portalSession, refreshSession } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      await apiRequest('/api/auth/force-password', {
        method: 'POST',
        token: idToken,
        body: { newPassword },
      });
      const updatedSession = await refreshSession();
      const role = updatedSession?.role ?? portalSession?.role;
      const mapped = role === 'school_it' ? 'it' : role || 'home';
      onNavigate(role ? `/${mapped}/dashboard` : '/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <AuthCardFrame className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <img
          src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
          alt="EduLinCore"
          className="h-10 w-auto mb-3 object-contain"
        />
        <h1 className="text-xl font-extrabold text-[#1e3a8a]">Update Your Password</h1>
        <p className="text-xs text-slate-500 mt-1">
          Your account requires a password update before continuing to your portal.
        </p>

        <AlertBanner
          visible={Boolean(error)}
          className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
        >
          {error}
        </AlertBanner>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
            <PasswordInput
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
            <PasswordStrengthMeter password={newPassword} showWhenEmpty />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm Password
            </label>
            <PasswordInput
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
            />
            {confirmPassword.length > 0 && (
              <p
                className={`mt-1 text-[11px] font-medium ${
                  newPassword === confirmPassword ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {newPassword === confirmPassword
                  ? 'Passwords match.'
                  : 'Passwords do not match yet.'}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="edulin-btn w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white font-semibold text-sm hover:bg-blue-950 cursor-pointer"
          >
            {saving ? 'Updating...' : 'Save New Password'}
          </button>
        </form>
      </AuthCardFrame>
    </div>
  );
}
