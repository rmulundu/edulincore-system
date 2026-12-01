import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  EASE_SETTLE,
  PageTransition,
  StaggerGroup,
  StaggerItem,
} from '../components/MotionPrimitives.tsx';
import { apiRequest } from '../lib/api.ts';
import { PartnerSchool, PricingPlan } from '../types/edulincore.ts';

interface HomePageProps {
  onNavigate: (path: string) => void;
}

const DEFAULT_PARTNERS = [
  { schoolName: 'Mansa Secondary School', district: 'Mansa District', province: 'Luapula Province' },
  { schoolName: 'Mansa Basic School', district: 'Mansa District', province: 'Luapula Province' },
  { schoolName: 'Batoka Day Secondary School', district: 'Choma District', province: 'Southern Province' },
  { schoolName: 'Matanda Secondary School', district: 'Mansa District', province: 'Luapula Province' },
  { schoolName: 'Chanama Day Secondary School', district: 'Mafinga District', province: 'Muchinga Province' },
  { schoolName: 'Kombaniya Secondary School', district: 'Mansa District', province: 'Luapula Province' },
  { schoolName: 'Kalaba Secondary School', district: 'Mansa District', province: 'Luapula Province' },
  { schoolName: 'Ipusukilo Secondary School', district: 'Mufulira District', province: 'Copperbelt Province' },
  { schoolName: 'Don Bosco Secondary School', district: 'Mansa District', province: 'Luapula Province' },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const [activeSection, setActiveSection] = useState<'home' | 'features' | 'pricing' | 'about' | 'contact'>('home');
  const [partners, setPartners] = useState<Array<{ schoolName: string; district: string | null; province: string | null }>>(DEFAULT_PARTNERS);
  const [plans, setPlans] = useState<PricingPlan[]>([]);

  useEffect(() => {
    apiRequest<{ partnerSchools: PartnerSchool[]; pricingPlans: PricingPlan[] }>('/api/public/landing')
      .then((res) => {
        if (res.partnerSchools?.length) {
          const merged = [
            ...res.partnerSchools.map((s) => ({
              schoolName: s.schoolName,
              district: s.district ? `${s.district} District` : '',
              province: s.province ? `${s.province} Province` : '',
            })),
            ...DEFAULT_PARTNERS.filter(
              (d) => !res.partnerSchools.some((p) => p.schoolName.toLowerCase() === d.schoolName.toLowerCase())
            ),
          ];
          setPartners(merged);
        }
        if (res.pricingPlans?.length) setPlans(res.pricingPlans);
      })
      .catch(() => {
        // Keep defaults gracefully
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveSection('home')}
            className="flex items-center text-left cursor-pointer shrink-0"
          >
            <img
              src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
              alt="EduLinCore"
              className="h-10 w-auto object-contain"
            />
          </button>

          <nav className="flex flex-wrap items-center gap-4 sm:gap-6 text-sm font-semibold text-slate-600">
            {(['home', 'features', 'pricing', 'about', 'contact'] as const).map((tab) => {
              const active = activeSection === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveSection(tab)}
                  className={`relative py-1 capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'text-[#1e3a8a]' : 'hover:text-[#1e3a8a]'
                  }`}
                >
                  {tab}
                  {active && (
                    <motion.span
                      layoutId="home-nav-underline"
                      transition={{ type: 'spring', stiffness: 460, damping: 35 }}
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#1e3a8a]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => onNavigate('/school')}
            className="edulin-btn hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            Portal Login &rarr;
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <PageTransition transitionKey={activeSection}>
        {activeSection === 'home' && (
          <div className="space-y-10 text-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_SETTLE }}
            >
              <motion.img
                src="/assets/aistudio/edulincore-mark_8483b783.svg"
                alt="EduLinCore Mark"
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.24, ease: EASE_SETTLE }}
                className="h-14 w-14 mx-auto mb-4 object-contain"
              />
              <h1 className="text-3xl sm:text-5xl font-extrabold text-[#1e3a8a] tracking-tight">
                EduLinCore Technologies
              </h1>
              <p className="mt-1.5 text-sm sm:text-base font-bold text-blue-600 uppercase tracking-widest">
                Innovating your digital future
              </p>
              <h2 className="mt-5 text-2xl sm:text-3xl font-bold text-slate-800">
                Student Results Management System
              </h2>
              <p className="mt-3 text-slate-600 max-w-2xl mx-auto leading-relaxed">
                Make school results management effortless. Built for Zambian primary and secondary
                schools with instant report cards, parent &amp; student access, score sheets, and
                comprehensive academic analytics.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/school')}
                  className="edulin-btn w-full sm:w-44 px-4 py-3 rounded-lg bg-[#1e3a8a] text-white font-semibold text-sm shadow-sm hover:bg-blue-950 cursor-pointer whitespace-nowrap"
                >
                  School Portal Login &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/debs')}
                  className="edulin-btn w-full sm:w-40 px-4 py-3 rounded-lg bg-blue-50 text-[#1e3a8a] border border-blue-200 font-semibold text-sm hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  DEBS Login &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/district-admin')}
                  className="edulin-btn w-full sm:w-40 px-4 py-3 rounded-lg bg-blue-50 text-[#1e3a8a] border border-blue-200 font-semibold text-sm hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  District Admin &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/peo')}
                  className="edulin-btn w-full sm:w-44 px-4 py-3 rounded-lg bg-blue-50 text-[#1e3a8a] border border-blue-200 font-semibold text-sm hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                >
                  PEO Office Login &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="edulin-btn w-full sm:w-40 px-4 py-3 rounded-lg bg-white text-[#1e3a8a] border border-[#1e3a8a] font-semibold text-sm hover:bg-blue-50 cursor-pointer whitespace-nowrap"
                >
                  Super Admin &rarr;
                </button>
              </div>
              <div className="mt-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/demo')}
                  className="edulin-btn inline-flex items-center justify-center px-5 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-[#1e3a8a] cursor-pointer"
                >
                  Click for DEMO
                </button>
              </div>
            </motion.div>

            {/* Partner Schools Marquee */}
            <div className="bg-white border border-slate-200 rounded-xl py-4 shadow-xs text-left overflow-hidden">
              <div className="px-5 pb-3 mb-3 border-b border-slate-100 flex items-center gap-2 text-xs font-bold text-[#1e3a8a] uppercase tracking-wider">
                <GraduationCap className="w-4 h-4" />
                <span>Proudly Empowering Partner Schools Across Zambia</span>
              </div>
              <div className="overflow-hidden">
                <div className="edulin-marquee-track gap-4 px-5">
                  {[...partners, ...partners].map((p, idx) => (
                    <div
                      key={`${p.schoolName}-${idx}`}
                      className="shrink-0 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 min-w-[230px]"
                    >
                      <div className="font-bold text-slate-800 text-sm">{p.schoolName}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {[p.district, p.province].filter(Boolean).join(', ') || 'Zambia'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Integrated Portals Grid */}
            <div className="space-y-4">
              <div className="text-left">
                <h3 className="text-lg font-extrabold text-slate-900">Choose Your Portal</h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  Select your role below to go straight to your dedicated sign-in page.
                </p>
              </div>
              <StaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
                {[
                  {
                    icon: <Award className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'Student Self-Service Portal',
                    audience: 'For Pupils & Students',
                    path: '/student',
                    desc: 'Students log in directly using their Student ID to view term marks, class standing, and download official PDF report cards.',
                  },
                  {
                    icon: <Users className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'Parent & Guardian Portal',
                    audience: 'For Parents & Guardians',
                    path: '/parent',
                    desc: 'Parents securely monitor their children’s academic progress across terms and download official school report cards.',
                  },
                  {
                    icon: <BookOpen className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'Teacher Marks & Progress',
                    audience: 'For Class & Subject Teachers',
                    path: '/teacher',
                    desc: 'Fast Primary & Secondary marks entry with absent (X) handling, live grading, progress sheets, and class analysis.',
                  },
                  {
                    icon: <GraduationCap className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'Senior & Assistant School IT Hub',
                    audience: 'For Senior School IT & Assistant IT',
                    path: '/it',
                    desc: 'Configure grades, classes, subjects, register teachers, enroll students, link parents, and publish official report cards.',
                  },
                  {
                    icon: <ShieldCheck className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'Headteacher Portal',
                    audience: 'For Headteachers',
                    path: '/headteacher',
                    desc: 'Executive oversight of school results, term progress, mark completeness, promotions, DEBS follow-ups, and billing.',
                  },
                  {
                    icon: <Building2 className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'DEBS Office Portal',
                    audience: 'For District Academic Inspection',
                    path: '/debs',
                    desc: 'Compare district schools by grade and subject, spot weak subjects, track attendance, and monitor exam submissions.',
                  },
                  {
                    icon: <Shield className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'District System Admin Portal',
                    audience: 'For District Technical Operations',
                    path: '/district-admin',
                    desc: 'Register and verify district schools, provision DEBS, Headteachers & School IT, run readiness checks, and reset passwords.',
                  },
                  {
                    icon: <Landmark className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'Provincial Education Office (PEO)',
                    audience: 'For Provincial Policy Oversight',
                    path: '/peo',
                    desc: 'Consolidate province-wide performance, compare districts, track multi-year gender trends, audit compliance, and issue directives.',
                  },
                  {
                    icon: <ShieldCheck className="w-5 h-5 text-[#1e3a8a]" />,
                    title: 'Super Admin',
                    audience: 'Highest National Governance',
                    path: '/admin',
                    desc: 'Highest-level governance over pricing plans, licensing & billing, PEO & District System Admins, demos, and national audit logs.',
                  },
                ].map((card) => (
                  <StaggerItem key={card.title}>
                    <button
                      type="button"
                      onClick={() => onNavigate(card.path)}
                      className="edulin-interactive w-full h-full bg-white border border-slate-200 hover:border-[#1e3a8a] rounded-xl p-5 shadow-xs flex flex-col justify-between gap-3 text-left cursor-pointer group"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="p-2.5 rounded-lg bg-blue-50 shrink-0">{card.icon}</div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#1e3a8a] transition-colors">
                            {card.title}
                          </h3>
                          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{card.desc}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-semibold">
                        <span className="text-slate-500">{card.audience}</span>
                        <span className="text-[#1e3a8a]">Sign In &rarr;</span>
                      </div>
                    </button>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </div>

            {/* How Schools Get Started */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-left shadow-xs">
              <h3 className="text-base font-extrabold text-slate-900 mb-3">
                How Schools Work in 3 Simple Steps
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-bold text-[#1e3a8a]">1. Set Up Classes &amp; Staff</div>
                  <p className="text-slate-600 mt-1 leading-relaxed">
                    The School IT Officer registers grades, streams, teachers, and pupils (individually or via Excel upload).
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-bold text-[#1e3a8a]">2. Teachers Enter Marks</div>
                  <p className="text-slate-600 mt-1 leading-relaxed">
                    Teachers type scores or import spreadsheets for Test 1, Test 2, and End of Term with instant automatic grading.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="font-bold text-[#1e3a8a]">3. Publish &amp; Analyze</div>
                  <p className="text-slate-600 mt-1 leading-relaxed">
                    Report cards, master score sheets, and district insights update immediately for headteachers, parents, and pupils.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'features' && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-[#1e3a8a]">Built for Real Zambian Schools</h2>
              <p className="text-sm text-slate-600 mt-1">
                Every workflow is designed around authentic primary and secondary examination standards.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  icon: <FileSpreadsheet className="w-5 h-5 text-blue-700" />,
                  title: 'Authentic Primary & Secondary Grading',
                  points: [
                    'Primary Grades 1–7 & ECE: Excellent, Very Good, Good, Satisfactory, Fair, Unsatisfactory.',
                    'Secondary Forms 1–5 / Grades 8–12: Distinction (1–2), Merit (3–4), Credit (5–6), Satisfactory (7–8), Unsatisfactory (9).',
                    'Accurate Best-6 aggregate and absent (X) denominator rules.',
                  ],
                },
                {
                  icon: <CheckCircle2 className="w-5 h-5 text-emerald-700" />,
                  title: 'End-to-End School Lifecycle',
                  points: [
                    'Student enrollment with automatic ID generation and year-to-year class promotion.',
                    'Teacher subject & stream assignment enforcement so teachers only enter marks for their classes.',
                    'Instant printable/PDF report cards for IT officers, parents, and students.',
                  ],
                },
              ].map((sec) => (
                <div key={sec.title} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                  <div className="flex items-center gap-2.5">
                    {sec.icon}
                    <h3 className="font-bold text-slate-900">{sec.title}</h3>
                  </div>
                  <ul className="space-y-2 text-sm text-slate-600">
                    {sec.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="text-blue-600 font-bold">•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'pricing' && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-extrabold text-[#1e3a8a]">Simple Institutional Licensing</h2>
              <p className="text-sm text-slate-600 mt-1">
                Transparent plans for primary, secondary, and combined schools across Zambia.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {(plans.length > 0
                ? plans
                : [
                    {
                      id: 1,
                      planName: 'Primary School Termly',
                      planCode: 'PRI-TERM',
                      price: 450,
                      billingPeriod: 'term',
                      extraMonths: 0,
                      description: 'Full primary school marks, report cards, and class analytics.',
                    },
                    {
                      id: 2,
                      planName: 'Secondary School Termly',
                      planCode: 'SEC-TERM',
                      price: 850,
                      billingPeriod: 'term',
                      extraMonths: 0,
                      description: 'Complete secondary grading, Best-6 aggregate, score sheets & analytics.',
                    },
                    {
                      id: 3,
                      planName: 'Combined Institution Annual',
                      planCode: 'COMB-ANNUAL',
                      price: 2800,
                      billingPeriod: 'annual',
                      extraMonths: 1,
                      description: 'Unified primary + secondary campus license with priority support.',
                    },
                  ]
              ).map((plan) => (
                <div
                  key={plan.id}
                  className="edulin-interactive bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      {plan.planCode}
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 mt-1">{plan.planName}</h3>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-[#1e3a8a] tabular-nums">
                        ZMW {plan.price.toLocaleString()}
                      </span>
                      <span className="text-xs text-slate-500">/ {plan.billingPeriod}</span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">{plan.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('contact')}
                    className="edulin-btn mt-6 w-full py-2.5 rounded-lg bg-[#1e3a8a] text-white text-sm font-semibold hover:bg-blue-950 cursor-pointer"
                  >
                    Onboard Your School
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'about' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="text-2xl font-extrabold text-[#1e3a8a]">About EduLinCore Technologies</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              EduLinCore Technologies is a Zambian educational technology company founded in Mansa,
              Luapula Province. Our mission is to eliminate manual grading bottlenecks, prevent lost
              pupil records, and give headteachers, teachers, parents, and students reliable
              real-time access to academic results.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-xs text-slate-600">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-800 mb-1">Data Security &amp; Privacy</div>
                Every school and district operates in its own scoped workspace with role-based
                access across Super Admin, PEO, District System Admin, DEBS, Headteacher, Senior
                &amp; Assistant School IT, Teacher, Parent, and Student portals.
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-800 mb-1">Built for Reliable Access</div>
                Fast cloud database storage ensures student marks, report cards, and historical
                enrollments remain accessible across academic years.
              </div>
            </div>
          </div>
        )}

        {activeSection === 'contact' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-xl mx-auto space-y-4">
            <h2 className="text-2xl font-extrabold text-[#1e3a8a]">Contact &amp; School Onboarding</h2>
            <p className="text-sm text-slate-600">
              Ready to register your school on EduLinCore? Reach our Mansa support team directly:
            </p>
            <div className="space-y-3 text-sm text-slate-700 pt-2">
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#1e3a8a]" />
                <span>+260 977 323 918</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#1e3a8a]" />
                <span>support@edulincore.com</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#1e3a8a]" />
                <span>Mansa, Luapula Province, Zambia</span>
              </div>
            </div>
          </div>
        )}
        </PageTransition>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-5 px-4 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-3">
          <img
            src="/assets/aistudio/edulincore-mark_8483b783.svg"
            alt="EduLinCore"
            className="h-5 w-5 object-contain"
          />
          <span>EduLinCore &reg; {new Date().getFullYear()}. All Rights Reserved.</span>
          <span>|</span>
          <span>Support: 0977323918</span>
          <span>|</span>
          <button type="button" onClick={() => setActiveSection('about')} className="hover:underline cursor-pointer">
            Privacy &amp; Terms
          </button>
          <span>|</span>
          <button type="button" onClick={() => setActiveSection('contact')} className="hover:underline cursor-pointer">
            Contact Support
          </button>
        </div>
      </footer>
    </div>
  );
}
