import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  GraduationCap,
  KeyRound,
  Landmark,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { DemoRequestModal } from '../../components/DemoRequestModal.tsx';
import { AlertBanner, AuthCardFrame } from '../../components/MotionPrimitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiRequest } from '../../lib/api.ts';
import { PortalRole, PortalSession } from '../../types/edulincore.ts';

interface DemoPortalPageProps {
  onNavigate: (path: string) => void;
  focusRole?: PortalRole | 'school' | null;
}

interface DemoRoleTile {
  key: string;
  role: Exclude<PortalRole, 'admin'>;
  variant?: 'combined' | 'primary';
  title: string;
  subtitle: string;
  schoolOrDistrict: string;
  identity: string;
  password: string;
  sharePath: string;
  icon: React.ReactNode;
}

const DEMO_TILES: DemoRoleTile[] = [
  {
    key: 'student',
    role: 'student',
    variant: 'combined',
    title: 'Student Self-Service Demo',
    subtitle: 'Student view with instant term marks, position standing, and report card PDF.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: '2610001 (No password)',
    password: '',
    sharePath: '/demo/student',
    icon: <Award className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'parent',
    role: 'parent',
    variant: 'combined',
    title: 'Parent / Guardian Demo',
    subtitle: 'View child progress across terms and print official school report cards.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.parent@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/parent',
    icon: <Users className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'teacher',
    role: 'teacher',
    variant: 'combined',
    title: 'Teacher Marks Demo',
    subtitle: 'Fast mark entry, pending vs saved sorting, Excel mark upload, and class analysis.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.teacher@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/teacher',
    icon: <BookOpen className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'school_it',
    role: 'school_it',
    variant: 'combined',
    title: 'Senior School IT Demo',
    subtitle: 'Grades, classes, subjects, teacher allocations, Excel imports, and report cards.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.it@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/it',
    icon: <GraduationCap className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'headteacher',
    role: 'headteacher',
    variant: 'combined',
    title: 'Headteacher Demo',
    subtitle: 'Term analytics, staff oversight, student enrollment, and school IT management.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.head@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/headteacher',
    icon: <ShieldCheck className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'debs',
    role: 'debs',
    title: 'DEBS Office Demo',
    subtitle: 'District school comparisons, subject grades, gender disparities, and absenteeism.',
    schoolOrDistrict: 'Demo District Education Office',
    identity: 'demo.debs@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/debs',
    icon: <Building2 className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'district_admin',
    role: 'district_admin',
    title: 'District System Admin Demo',
    subtitle:
      'District school registry, readiness checks, DEBS/Headteacher/School IT provisioning & password resets.',
    schoolOrDistrict: 'Demo District System Administration',
    identity: 'demo.districtadmin@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/district-admin',
    icon: <Shield className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'peo',
    role: 'peo',
    title: 'PEO Provincial Office Demo',
    subtitle: 'Province-wide district comparison, 2025–2026 trends, compliance audit & policy directives.',
    schoolOrDistrict: 'Demo Province Provincial Education Office',
    identity: 'demo.peo@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/peo',
    icon: <Landmark className="w-5 h-5 text-[#1e3a8a]" />,
  },
];

