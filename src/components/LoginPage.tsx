import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Sparkles, UserCheck } from 'lucide-react';
import { REPORTING_PERIOD } from '../utils/csvLoader';
import { BrandLogo } from './BrandLogo';
import { Tactile3DButton } from './Tactile3DButton';

export type AppViewId =
  | 'constellation'
  | 'overview'
  | 'patterns'
  | 'deep-dive'
  | 'high-performers'
  | 'hr-story'
  | 'data-lab';

export interface UserSession {
  name: string;
  email: string;
  role: 'HR Head' | 'People Analytics Lead' | 'Department Partner';
  defaultView: AppViewId;
  enable3DButtons: boolean;
}

interface LoginPageProps {
  totalRecords: number;
  onLogin: (session: UserSession) => void;
}

const ROLES: {
  id: UserSession['role'];
  label: string;
  subtitle: string;
}[] = [
  {
    id: 'HR Head',
    label: 'HR Head',
    subtitle: 'Executive Context-Insight-Action & Policy Decisions',
  },
  {
    id: 'People Analytics Lead',
    label: 'People Analytics',
    subtitle: '8-Factor Diagnostics, Matrices & Data Governance',
  },
  {
    id: 'Department Partner',
    label: 'HR Business Partner',
    subtitle: 'Unit Attrition, Manager Coaching & High Performers',
  },
];

