/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, LogOut, ShieldAlert } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { AlertBanner, AuthCardFrame, EASE_SETTLE, PageTransition } from './components/MotionPrimitives.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';
import { AdminLoginPage } from './pages/auth/AdminLoginPage.tsx';
import { DebsLoginPage } from './pages/auth/DebsLoginPage.tsx';
import { DemoPortalPage } from './pages/auth/DemoPortalPage.tsx';
import { DistrictAdminLoginPage } from './pages/auth/DistrictAdminLoginPage.tsx';
import { ForcePasswordPage } from './pages/auth/ForcePasswordPage.tsx';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.tsx';
import { PeoLoginPage } from './pages/auth/PeoLoginPage.tsx';
import { SchoolLoginPage } from './pages/auth/SchoolLoginPage.tsx';
import { SuspendedAccountPage } from './pages/auth/SuspendedAccountPage.tsx';
import { DebsDashboardPage } from './pages/debs/DebsDashboardPage.tsx';
import { DistrictAdminDashboardPage } from './pages/districtAdmin/DistrictAdminDashboardPage.tsx';
import { HeadteacherDashboardPage } from './pages/headteacher/HeadteacherDashboardPage.tsx';
import { ItDashboardPage } from './pages/it/ItDashboardPage.tsx';
import { ParentDashboardPage } from './pages/parent/ParentDashboardPage.tsx';
import { PeoDashboardPage } from './pages/peo/PeoDashboardPage.tsx';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage.tsx';
import { TeacherDashboardPage } from './pages/teacher/TeacherDashboardPage.tsx';
import { PortalRole } from './types/edulincore.ts';

function normalizePath(raw: string): string {
  if (!raw || raw === '/') return '/home';
  return raw.toLowerCase().replace(/\/+$/, '') || '/home';
}

function getDashboardPath(role: PortalRole): string {
  const segment = role === 'school_it' ? 'it' : role;
  return `/${segment}/dashboard`;
}

function formatRoleLabel(role: PortalRole): string {
  switch (role) {
    case 'admin':
      return 'Super Admin';
    case 'peo':
      return 'Provincial Education Officer (PEO)';
    case 'district_admin':
      return 'District System Admin';
    case 'debs':
      return 'DEBS Officer';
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
  }
}

function AppLaunchLoader({ authReady, onDone }: { authReady: boolean; onDone: () => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (!authReady) {
          if (prev >= 92) return 92;
          const step = prev < 50 ? 7 : prev < 80 ? 4 : 1;
          return Math.min(92, prev + step);
        }
        if (prev >= 100) return 100;
        return Math.min(100, prev + 8);
      });
    }, 28);

    return () => window.clearInterval(interval);
  }, [authReady]);

  useEffect(() => {
    if (authReady && progress >= 100) {
      const doneTimer = window.setTimeout(onDone, 140);
      return () => window.clearTimeout(doneTimer);
    }
  }, [authReady, progress, onDone]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.24, ease: EASE_SETTLE }}
        className="w-full max-w-xs flex flex-col items-center text-center"
      >
        <img
          src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
          alt="EduLinCore"
          className="h-14 w-auto mb-5 object-contain"
        />

        <div className="flex items-center justify-center gap-2 mb-3" aria-hidden="true">
          {[0, 1, 2].map((idx) => (
            <motion.span
              key={idx}
              className="w-2.5 h-2.5 rounded-full bg-[#1e3a8a]"
              animate={{
                y: [0, -7, 0],
                opacity: [0.45, 1, 0.45],
              }}
              transition={{
                duration: 0.78,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: idx * 0.14,
              }}
            />
          ))}
        </div>

        <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden mb-2.5">
          <div
            className="h-full bg-[#1e3a8a] rounded-full transition-all duration-100 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between w-full text-xs font-bold text-[#1e3a8a] tabular-nums">
          <span>Initializing EduLinCore</span>
          <span>{progress}%</span>
        </div>
      </motion.div>
    </div>
  );
}

