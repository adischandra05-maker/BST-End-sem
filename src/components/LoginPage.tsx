import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Sliders, UserCheck } from 'lucide-react';
import { signInWithGoogleAccount } from '../firebase';
import { AppViewId, UserRole, UserSession } from '../types/auth';
import { REPORTING_PERIOD } from '../utils/csvLoader';
import { BrandLogo } from './BrandLogo';
import { Tactile3DButton } from './Tactile3DButton';

export type { AppViewId, UserRole, UserSession };

export interface LoginLaunchPreferences {
  role: UserRole;
  defaultView: AppViewId;
  enable3DButtons: boolean;
  applyChoicesToExisting: boolean;
}

interface LoginPageProps {
  totalRecords: number;
  onBeforeGoogleSignIn: (prefs: LoginLaunchPreferences) => void;
}

const ROLES: {
  id: UserRole;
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

function formatGoogleAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing authentication. Click Continue with Google to try again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and click Continue with Google again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This preview domain is not authorized in Firebase Authentication settings yet.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while reaching Google authentication servers. Please check your connection and retry.';
  }
  return err instanceof Error && err.message
    ? err.message
    : 'Unable to complete Google Sign-In. Please try again.';
}

const GoogleMark: React.FC = () => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5 shrink-0"
    aria-hidden="true"
  >
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const LoginPage: React.FC<LoginPageProps> = ({
  totalRecords,
  onBeforeGoogleSignIn,
}) => {
  const [role, setRole] = useState<UserRole>('HR Head');
  const [defaultView, setDefaultView] = useState<AppViewId>('constellation');
  const [enable3DButtons, setEnable3DButtons] = useState(true);
  const [hasCustomizedOptions, setHasCustomizedOptions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSelectRole = (nextRole: UserRole) => {
    setRole(nextRole);
    setHasCustomizedOptions(true);
  };

  const handleSelectView = (nextView: AppViewId) => {
    setDefaultView(nextView);
    setHasCustomizedOptions(true);
  };

  const handleToggle3D = (checked: boolean) => {
    setEnable3DButtons(checked);
    setHasCustomizedOptions(true);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSigningIn(true);
    onBeforeGoogleSignIn({
      role,
      defaultView,
      enable3DButtons,
      applyChoicesToExisting: hasCustomizedOptions,
    });

    try {
      await signInWithGoogleAccount();
    } catch (err) {
      setError(formatGoogleAuthError(err));
      setIsSigningIn(false);
    }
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
                Sign in with your Google account to enter the interactive 3D workforce observatory,
                filter across {totalRecords.toLocaleString()} employee records, and generate
                evidence-backed Context → Insight → Action briefs.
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
              <span>Google Account Sync</span>
            </div>
          </div>
        </div>

        {/* Right Google Sign-In & Workspace Configuration Column (7 cols) */}
        <div className="flex flex-col justify-between gap-6 p-8 sm:p-10 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#F5F0E8]">
                  Google Workspace Sign In
                </h3>
                <p className="mt-1 text-xs text-[#D8C9FF]/70">
                  Authenticate securely with Google and choose your analytical perspective.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#53DCCB]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Verified Google OAuth</span>
              </div>
            </div>

            {/* Primary Real Google Sign-In Action */}
            <div className="mt-6 rounded-2xl border border-[#D8C9FF]/16 bg-[#101024]/70 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="font-serif text-base font-semibold text-[#F5F0E8]">
                    Sign in with Google Account
                  </div>
                  <p className="text-xs leading-relaxed text-[#D8C9FF]/65">
                    Your Google identity and workspace preferences stay synced privately to your
                    account.
                  </p>
                </div>

                <Tactile3DButton
                  type="button"
                  variant="primary"
                  size="lg"
                  disabled={isSigningIn}
                  disable3D={!enable3DButtons}
                  onClick={handleGoogleSignIn}
                  className="shrink-0 shadow-[0_12px_32px_rgba(245,240,232,0.16)]"
                >
                  <GoogleMark />
                  <span>{isSigningIn ? 'Connecting Google...' : 'Continue with Google'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Tactile3DButton>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-[#FF806E]/45 bg-[#FF806E]/12 px-4 py-2.5 text-xs text-[#FF806E]"
              >
                {error}
              </div>
            )}

            {/* Observatory Launch Options */}
            <div className="mt-6 space-y-5">
              <div>
                <div className="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70">
                  <UserCheck className="h-3.5 w-3.5 text-[#9B70FF]" aria-hidden="true" />
                  <span>1. Access Profile</span>
                </div>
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
                        onClick={() => handleSelectRole(r.id)}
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="login-view"
                    className="mb-1.5 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                  >
                    <Sliders className="h-3.5 w-3.5 text-[#53DCCB]" aria-hidden="true" />
                    <span>2. Launch Workspace</span>
                  </label>
                  <select
                    id="login-view"
                    value={defaultView}
                    onChange={(e) => handleSelectView(e.target.value as AppViewId)}
                    className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3.5 py-2.5 text-sm text-[#F5F0E8] focus:border-[#9B70FF] focus:outline-none"
                  >
                    <option value="constellation">3D Human Constellation</option>
                    <option value="overview">Workforce Overview (KPIs)</option>
                    <option value="patterns">Patterns &amp; 4 Charts</option>
                    <option value="deep-dive">8-Factor Deep Dive</option>
                    <option value="high-performers">High-Performer Exits</option>
                    <option value="hr-story">HR Story (Context-Insight-Action)</option>
                    <option value="report-generator">Executive Report Generator</option>
                    <option value="data-lab">Data Lab (Upload &amp; Exports)</option>
                  </select>
                </div>

                <div className="flex flex-col justify-end">
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#D8C9FF]/15 bg-[#101024]/55 px-4 py-2.5 text-xs text-[#D8C9FF]/85">
                    <span>3D tactile button tilt &amp; clicks</span>
                    <input
                      type="checkbox"
                      checked={enable3DButtons}
                      onChange={(e) => handleToggle3D(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#9B70FF]"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8C9FF]/12 pt-4 text-[11px] text-[#D8C9FF]/55">
            <span>Returning users automatically load saved preferences unless customized above</span>
            <span className="font-mono text-[#53DCCB]/85">Firebase Auth · Google</span>
          </div>
        </div>
      </div>
    </div>
  );
};
