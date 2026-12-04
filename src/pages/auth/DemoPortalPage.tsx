import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Landmark,
  LogIn,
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
  category: 'school' | 'district_province';
  variant?: 'combined' | 'primary';
  title: string;
  shortLabel: string;
  subtitle: string;
  schoolOrDistrict: string;
  identity: string;
  password: string;
  sharePath: string;
  portalPath: string;
  dashboardPath: string;
  icon: React.ReactNode;
}

const DEMO_TILES: DemoRoleTile[] = [
  {
    key: 'student',
    role: 'student',
    category: 'school',
    variant: 'combined',
    title: 'Student Self-Service Demo',
    shortLabel: 'Student',
    subtitle: 'Student view with instant term marks, position standing, and report card PDF.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: '2610001 (No password)',
    password: '',
    sharePath: '/demo/student',
    portalPath: '/student',
    dashboardPath: '/student/dashboard',
    icon: <Award className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'parent',
    role: 'parent',
    category: 'school',
    variant: 'combined',
    title: 'Parent / Guardian Demo',
    shortLabel: 'Parent',
    subtitle: 'View child progress across terms and print official school report cards.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.parent@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/parent',
    portalPath: '/parent',
    dashboardPath: '/parent/dashboard',
    icon: <Users className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'teacher',
    role: 'teacher',
    category: 'school',
    variant: 'combined',
    title: 'Teacher Marks Demo',
    shortLabel: 'Teacher',
    subtitle: 'Fast mark entry, pending vs saved sorting, Excel mark upload, and class analysis.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.teacher@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/teacher',
    portalPath: '/teacher',
    dashboardPath: '/teacher/dashboard',
    icon: <BookOpen className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'school_it',
    role: 'school_it',
    category: 'school',
    variant: 'combined',
    title: 'Senior School IT Demo',
    shortLabel: 'School IT',
    subtitle: 'Grades, classes, subjects, teacher allocations, Excel imports, and report cards.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.it@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/it',
    portalPath: '/it',
    dashboardPath: '/it/dashboard',
    icon: <GraduationCap className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'headteacher',
    role: 'headteacher',
    category: 'school',
    variant: 'combined',
    title: 'Headteacher Demo',
    shortLabel: 'Headteacher',
    subtitle: 'Term analytics, staff oversight, student enrollment, and school IT management.',
    schoolOrDistrict: 'EduLinCore Demo Combined School',
    identity: 'demo.head@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/headteacher',
    portalPath: '/headteacher',
    dashboardPath: '/headteacher/dashboard',
    icon: <ShieldCheck className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'debs',
    role: 'debs',
    category: 'district_province',
    title: 'DEBS Office Demo',
    shortLabel: 'DEBS',
    subtitle: 'District school comparisons, subject grades, gender disparities, and absenteeism.',
    schoolOrDistrict: 'Demo District Education Office',
    identity: 'demo.debs@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/debs',
    portalPath: '/debs',
    dashboardPath: '/debs/dashboard',
    icon: <Building2 className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'district_admin',
    role: 'district_admin',
    category: 'district_province',
    title: 'District System Admin Demo',
    shortLabel: 'District Admin',
    subtitle:
      'District school registry, readiness checks, DEBS/Headteacher/School IT provisioning & password resets.',
    schoolOrDistrict: 'Demo District System Administration',
    identity: 'demo.districtadmin@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/district-admin',
    portalPath: '/district-admin',
    dashboardPath: '/district-admin/dashboard',
    icon: <Shield className="w-5 h-5 text-[#1e3a8a]" />,
  },
  {
    key: 'peo',
    role: 'peo',
    category: 'district_province',
    title: 'PEO Provincial Office Demo',
    shortLabel: 'PEO',
    subtitle: 'Province-wide district comparison, 2025–2026 trends, compliance audit & policy directives.',
    schoolOrDistrict: 'Demo Province Provincial Education Office',
    identity: 'demo.peo@edulincore.com',
    password: 'demo123',
    sharePath: '/demo/peo',
    portalPath: '/peo',
    dashboardPath: '/peo/dashboard',
    icon: <Landmark className="w-5 h-5 text-[#1e3a8a]" />,
  },
];

const ALL_PORTAL_LINKS = [
  { label: 'Home Page', path: '/home' },
  { label: 'All Demo Portals', path: '/demo' },
  { label: 'School Demo Hub', path: '/demo/school' },
  { label: 'School Portal Sign-In', path: '/school' },
  { label: 'Student Sign-In', path: '/student' },
  { label: 'Parent Sign-In', path: '/parent' },
  { label: 'Teacher Sign-In', path: '/teacher' },
  { label: 'Senior / Assistant IT Sign-In', path: '/it' },
  { label: 'Headteacher Sign-In', path: '/headteacher' },
  { label: 'DEBS Office Sign-In', path: '/debs' },
  { label: 'District Admin Sign-In', path: '/district-admin' },
  { label: 'PEO Provincial Sign-In', path: '/peo' },
  { label: 'Super Admin Sign-In', path: '/admin' },
];

