import React, { useState } from 'react';
import { AlertBanner, AuthCardFrame } from '../../components/MotionPrimitives.tsx';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalSession } from '../../types/edulincore.ts';

interface AdminLoginPageProps {
  onNavigate: (path: string) => void;
}

export function AdminLoginPage({ onNavigate }: AdminLoginPageProps) {
  const { idToken, completePortalLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
        body: { email, password },
      });
      completePortalLogin(res.portalSession, res.authToken);
      onNavigate(res.requiresReset ? '/auth/force_new_password' : '/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid administrator credentials.');
    } finally {
      setSubmitting(false);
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
            Highest national authority · Sign in with your Super Admin credentials
          </p>
        </div>

        <AlertBanner
          visible={Boolean(error)}
          className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
        >
          {error}
        </AlertBanner>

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

          <button
            type="submit"
            disabled={submitting}
            className="edulin-btn w-full py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white font-semibold text-sm disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Verifying...' : 'Sign In as Super Admin →'}
          </button>
        </form>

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