function RoleMismatchCard({
  activeRole,
  targetRole,
  onContinueActive,
  onSwitchPortal,
}: {
  activeRole: PortalRole;
  targetRole: PortalRole | 'school';
  onContinueActive: () => void;
  onSwitchPortal: () => void;
}) {
  const targetLabel =
    targetRole === 'school' ? 'School Portal' : `${formatRoleLabel(targetRole)} Portal`;
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <AuthCardFrame className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xs p-6 sm:p-7 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Active Portal Session</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
            You are currently signed in as{' '}
            <strong className="text-[#1e3a8a]">{formatRoleLabel(activeRole)}</strong>. To open the{' '}
            <strong>{targetLabel}</strong>, switch accounts or continue to your active portal.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={onContinueActive}
            className="edulin-btn min-h-[44px] w-full px-4 py-2.5 rounded-xl bg-[#1e3a8a] hover:bg-blue-950 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Continue as {formatRoleLabel(activeRole)}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onSwitchPortal}
            className="edulin-btn min-h-[44px] w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out &amp; Open {targetLabel}</span>
          </button>
        </div>
      </AuthCardFrame>
    </div>
  );
}

const PORTAL_ENTRY_MAP: Record<string, { role: PortalRole | 'school' }> = {
  '/admin': { role: 'admin' },
  '/admin/login': { role: 'admin' },
  '/auth/admin_login': { role: 'admin' },
  '/peo': { role: 'peo' },
  '/peo/login': { role: 'peo' },
  '/auth/peo_login': { role: 'peo' },
  '/district-admin': { role: 'district_admin' },
  '/district-admin/login': { role: 'district_admin' },
  '/auth/district_admin_login': { role: 'district_admin' },
  '/debs': { role: 'debs' },
  '/debs/login': { role: 'debs' },
  '/auth/debs_login': { role: 'debs' },
  '/school': { role: 'school' },
  '/school/login': { role: 'school' },
  '/auth/school_login': { role: 'school' },
  '/headteacher': { role: 'headteacher' },
  '/headteacher/login': { role: 'headteacher' },
  '/it': { role: 'school_it' },
  '/it/login': { role: 'school_it' },
  '/teacher': { role: 'teacher' },
  '/teacher/login': { role: 'teacher' },
  '/student': { role: 'student' },
  '/student/login': { role: 'student' },
  '/parent': { role: 'parent' },
  '/parent/login': { role: 'parent' },
};

const DASHBOARD_ROLE_MAP: Record<string, PortalRole> = {
  '/admin/dashboard': 'admin',
  '/peo/dashboard': 'peo',
  '/district-admin/dashboard': 'district_admin',
  '/debs/dashboard': 'debs',
  '/headteacher/dashboard': 'headteacher',
  '/it/dashboard': 'school_it',
  '/teacher/dashboard': 'teacher',
  '/student/dashboard': 'student',
  '/parent/dashboard': 'parent',
};

const DEMO_ROUTE_MAP: Record<string, PortalRole | 'school' | null> = {
  '/demo': null,
  '/demo/school': 'school',
  '/demo/peo': 'peo',
  '/demo/district-admin': 'district_admin',
  '/demo/debs': 'debs',
  '/demo/headteacher': 'headteacher',
  '/demo/it': 'school_it',
  '/demo/school-it': 'school_it',
  '/demo/teacher': 'teacher',
  '/demo/student': 'student',
  '/demo/parent': 'parent',
};

const SCHOOL_ROLES = new Set<PortalRole>(['headteacher', 'school_it', 'teacher', 'student', 'parent']);

