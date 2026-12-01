import { useState } from 'react';
import { AlertTriangle, LogOut, Mail, MapPin, Phone, RefreshCw } from 'lucide-react';
import { AuthCardFrame } from '../../components/MotionPrimitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { PortalRole, PortalSession } from '../../types/edulincore.ts';

interface SuspendedAccountPageProps {
  session: PortalSession;
  onLogout: () => void;
}

function formatRole(role: PortalRole): string {
  switch (role) {
    case 'headteacher':
      return 'Headteacher';
    case 'school_it':
      return 'Senior / Assistant School IT';
    case 'teacher':
      return 'Teacher';
    case 'student':
      return 'Student';
    case 'parent':
      return 'Parent / Guardian';
    case 'debs':
      return 'DEBS Officer';
    case 'district_admin':
      return 'District System Admin';
    case 'peo':
      return 'PEO Officer';
    case 'admin':
      return 'Super Admin';
  }
}

export function SuspendedAccountPage({ session, onLogout }: SuspendedAccountPageProps) {
  const { refreshSession } = useAuth();
  const [checking, setChecking] = useState(false);

  const reason = session.suspensionReason?.trim() || 'Administrative suspension';

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await refreshSession();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <AuthCardFrame className="w-full max-w-lg bg-white border border-red-200 rounded-2xl shadow-xs p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-3">
          <img
            src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
            alt="EduLinCore"
            className="h-11 w-auto mx-auto object-contain"
          />
          <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Account Suspended</h1>
        </div>

        <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-900 leading-relaxed">
          Your account has been suspended due to{' '}
          <strong className="font-bold text-red-950">{reason}</strong>, therefore you cannot
          continue. Please contact the support team.
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs text-slate-700">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">School</span>
            <span className="font-bold text-slate-900 text-right">{session.schoolName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Account Holder</span>
            <span className="font-semibold text-slate-900 text-right">
              {session.profile.fullName}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Role</span>
            <span className="font-semibold text-slate-900 text-right">
              {formatRole(session.role)}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 space-y-2.5 text-xs text-slate-700">
          <div className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
            Support Team Contact
          </div>
          <div className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-[#1e3a8a] shrink-0" />
            <span className="font-semibold">+260 977 323 918</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-[#1e3a8a] shrink-0" />
            <span className="font-semibold">support@edulincore.com</span>
          </div>
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#1e3a8a] shrink-0" />
            <span>Mansa, Luapula Province, Zambia</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            disabled={checking}
            onClick={handleRecheck}
            className="edulin-btn min-h-[44px] flex-1 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : 'Check Status'}</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="edulin-btn min-h-[44px] flex-1 px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </AuthCardFrame>
    </div>
  );
}