export const LoginPage: React.FC<LoginPageProps> = ({ totalRecords, onLogin }) => {
  const [name, setName] = useState('Aarav Mehta');
  const [email, setEmail] = useState('hr.head@constellation-observatory.edu');
  const [password, setPassword] = useState('••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserSession['role']>('HR Head');
  const [defaultView, setDefaultView] = useState<AppViewId>('constellation');
  const [enable3DButtons, setEnable3DButtons] = useState(true);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEntering, setIsEntering] = useState(false);

  const completeSignIn = (chosenRole: UserSession['role'] = role) => {
    const trimmedEmail = email.trim();
    const trimmedName = name.trim() || 'HR Head';

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid institutional or corporate email address.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Passcode must be at least 4 characters.');
      return;
    }

    setError(null);
    setIsEntering(true);

    const session: UserSession = {
      name: trimmedName,
      email: trimmedEmail,
      role: chosenRole,
      defaultView,
      enable3DButtons,
    };

    if (rememberMe) {
      try {
        localStorage.setItem('attritionlens_session', JSON.stringify(session));
      } catch {
        // Ignore storage quota errors
      }
    }

    window.setTimeout(() => {
      onLogin(session);
    }, 340);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeSignIn(role);
  };

  const handleQuickDemo = () => {
    setName('Dr. Ananya Sharma');
    setEmail('hr.head@bennett-storytelling.edu');
    setPassword('observatory2026');
    setRole('HR Head');
    setError(null);
    setIsEntering(true);
    const session: UserSession = {
      name: 'Dr. Ananya Sharma',
      email: 'hr.head@bennett-storytelling.edu',
      role: 'HR Head',
      defaultView,
      enable3DButtons,
    };
    try {
      localStorage.setItem('attritionlens_session', JSON.stringify(session));
    } catch {
      // Ignore storage errors
    }
    window.setTimeout(() => {
      onLogin(session);
    }, 320);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top_right,rgba(48,32,92,0.72),#101024_62%)] px-4 py-10 sm:px-8">
      {/* Subtle Astronomical Coordinate Rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full border border-[#9B70FF]/12"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-48 h-[620px] w-[620px] rounded-full border border-[#53DCCB]/10"
      />

      <div className="relative z-10 grid w-full max-w-[1120px] grid-cols-1 overflow-hidden rounded-3xl border border-[#D8C9FF]/16 bg-[#14132D]/95 shadow-[0_32px_90px_rgba(6,6,20,0.85)] lg:grid-cols-12">
        {/* Left Observatory Brand & Story Column (5 cols) */}
        <div className="flex flex-col justify-between gap-8 border-b border-[#D8C9FF]/12 bg-[radial-gradient(circle_at_top_left,rgba(155,112,255,0.18),transparent_65%)] p-8 sm:p-10 lg:col-span-5 lg:border-b-0 lg:border-r">
          <div className="space-y-6">
            <div className="flex items-center gap-4">
              <BrandLogo size="lg" />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#9B70FF]">
                  HR Intelligence App
                </p>
                <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#F5F0E8]">
                  AttritionLens
                </h1>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <h2 className="font-serif text-3xl font-semibold leading-tight text-[#F5F0E8] text-balance">
                The Human Constellation
              </h2>
              <p className="font-serif text-base italic text-[#D8C9FF]">
                “Every departure leaves a pattern. Every pattern tells a story.”
              </p>
              <p className="text-sm leading-relaxed text-[#D8C9FF]/75">
                Sign in to launch the interactive 3D workforce observatory, filter across{' '}
                {totalRecords.toLocaleString()} synthetic employee records, and generate evidence-backed
                Context → Insight → Action briefs.
              </p>
            </div>
          </div>

          <div className="space-y-4 border-t border-[#D8C9FF]/14 pt-6 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#D8C9FF]/55">
                  Reporting Window
                </div>
                <div className="mt-1 font-medium text-[#F5F0E8]">{REPORTING_PERIOD}</div>
              </div>
              <div>
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#D8C9FF]/55">
                  Course Project
                </div>
                <div className="mt-1 font-medium text-[#F5F0E8]">MBBA 3070L · Bennett Univ.</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#53DCCB]">
              <span>1,200 Employee Records</span>
              <span className="text-[#D8C9FF]/35">·</span>
              <span>21 Validated Columns</span>
              <span className="text-[#D8C9FF]/35">·</span>
              <span>Client-Side Privacy</span>
            </div>
          </div>
        </div>

        {/* Right Interactive Login & Workspace Configuration Column (7 cols) */}
        <div className="p-8 sm:p-10 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#F5F0E8]">
                Executive Sign In
              </h3>
              <p className="mt-1 text-xs text-[#D8C9FF]/70">
                Select your analytical role and workspace launch preferences.
              </p>
            </div>

            <Tactile3DButton
              variant="turquoise"
              size="xs"
              disable3D={!enable3DButtons}
              onClick={handleQuickDemo}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              1-Click Demo Access
            </Tactile3DButton>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Role Selector */}
            <div>
              <label className="mb-2 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70">
                1. Access Profile
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {ROLES.map((r) => {
                  const selected = role === r.id;
                  return (
                    <Tactile3DButton
                      key={r.id}
                      type="button"
                      variant={selected ? 'violet' : 'surface'}
                      size="sm"
                      active={selected}
                      disable3D={!enable3DButtons}
                      onClick={() => setRole(r.id)}
                      className="w-full justify-start text-left"
                    >
                      <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{r.label}</span>
                    </Tactile3DButton>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-[#D8C9FF]/60">
                {ROLES.find((r) => r.id === role)?.subtitle}
              </p>
            </div>

            {/* Credentials Row */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="login-name"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                >
                  Display Name
                </label>
                <input
                  id="login-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3.5 py-2.5 text-sm text-[#F5F0E8] placeholder-[#D8C9FF]/35 focus:border-[#9B70FF] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D8C9FF]/45"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hr.head@company.com"
                    className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] py-2.5 pl-9 pr-3.5 text-sm text-[#F5F0E8] placeholder-[#D8C9FF]/35 focus:border-[#9B70FF] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                >
                  Observatory Passcode
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D8C9FF]/45"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter passcode"
                    className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] py-2.5 pl-9 pr-10 text-sm text-[#F5F0E8] placeholder-[#D8C9FF]/35 focus:border-[#9B70FF] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#D8C9FF]/55 hover:text-[#F5F0E8] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-view"
                  className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                >
                  Launch Workspace
                </label>
                <select
                  id="login-view"
                  value={defaultView}
                  onChange={(e) => setDefaultView(e.target.value as AppViewId)}
                  className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3.5 py-2.5 text-sm text-[#F5F0E8] focus:border-[#9B70FF] focus:outline-none"
                >
                  <option value="constellation">3D Human Constellation</option>
                  <option value="overview">Workforce Overview (KPIs)</option>
                  <option value="patterns">Patterns &amp; 4 Charts</option>
                  <option value="high-performers">High-Performer Exits</option>
                  <option value="hr-story">HR Story (Context-Insight-Action)</option>
                  <option value="data-lab">Data Lab (Upload &amp; Exports)</option>
                </select>
              </div>
            </div>

            {/* Interactive Options Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D8C9FF]/12 bg-[#101024]/55 px-4 py-3 text-xs">
              <label className="flex items-center gap-2.5 text-[#D8C9FF]/85 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enable3DButtons}
                  onChange={(e) => setEnable3DButtons(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#9B70FF]"
                />
                <span>Enable 3D tactile button tilt &amp; click bursts</span>
              </label>

              <label className="flex items-center gap-2 text-[#D8C9FF]/75 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#53DCCB]"
                />
                <span>Keep signed in</span>
              </label>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#FF806E]/45 bg-[#FF806E]/12 px-4 py-2.5 text-xs text-[#FF806E]"
              >
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <span className="text-[11px] text-[#D8C9FF]/55">
                Synthetic academic workspace · No real PII stored
              </span>

              <Tactile3DButton
                type="submit"
                variant="primary"
                size="lg"
                disabled={isEntering}
                disable3D={!enable3DButtons}
              >
                {isEntering ? 'Opening Observatory...' : 'Sign In to AttritionLens'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Tactile3DButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
