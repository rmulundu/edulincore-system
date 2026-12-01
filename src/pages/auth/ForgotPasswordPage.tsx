import React, { useState } from 'react';
import { AlertBanner, AuthCardFrame } from '../../components/MotionPrimitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';

interface ForgotPasswordPageProps {
  onNavigate: (path: string) => void;
}

export function ForgotPasswordPage({ onNavigate }: ForgotPasswordPageProps) {
  const { idToken } = useAuth();
  const [role, setRole] = useState('teacher');
  const [schoolName, setSchoolName] = useState('');
  const [identity, setIdentity] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        token: idToken,
        body: { role, schoolName, identity },
      });
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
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
        <h1 className="text-xl font-extrabold text-[#1e3a8a]">Reset Account Password</h1>
        <p className="text-xs text-slate-500 mt-1">
          Enter your school account details to request a password reset.
        </p>

        <AlertBanner
          visible={Boolean(message)}
          className="mt-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
        >
          {message}
        </AlertBanner>
        <AlertBanner
          visible={Boolean(error)}
          className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
        >
          {error}
        </AlertBanner>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="parent">Parent / Guardian</option>
              <option value="teacher">Teacher</option>
              <option value="school_it">Senior / Assistant School IT</option>
              <option value="headteacher">Headteacher</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School Name</label>
            <input
              type="text"
              required
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="e.g. Mansa Secondary School"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email or Phone Number
            </label>
            <input
              type="text"
              required
              value={identity}
              onChange={(e) => setIdentity(e.target.value)}
              placeholder="Registered email or phone"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <button
            type="submit"
            className="edulin-btn w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white font-semibold text-sm hover:bg-blue-950 cursor-pointer"
          >
            Request Password Reset
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/school')}
            className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
          >
            &larr; Return to School Login
          </button>
        </div>
      </AuthCardFrame>
    </div>
  );
}
