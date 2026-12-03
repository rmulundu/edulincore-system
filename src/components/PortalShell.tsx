import React, { useEffect, useState } from 'react';
import { LogOut, Menu, ShieldCheck, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PortalSession } from '../types/edulincore.ts';
import { AccountSecurityModal } from './AccountSecurityModal.tsx';
import { DemoRequestModal } from './DemoRequestModal.tsx';
import { EASE_SETTLE, PageTransition } from './MotionPrimitives.tsx';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface PortalShellProps {
  session: PortalSession;
  portalLabel: string;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export function PortalShell({
  session,
  portalLabel,
  navItems,
  activeTab,
  onSelectTab,
  onLogout,
  children,
}: PortalShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);

  const activeNav = navItems.find((item) => item.id === activeTab);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Mobile Header */}
      <header className="no-print md:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/aistudio/edulincore-logo-horizontal_fa6dc964.svg"
            alt="EduLinCore"
            className="h-8 w-auto object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-500 truncate">{portalLabel}</div>
            {activeNav && (
              <div className="text-xs font-bold text-[#1e3a8a] truncate">{activeNav.label}</div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="edulin-btn p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Toggle Navigation Menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        aria-label="Portal Navigation"
        className={`no-print fixed inset-y-0 left-0 z-40 w-64 bg-[#1e3a8a] text-white flex flex-col shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] md:static md:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-5 py-4 border-b border-white/10">
          <img
            src="/assets/aistudio/edulincore-logo-horizontal-dark_e1a62c31.svg"
            alt="EduLinCore"
            className="h-10 w-auto object-contain"
          />
          <div className="text-xs text-blue-200 font-medium truncate mt-1.5">{portalLabel}</div>
        </div>

        <div className="px-4 py-3 bg-blue-950/40 border-b border-white/10">
          <div className="text-[11px] uppercase tracking-wider text-blue-300 font-semibold">
            {session.isDemo ? 'Demo Sandbox' : 'Signed In To'}
          </div>
          <div className="text-sm font-semibold text-white truncate mt-0.5">
            {session.schoolName}
          </div>
          <div
            className={`text-xs text-blue-200 truncate mt-0.5 ${
              session.role !== 'parent' ? 'uppercase' : ''
            }`}
          >
            {session.profile.fullName}
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 text-left cursor-pointer ${
                  active ? 'text-[#1e3a8a] font-semibold' : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="portal-active-nav"
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className="absolute inset-0 bg-white rounded-lg shadow-sm"
                  />
                )}
                <span className="relative z-10 shrink-0">{item.icon}</span>
                <span className="relative z-10 truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          {session.isDemo && (
            <button
              type="button"
              onClick={() => setRequestOpen(true)}
              className="edulin-btn w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Request Full Version</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSecurityOpen(true);
              setMobileOpen(false);
            }}
            className="edulin-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-blue-100 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span className="truncate">Device &amp; Social Security</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="edulin-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-red-200 hover:bg-red-500/20 hover:text-white cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Backdrop for mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_SETTLE }}
            className="no-print fixed inset-0 bg-slate-900/40 z-30 md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Slim Desktop Context Header */}
        <div className="no-print hidden md:flex items-center justify-between gap-4 bg-white border-b border-slate-200 px-6 lg:px-8 py-3">
          <div className="flex items-center gap-2 min-w-0 text-sm">
            <span className="text-slate-500 font-medium truncate">{portalLabel}</span>
            {activeNav && (
              <>
                <span className="text-slate-300" aria-hidden="true">/</span>
                <span className="font-bold text-[#1e3a8a] truncate">{activeNav.label}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0 text-xs text-slate-600">
            <span className="truncate max-w-[240px]">
              <strong
                className={`text-slate-800 ${session.role !== 'parent' ? 'uppercase' : ''}`}
              >
                {session.profile.fullName}
              </strong>{' '}
              &middot; {session.schoolName}
            </span>
            <button
              type="button"
              onClick={() => setSecurityOpen(true)}
              className="edulin-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#1e3a8a]" />
              <span>Device &amp; Social Security</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="edulin-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {session.isDemo && (
            <div className="no-print mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-xs text-amber-950 leading-relaxed">
                <strong className="font-bold">Demo Version Active:</strong> You are evaluating
                EduLinCore in sandbox mode. To request the full version for your school or district,
                please contact the Super Admin (
                <span className="font-semibold">admin@edulincore.com · +260 977 323 918</span>).
              </div>
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                className="shrink-0 px-3.5 py-2 rounded-lg bg-[#1e3a8a] hover:bg-blue-950 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Request Full Version &rarr;
              </button>
            </div>
          )}

          <PageTransition transitionKey={activeTab}>{children}</PageTransition>
        </main>
      </div>

      <DemoRequestModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        defaultRoleUsed={session.role}
      />
      <AccountSecurityModal
        open={securityOpen}
        onClose={() => setSecurityOpen(false)}
      />
    </div>
  );
}
