import React, { useState } from 'react';
import { KeyRound, Landmark } from 'lucide-react';
import { AlertBanner, AuthCardFrame } from '../../components/MotionPrimitives.tsx';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import {
  QuickAccessAuthPanel,
  RememberDeviceCheckbox,
} from '../../components/QuickAccessAuthPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { getDashboardPathForSession } from '../../lib/portalNavigation.ts';
import { PortalSession } from '../../types/edulincore.ts';

interface PeoLoginPageProps {
  onNavigate: (path: string) => void;
}

const PEO_DEMO_ACCOUNTS = [
  {
    label: 'Demo Province PEO (Client Demo)',
    identity: 'demo.peo@edulincore.com',
    password: 'demo123',
  },
  {
    label: 'Luapula Province PEO',
    identity: 'peo@luapula.edu.zm',
    password: '123456',
  },
];

export function PeoLoginPage({ onNavigate }: PeoLoginPageProps) {
  const { idToken, completePortalLogin } = useAuth();
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [rememberDevice, setRememberDevice] = useState(true);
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
      }>('/api/auth/peo-login', {
        method: 'POST',
        token: idToken,
        body: { identity, password, rememberDevice },
      });

      completePortalLogin(res.portalSession, res.authToken);
      onNavigate(res.requiresReset ? '/auth/force_new_password' : '/peo/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in to PEO Portal.');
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
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3a8a] uppercase tracking-wider mb-1">
            <Landmark className="w-3.5 h-3.5" />
            <span>Ministry of Education &middot; Provincial Office</span>
          </div>
          <h1 className="text-xl font-extrabold text-[#1e3a8a]">
            Provincial Education Office (PEO) Login
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Province-wide performance consolidation, district comparisons, policy audits &amp; directives
          </p>
        </div>

        <AlertBanner
          visible={Boolean(error)}
          className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
        >
          {error}
        </AlertBanner>

        <QuickAccessAuthPanel
          preferredRole="peo"
          rememberDevice={rememberDevice}
          onSuccess={(session) => onNavigate(getDashboardPathForSession(session))}
          onError={setError}
        />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="peo-identity" className="block text-xs font-bold text-[#1e3a8a] mb-1">
              PEO Email or Phone Number
            </label>
            <input
              id="peo-identity"
              type="text"
              required
              value={identity}
              onChange={(e) => setIdentity(e.target.value)}
              placeholder="peo@luapula.edu.zm"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="peo-password" className="block text-xs font-bold text-[#1e3a8a] mb-1">
              Password
            </label>
            <PasswordInput
              id="peo-password"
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
            {submitting ? 'Signing in...' : 'PEO Provincial Login →'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-200">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Quick-Fill Demo PEO Accounts</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PEO_DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.identity}
                type="button"
                onClick={() => {
                  setIdentity(d.identity);
                  setPassword(d.password);
                  setError('');
                }}
                className="edulin-btn px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-xs font-medium text-slate-700 cursor-pointer"
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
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
              className="text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              DEBS Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/district-admin')}
              className="text-blue-700 font-semibold hover:underline cursor-pointer"
            >
              District Admin
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="text-slate-600 font-semibold hover:underline cursor-pointer"
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/demo/peo')}
              className="text-blue-700 font-bold hover:underline cursor-pointer"
            >
              Client PEO Demo
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/home')}
            className="text-slate-500 font-semibold hover:underline cursor-pointer"
          >
            &larr; Back to Home
          </button>
        </div>
      </AuthCardFrame>
    </div>
  );
}