export function DemoPortalPage({ onNavigate, focusRole = null }: DemoPortalPageProps) {
  const { idToken, completePortalLogin } = useAuth();
  const [launchingKey, setLaunchingKey] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  const launchDemo = async (tile: DemoRoleTile) => {
    setError('');
    setLaunchingKey(tile.key);
    try {
      const res = await apiRequest<{
        success: boolean;
        authToken?: string;
        portalSession: PortalSession;
      }>('/api/auth/demo-login', {
        method: 'POST',
        token: idToken,
        body: {
          role: tile.role,
          variant: tile.variant || 'combined',
        },
      });
      completePortalLogin(res.portalSession, res.authToken);
      const segment = res.portalSession.role === 'school_it' ? 'it' : res.portalSession.role;
      onNavigate(`/${segment}/dashboard`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to launch demo session.');
    } finally {
      setLaunchingKey(null);
    }
  };

  const focusedTile =
    focusRole && focusRole !== 'school'
      ? DEMO_TILES.find((t) => t.role === focusRole) ?? null
      : null;

  const secondaryTiles = focusedTile
    ? DEMO_TILES.filter((t) => t.key !== focusedTile.key)
    : DEMO_TILES;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <AuthCardFrame className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-4">
              <img
                src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
                alt="EduLinCore"
                className="h-11 w-auto object-contain shrink-0"
              />
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Interactive Client Evaluation
                </div>
                <h1 className="text-2xl font-extrabold text-[#1e3a8a] mt-0.5">
                  EduLinCore Live Demo Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                  Test real workflows with sample schools, pupils, marks, and district reports. To
                  request the full licensed version for your school, district, or province, contact
                  the Super Admin.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setRequestModalOpen(true)}
                className="edulin-btn px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Request Full Version
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/home')}
                className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                &larr; Home
              </button>
            </div>
          </div>

          <AlertBanner
            visible={Boolean(error)}
            className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
          >
            {error}
          </AlertBanner>
        </AuthCardFrame>

        {/* Highlighted Card when opened via direct share link like /demo/debs or /demo/teacher */}
        {focusedTile && (
          <div className="bg-white border-2 border-[#1e3a8a] rounded-xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                {focusedTile.icon}
                <span>Invited Demo Portal</span>
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">{focusedTile.title}</h2>
              <p className="text-sm text-slate-600 max-w-xl">{focusedTile.subtitle}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                <span>
                  <strong className="text-slate-700">Institution:</strong>{' '}
                  {focusedTile.schoolOrDistrict}
                </span>
                <span>
                  <strong className="text-slate-700">Login ID:</strong>{' '}
                  <code className="font-mono text-slate-800">{focusedTile.identity}</code>
                </span>
                {focusedTile.password && (
                  <span>
                    <strong className="text-slate-700">Password:</strong>{' '}
                    <code className="font-mono text-slate-800">{focusedTile.password}</code>
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={launchingKey !== null}
              onClick={() => launchDemo(focusedTile)}
              className="edulin-btn shrink-0 px-6 py-3 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <span>
                {launchingKey === focusedTile.key ? 'Opening Demo...' : `Launch ${focusedTile.title}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* All Demo Roles Grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              {focusedTile ? 'Explore Other Demo Roles' : 'Choose a Demo Account to Launch'}
            </h2>
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>One-click sandbox entry</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {secondaryTiles.map((tile) => (
              <div
                key={tile.key}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#1e3a8a] transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-blue-50 shrink-0">{tile.icon}</div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{tile.title}</h3>
                      <div className="text-[11px] text-slate-500">{tile.schoolOrDistrict}</div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{tile.subtitle}</p>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-0.5">
                    <div>
                      <span className="text-slate-500">ID:</span>{' '}
                      <code className="font-mono text-slate-800">{tile.identity}</code>
                    </div>
                    {tile.password && (
                      <div>
                        <span className="text-slate-500">Password:</span>{' '}
                        <code className="font-mono text-slate-800">{tile.password}</code>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={launchingKey !== null}
                  onClick={() => launchDemo(tile)}
                  className="edulin-btn w-full py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <span>
                    {launchingKey === tile.key ? 'Launching...' : 'Launch Live Demo'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Full Version Notice Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              Ready for Your School or District Full Version?
            </h3>
            <p className="text-xs text-slate-600">
              To request full institutional activation, onboarding, and custom school setup, please
              contact the Super Admin.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs font-semibold text-[#1e3a8a]">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" />
                <span>+260 977 323 918</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                <span>admin@edulincore.com</span>
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRequestModalOpen(true)}
            className="shrink-0 px-4 py-2.5 rounded-lg border border-[#1e3a8a] text-[#1e3a8a] hover:bg-blue-50 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Request Full Version &rarr;
          </button>
        </div>
      </div>

      <DemoRequestModal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        defaultRoleUsed={focusRole || 'demo_launcher'}
      />
    </div>
  );
}