function AppRouter() {
  const { portalSession, loading, portalLogout, revokedNotice, clearRevokedNotice } = useAuth();
  const [splashComplete, setSplashComplete] = useState(false);
  const [path, setPath] = useState<string>(() => normalizePath(window.location.pathname));

  const navigate = useCallback((nextPath: string) => {
    const clean = normalizePath(nextPath);
    if (window.location.pathname !== clean) {
      window.history.pushState({}, '', clean);
    }
    setPath(clean);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => setPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handleLogout = useCallback(async () => {
    await portalLogout();
    navigate('/home');
  }, [navigate, portalLogout]);

  if (loading || !splashComplete) {
    return (
      <AppLaunchLoader
        authReady={!loading}
        onDone={() => setSplashComplete(true)}
      />
    );
  }

  let content = <HomePage onNavigate={navigate} />;
  let routeKey = path;

  if (portalSession?.isSuspended) {
    content = <SuspendedAccountPage session={portalSession} onLogout={handleLogout} />;
    routeKey = `suspended:${portalSession.schoolId ?? 'school'}`;
  } else if (portalSession?.profile.requiresReset === 1 && path !== '/auth/force_new_password') {
    content = <ForcePasswordPage onNavigate={navigate} />;
    routeKey = 'force_reset';
  } else if (path === '/auth/force_new_password') {
    content = portalSession ? (
      <ForcePasswordPage onNavigate={navigate} />
    ) : (
      <SchoolLoginPage onNavigate={navigate} />
    );
  } else if (path === '/auth/forgot_password') {
    content = <ForgotPasswordPage onNavigate={navigate} />;
  } else if (path in DEMO_ROUTE_MAP) {
    content = <DemoPortalPage onNavigate={navigate} focusRole={DEMO_ROUTE_MAP[path]} />;
    routeKey = `demo:${path}`;
  } else if (path in PORTAL_ENTRY_MAP) {
    const target = PORTAL_ENTRY_MAP[path].role;
    if (portalSession) {
      const matched =
        target === 'school'
          ? SCHOOL_ROLES.has(portalSession.role)
          : portalSession.role === target;

      if (matched) {
        content = <DashboardSwitch role={portalSession.role} onLogout={handleLogout} />;
        routeKey = `portal:${portalSession.role}`;
      } else {
        content = (
          <RoleMismatchCard
            activeRole={portalSession.role}
            targetRole={target}
            onContinueActive={() => navigate(getDashboardPath(portalSession.role))}
            onSwitchPortal={async () => {
              await portalLogout();
            }}
          />
        );
        routeKey = `mismatch:${portalSession.role}:${target}`;
      }
    } else if (target === 'admin') {
      content = <AdminLoginPage onNavigate={navigate} />;
      routeKey = 'login:admin';
    } else if (target === 'peo') {
      content = <PeoLoginPage onNavigate={navigate} />;
      routeKey = 'login:peo';
    } else if (target === 'district_admin') {
      content = <DistrictAdminLoginPage onNavigate={navigate} />;
      routeKey = 'login:district_admin';
    } else if (target === 'debs') {
      content = <DebsLoginPage onNavigate={navigate} />;
      routeKey = 'login:debs';
    } else {
      content = (
        <SchoolLoginPage
          onNavigate={navigate}
          initialRole={target === 'school' ? undefined : target}
        />
      );
      routeKey = `login:${target}`;
    }
  } else if (path in DASHBOARD_ROLE_MAP) {
    const requiredRole = DASHBOARD_ROLE_MAP[path];
    if (!portalSession) {
      content =
        requiredRole === 'admin' ? (
          <AdminLoginPage onNavigate={navigate} />
        ) : requiredRole === 'peo' ? (
          <PeoLoginPage onNavigate={navigate} />
        ) : requiredRole === 'district_admin' ? (
          <DistrictAdminLoginPage onNavigate={navigate} />
        ) : requiredRole === 'debs' ? (
          <DebsLoginPage onNavigate={navigate} />
        ) : (
          <SchoolLoginPage onNavigate={navigate} initialRole={requiredRole} />
        );
      routeKey = `login:${requiredRole}`;
    } else if (portalSession.role !== requiredRole) {
      content = (
        <RoleMismatchCard
          activeRole={portalSession.role}
          targetRole={requiredRole}
          onContinueActive={() => navigate(getDashboardPath(portalSession.role))}
          onSwitchPortal={async () => {
            await portalLogout();
          }}
        />
      );
      routeKey = `mismatch:${portalSession.role}:${requiredRole}`;
    } else {
      content = <DashboardSwitch role={requiredRole} onLogout={handleLogout} />;
      routeKey = `portal:${requiredRole}`;
    }
  }

  return (
    <>
      <AlertBanner
        visible={Boolean(revokedNotice)}
        className="bg-red-700 text-white px-4 py-2.5 text-xs flex items-center justify-between gap-4"
      >
        <span className="font-semibold">{revokedNotice}</span>
        <button
          type="button"
          onClick={clearRevokedNotice}
          className="edulin-btn px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer whitespace-nowrap"
        >
          Dismiss
        </button>
      </AlertBanner>
      <PageTransition transitionKey={routeKey}>{content}</PageTransition>
    </>
  );
}

function DashboardSwitch({ role, onLogout }: { role: PortalRole; onLogout: () => void }) {
  const { portalSession } = useAuth();
  if (!portalSession) return null;

  switch (role) {
    case 'admin':
      return <AdminDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'peo':
      return <PeoDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'district_admin':
      return <DistrictAdminDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'debs':
      return <DebsDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'headteacher':
      return <HeadteacherDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'school_it':
      return <ItDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'teacher':
      return <TeacherDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'student':
      return <StudentDashboardPage session={portalSession} onLogout={onLogout} />;
    case 'parent':
      return <ParentDashboardPage session={portalSession} onLogout={onLogout} />;
    default:
      return null;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </MotionConfig>
  );
}
