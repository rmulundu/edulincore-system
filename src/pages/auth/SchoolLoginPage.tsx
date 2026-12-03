import React, { useEffect, useMemo, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertBanner, AuthCardFrame, EASE_SETTLE } from '../../components/MotionPrimitives.tsx';
import { PasswordInput } from '../../components/PasswordInput.tsx';
import {
  QuickAccessAuthPanel,
  RememberDeviceCheckbox,
} from '../../components/QuickAccessAuthPanel.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { getDashboardPathForSession } from '../../lib/portalNavigation.ts';
import { PartnerSchool, PortalRole, PortalSession } from '../../types/edulincore.ts';

interface SchoolLoginPageProps {
  onNavigate: (path: string) => void;
  initialRole?: PortalRole;
}

const ROLE_TITLES: Partial<Record<PortalRole, { title: string; subtitle: string }>> = {
  headteacher: {
    title: 'Headteacher Login',
    subtitle: 'View school results, term progress, and staff records',
  },
  school_it: {
    title: 'Senior & Assistant School IT Login',
    subtitle: 'Manage academic setup, enrollments, assignments & reports',
  },
  teacher: {
    title: 'Teacher Marks Portal Login',
    subtitle: 'Enter class marks, review progress sheets & class analysis',
  },
  student: {
    title: 'Student Self-Service Login',
    subtitle: 'Access your term marks and official report cards',
  },
  parent: {
    title: 'Parent & Guardian Login',
    subtitle: 'Monitor your child’s academic performance and report cards',
  },
};

const DEMO_ACCOUNTS = [
  {
    label: 'Student',
    role: 'student',
    schoolName: 'EduLinCore Demo Combined School',
    identity: '2610001',
    password: '',
  },
  {
    label: 'Parent',
    role: 'parent',
    schoolName: 'EduLinCore Demo Combined School',
    identity: 'demo.parent@edulincore.com',
    password: 'demo123',
  },
  {
    label: 'Teacher',
    role: 'teacher',
    schoolName: 'EduLinCore Demo Combined School',
    identity: 'demo.teacher@edulincore.com',
    password: 'demo123',
  },
  {
    label: 'Senior School IT',
    role: 'school_it',
    schoolName: 'EduLinCore Demo Combined School',
    identity: 'demo.it@edulincore.com',
    password: 'demo123',
  },
  {
    label: 'Headteacher',
    role: 'headteacher',
    schoolName: 'EduLinCore Demo Combined School',
    identity: 'demo.head@edulincore.com',
    password: 'demo123',
  },
];

function formatSchoolChoice(s: PartnerSchool): string {
  const parts = [s.schoolName];
  if (s.schoolCode) parts.push(`Code: ${s.schoolCode}`);
  if (s.district || s.province) {
    parts.push([s.district, s.province].filter(Boolean).join(', '));
  }
  return parts.join(' · ');
}