export function DemoPortalPage({ onNavigate, focusRole = null }: DemoPortalPageProps) {
  const { idToken, completePortalLogin } = useAuth();
  const [launchingKey, setLaunchingKey] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [requestModalOpen, setRequestModalOpen] = useState(false);

  const handleSpaLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };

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

  const isSchoolFocus = focusRole === 'school';
  const schoolTiles = DEMO_TILES.filter((t) => t.category === 'school');

  const secondaryTiles = focusedTile
    ? DEMO_TILES.filter((t) => t.key !== focusedTile.key)
    : DEMO_TILES;

  const renderTileCard = (tile: DemoRoleTile) => (
    <div
      key={tile.key}
      className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-[#1e3a8a] transition-colors"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <a
            href={tile.sharePath}
            onClick={(e) => handleSpaLink(e, tile.sharePath)}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="p-2 rounded-lg bg-blue-50 shrink-0">{tile.icon}</div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1e3a8a] transition-colors">
                {tile.title}
              </h3>
              <div className="text-[11px] text-slate-500">{tile.schoolOrDistrict}</div>
            </div>
          </a>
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

      <div className="space-y-2">
        <a
          href={tile.dashboardPath}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
              e.preventDefault();
              if (launchingKey === null) {
                void launchDemo(tile);
              }
            }
          }}
          aria-disabled={launchingKey !== null}
          className={`edulin-btn w-full py-2.5 px-3 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            launchingKey !== null ? 'opacity-60 pointer-events-none' : ''
          }`}
        >
          <span>{launchingKey === tile.key ? 'Opening Page...' : 'Open Live Demo Page'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </a>

        <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-semibold">
          <a
            href={tile.sharePath}
            onClick={(e) => handleSpaLink(e, tile.sharePath)}
            className="text-blue-700 hover:underline inline-flex items-center gap-1 truncate"
          >
            <ExternalLink className="w-3 h-3 shrink-0" />
            <span>Demo Page ({tile.sharePath})</span>
          </a>
          <a
            href={tile.portalPath}
            onClick={(e) => handleSpaLink(e, tile.portalPath)}
            className="text-slate-600 hover:text-[#1e3a8a] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <LogIn className="w-3 h-3 shrink-0" />
            <span>Sign-In ({tile.portalPath})</span>
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Bar */}
        <AuthCardFrame className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-start gap-4">
              <a
                href="/home"
                onClick={(e) => handleSpaLink(e, '/home')}
                className="shrink-0"
              >
                <img
                  src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
                  alt="EduLinCore"
                  className="h-11 w-auto object-contain"
                />
              </a>
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Interactive Client Evaluation
                </div>
                <h1 className="text-2xl font-extrabold text-[#1e3a8a] mt-0.5">
                  EduLinCore Live Demo Portal
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                  Test real workflows with sample schools, pupils, marks, and district reports. All
                  links below open their live demo pages or dedicated portal sign-in pages directly.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setRequestModalOpen(true)}
                className="edulin-btn px-4 py-2.5 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Request Institutional Setup
              </button>
              <a
                href="/home"
                onClick={(e) => handleSpaLink(e, '/home')}
                className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold whitespace-nowrap inline-flex items-center"
              >
                &larr; Home
              </a>
            </div>
          </div>

          {/* Direct Quick Links Bar to Every Demo Page */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-bold text-slate-500 uppercase tracking-wider text-[11px] mr-1">
              Demo Pages:
            </span>
            <a
              href="/demo"
              onClick={(e) => handleSpaLink(e, '/demo')}
              className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                focusRole === null
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#1e3a8a] hover:text-[#1e3a8a]'
              }`}
            >
              All Roles
            </a>
            <a
              href="/demo/school"
              onClick={(e) => handleSpaLink(e, '/demo/school')}
              className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                isSchoolFocus
                  ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#1e3a8a] hover:text-[#1e3a8a]'
              }`}
            >
              School Portals
            </a>
            {DEMO_TILES.map((tile) => {
              const active = focusRole === tile.role;
              return (
                <a
                  key={tile.key}
                  href={tile.sharePath}
                  onClick={(e) => handleSpaLink(e, tile.sharePath)}
                  className={`px-2.5 py-1 rounded-md border font-semibold transition-colors ${
                    active
                      ? 'bg-[#1e3a8a] text-white border-[#1e3a8a]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#1e3a8a] hover:text-[#1e3a8a]'
                  }`}
                >
                  {tile.shortLabel}
                </a>
              );
            })}
          </div>

          <AlertBanner
            visible={Boolean(error)}
            className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
          >
            {error}
          </AlertBanner>
        </AuthCardFrame>

        {/* Highlighted Card when opened via /demo/school */}
        {isSchoolFocus && (
          <div className="bg-white border-2 border-[#1e3a8a] rounded-xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700">
                  <GraduationCap className="w-4 h-4" />
                  <span>School Portals Live Demo</span>
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  EduLinCore Demo Combined School (All 5 School Portals)
                </h2>
                <p className="text-sm text-slate-600 max-w-2xl">
                  Choose any school portal below to open its live dashboard page directly, or visit
                  the combined{' '}
                  <a
                    href="/school"
                    onClick={(e) => handleSpaLink(e, '/school')}
                    className="font-semibold text-[#1e3a8a] hover:underline"
                  >
                    School Login Page (/school)
                  </a>
                  .
                </p>
              </div>
              <a
                href="/school"
                onClick={(e) => handleSpaLink(e, '/school')}
                className="shrink-0 px-4 py-2.5 rounded-lg border border-[#1e3a8a] text-[#1e3a8a] hover:bg-blue-50 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Open /school Login Page</span>
              </a>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {schoolTiles.map((tile) => (
                <a
                  key={tile.key}
                  href={tile.dashboardPath}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                      e.preventDefault();
                      if (launchingKey === null) {
                        void launchDemo(tile);
                      }
                    }
                  }}
                  className="edulin-btn px-3.5 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <span>
                    {launchingKey === tile.key ? `Opening ${tile.shortLabel}...` : `Open ${tile.shortLabel} Page`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>
        )}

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
              <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-semibold">
                <a
                  href={focusedTile.portalPath}
                  onClick={(e) => handleSpaLink(e, focusedTile.portalPath)}
                  className="text-blue-700 hover:underline inline-flex items-center gap-1"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Go to {focusedTile.shortLabel} Sign-In Page ({focusedTile.portalPath})</span>
                </a>
                <a
                  href="/demo"
                  onClick={(e) => handleSpaLink(e, '/demo')}
                  className="text-slate-600 hover:text-[#1e3a8a] hover:underline"
                >
                  View All Demo Pages &rarr;
                </a>
              </div>
            </div>

            <a
              href={focusedTile.dashboardPath}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  if (launchingKey === null) {
                    void launchDemo(focusedTile);
                  }
                }
              }}
              aria-disabled={launchingKey !== null}
              className={`edulin-btn shrink-0 px-6 py-3 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                launchingKey !== null ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              <span>
                {launchingKey === focusedTile.key
                  ? 'Opening Demo...'
                  : `Open ${focusedTile.title}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        )}

        {/* All Demo Roles Grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              {focusedTile
                ? 'Explore Other Demo Roles'
                : isSchoolFocus
                ? 'School & Governance Demo Accounts'
                : 'Choose a Demo Account to Launch'}
            </h2>
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              <span>One-click sandbox entry</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {secondaryTiles.map(renderTileCard)}
          </div>
        </div>

        {/* Direct Links Directory to Every Portal & Page */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Direct Links to All EduLinCore Pages
              </h3>
              <p className="text-xs text-slate-500">
                Jump straight to any sign-in portal, demo hub, or home page.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {ALL_PORTAL_LINKS.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleSpaLink(e, item.path)}
                className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-[#1e3a8a] text-xs font-semibold text-slate-700 hover:text-[#1e3a8a] flex items-center justify-between gap-2 transition-colors"
              >
                <span className="truncate">{item.label}</span>
                <ArrowRight className="w-3 h-3 shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        </div>

        {/* Full Institutional Onboarding Notice Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              Ready for Your School or District Full Setup?
            </h3>
            <p className="text-xs text-slate-600">
              EduLinCore is completely free. Request institutional onboarding and custom school
              workspace activation from the Super Admin.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs font-semibold text-[#1e3a8a]">
              <a href="tel:+260977323918" className="inline-flex items-center gap-1.5 hover:underline">
                <Phone className="w-3.5 h-3.5" />
                <span>+260 977 323 918</span>
              </a>
              <a href="mailto:admin@edulincore.com" className="inline-flex items-center gap-1.5 hover:underline">
                <Mail className="w-3.5 h-3.5" />
                <span>admin@edulincore.com</span>
              </a>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setRequestModalOpen(true)}
            className="shrink-0 px-4 py-2.5 rounded-lg border border-[#1e3a8a] text-[#1e3a8a] hover:bg-blue-50 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            Request Institutional Setup &rarr;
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