export function SchoolLoginPage({ onNavigate, initialRole }: SchoolLoginPageProps) {
  const { idToken, completePortalLogin } = useAuth();
  const [role, setRole] = useState<string>(initialRole || '');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [identity, setIdentity] = useState('');
  const [password, setPassword] = useState('');
  const [schoolsList, setSchoolsList] = useState<PartnerSchool[]>([]);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialRole) {
      setRole(initialRole);
    }
  }, [initialRole]);

  useEffect(() => {
    apiRequest<{ partnerSchools: PartnerSchool[]; demoSchools?: PartnerSchool[] }>('/api/public/landing')
      .then((res) =>
        setSchoolsList([...(res.partnerSchools || []), ...(res.demoSchools || [])])
      )
      .catch(() => {});
  }, []);

  const filteredSchools = useMemo(() => {
    const q = schoolSearch.trim().toLowerCase();
    if (!q) return schoolsList;
    return schoolsList.filter(
      (s) =>
        s.schoolName.toLowerCase().includes(q) ||
        (s.schoolCode || '').toLowerCase().includes(q) ||
        (s.district || '').toLowerCase().includes(q) ||
        (s.province || '').toLowerCase().includes(q)
    );
  }, [schoolsList, schoolSearch]);

  const selectedSchoolObj = useMemo(() => {
    if (selectedSchoolId) {
      return schoolsList.find((s) => String(s.id) === selectedSchoolId) || null;
    }
    return null;
  }, [schoolsList, selectedSchoolId]);

  const headerMeta =
    (role && ROLE_TITLES[role as PortalRole]) || {
      title: 'School Portal Login',
      subtitle: 'Sign in to your school account',
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const chosenId = selectedSchoolObj?.id || (filteredSchools.length === 1 ? filteredSchools[0].id : undefined);
    const chosenCode = selectedSchoolObj?.schoolCode || undefined;
    const chosenName = selectedSchoolObj?.schoolName || schoolSearch.trim();

    if (!chosenId && !chosenName) {
      setError('Please select your school or enter its Center Code.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        authToken?: string;
        requiresReset: boolean;
        portalSession: PortalSession;
      }>('/api/auth/school-login', {
        method: 'POST',
        token: idToken,
        body: {
          role,
          schoolId: chosenId,
          schoolCode: chosenCode,
          schoolName: chosenName,
          identity,
          password,
          rememberDevice,
        },
      });

      completePortalLogin(res.portalSession, res.authToken);
      if (res.requiresReset) {
        onNavigate('/auth/force_new_password');
      } else {
        const mapped = res.portalSession.role === 'school_it' ? 'it' : res.portalSession.role;
        onNavigate(`/${mapped}/dashboard`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
      <AuthCardFrame className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-7">
        <div className="text-center mb-5">
          <img
            src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
            alt="EduLinCore"
            className="h-12 w-auto mx-auto mb-2.5 object-contain"
          />
          <h1 className="text-xl font-extrabold text-slate-800">{headerMeta.title}</h1>
          <p className="text-xs text-slate-500 mt-1">{headerMeta.subtitle}</p>
        </div>

        <AlertBanner
          visible={Boolean(error)}
          className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
        >
          {error}
        </AlertBanner>

        <QuickAccessAuthPanel
          preferredRole={role || undefined}
          rememberDevice={rememberDevice}
          onSuccess={(session) => onNavigate(getDashboardPathForSession(session))}
          onError={setError}
        />

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              1. Who are you signing in as?
            </label>
            <select
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            >
              <option value="">-- Choose Your Role --</option>
              <option value="student">Student / Pupil</option>
              <option value="parent">Parent / Guardian</option>
              <option value="teacher">Teacher</option>
              <option value="school_it">Senior / Assistant School IT</option>
              <option value="headteacher">Headteacher</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              2. Select Your School (by Name, Center Code, or District)
            </label>
            <input
              type="text"
              value={schoolSearch}
              onChange={(e) => {
                setSchoolSearch(e.target.value);
                if (selectedSchoolId) setSelectedSchoolId('');
              }}
              placeholder="Filter by school name, center code, or district..."
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
            <select
              required={!schoolSearch.trim()}
              value={selectedSchoolId}
              onChange={(e) => {
                const idVal = e.target.value;
                setSelectedSchoolId(idVal);
                const found = schoolsList.find((s) => String(s.id) === idVal);
                if (found) setSchoolSearch(found.schoolName);
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            >
              <option value="">
                {filteredSchools.length === 0
                  ? '-- No matching schools found --'
                  : `-- Select School (${filteredSchools.length}) --`}
              </option>
              {filteredSchools.map((s) => (
                <option key={s.id} value={s.id}>
                  {formatSchoolChoice(s)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              3. {role === 'student' ? 'Student ID Number or Full Name' : 'Email, Phone Number, or Full Name'}
            </label>
            <input
              type="text"
              required
              value={identity}
              onChange={(e) => setIdentity(e.target.value)}
              placeholder={role === 'student' ? 'e.g. 2650093' : 'e.g. name@school.zm or 097...'}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
          </div>

          <AnimatePresence mode="wait">
            {role !== 'student' ? (
              <motion.div
                key="password-field"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EASE_SETTLE }}
              >
                <label className="block text-xs font-semibold text-slate-700 mb-1">4. Password</label>
                <PasswordInput
                  required={role !== 'student'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />
              </motion.div>
            ) : (
              <motion.p
                key="student-hint"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: EASE_SETTLE }}
                className="text-xs text-blue-800 bg-blue-50 border border-blue-200 rounded-lg p-2.5"
              >
                No password needed for pupils or students — just enter your Student ID Number or Full Name above.
              </motion.p>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between text-xs pt-0.5">
            <button
              type="button"
              onClick={() => onNavigate('/auth/forgot_password')}
              className="text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              Forgot Password?
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('/debs')}
                className="text-[#1e3a8a] font-semibold hover:underline cursor-pointer"
              >
                DEBS
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => onNavigate('/district-admin')}
                className="text-[#1e3a8a] font-semibold hover:underline cursor-pointer"
              >
                District Admin
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => onNavigate('/peo')}
                className="text-[#1e3a8a] font-semibold hover:underline cursor-pointer"
              >
                PEO
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="text-slate-600 font-semibold hover:underline cursor-pointer"
              >
                Super Admin &rarr;
              </button>
            </div>
          </div>

          <RememberDeviceCheckbox checked={rememberDevice} onChange={setRememberDevice} />

          <button
            type="submit"
            disabled={submitting}
            className="edulin-btn w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-xs disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In to Portal'}
          </button>
        </form>

        {/* Quick Demo Fill */}
        <div className="mt-5 pt-4 border-t border-slate-200">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Quick-Fill Demo School Accounts</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((d) => (
              <button
                key={d.role}
                type="button"
                onClick={() => {
                  const demoSchool = schoolsList.find(
                    (s) => s.schoolName.toLowerCase() === d.schoolName.toLowerCase()
                  );
                  setRole(d.role);
                  setSelectedSchoolId(demoSchool ? String(demoSchool.id) : '');
                  setSchoolSearch(d.schoolName);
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

        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => onNavigate('/home')}
            className="font-semibold text-slate-500 hover:underline cursor-pointer"
          >
            &larr; Back to Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/demo/school')}
            className="font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            Open Client Demo Sandbox &rarr;
          </button>
        </div>
      </AuthCardFrame>
    </div>
  );
}
