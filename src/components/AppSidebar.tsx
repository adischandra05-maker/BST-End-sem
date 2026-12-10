import React from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Database,
  LogOut,
  Orbit,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { AppViewId, UserSession } from './LoginPage';
import { KpiMetrics } from '../types/hr';
import { Tactile3DButton } from './Tactile3DButton';

interface AppSidebarProps {
  activeView: AppViewId;
  session: UserSession;
  kpis: KpiMetrics;
  onSelectView: (view: AppViewId) => void;
  onOpenOptions: () => void;
  onSignOut: () => void;
}

const APP_VIEWS: {
  id: AppViewId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: (kpis: KpiMetrics) => string;
}[] = [
  {
    id: 'constellation',
    label: '3D Constellation',
    shortLabel: '3D Map',
    icon: Orbit,
    badge: (k) => `${k.headcount}`,
  },
  {
    id: 'overview',
    label: 'Workforce Overview',
    shortLabel: 'Overview',
    icon: Activity,
    badge: (k) => `${k.attritionRate.toFixed(1)}%`,
  },
  {
    id: 'patterns',
    label: 'Patterns & 4 Charts',
    shortLabel: 'Patterns',
    icon: BarChart3,
  },
  {
    id: 'deep-dive',
    label: '8-Factor Deep Dive',
    shortLabel: 'Deep Dive',
    icon: Sparkles,
  },
  {
    id: 'high-performers',
    label: 'High Performers',
    shortLabel: 'Top Talent',
    icon: Award,
  },
  {
    id: 'hr-story',
    label: 'HR Story Brief',
    shortLabel: 'HR Story',
    icon: BookOpen,
  },
  {
    id: 'data-lab',
    label: 'Data Lab & Exports',
    shortLabel: 'Data Lab',
    icon: Database,
  },
];

export const AppSidebar: React.FC<AppSidebarProps> = ({
  activeView,
  session,
  kpis,
  onSelectView,
  onOpenOptions,
  onSignOut,
}) => {
  return (
    <>
      {/* Mobile / Tablet Compact Horizontal View Bar */}
      <nav
        aria-label="Workspace views"
        className="flex items-center gap-2 overflow-x-auto border-b border-[#D8C9FF]/12 bg-[#121129] px-4 py-2.5 lg:hidden"
      >
        {APP_VIEWS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <Tactile3DButton
              key={item.id}
              variant={active ? 'violet' : 'surface'}
              size="xs"
              active={active}
              onClick={() => onSelectView(item.id)}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </Tactile3DButton>
          );
        })}
      </nav>

      {/* Desktop App Sidebar Rail */}
      <aside
        aria-label="App workspace navigation"
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[#D8C9FF]/12 lg:bg-[#121129] lg:p-5"
      >
        <div className="space-y-6">
          {/* Active User Session Card */}
          <div className="rounded-2xl border border-[#D8C9FF]/14 bg-[#19173A]/70 p-4">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#53DCCB]">
              Signed In
            </div>
            <div className="mt-1 truncate font-serif text-base font-semibold text-[#F5F0E8]">
              {session.name}
            </div>
            <div className="truncate text-xs text-[#D8C9FF]/70">{session.role}</div>
          </div>

          {/* App Workspaces */}
          <div>
            <div className="mb-2.5 px-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#D8C9FF]/55">
              Workspaces
            </div>
            <nav className="flex flex-col gap-2">
              {APP_VIEWS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                const badgeText = item.badge ? item.badge(kpis) : null;
                return (
                  <Tactile3DButton
                    key={item.id}
                    variant={active ? 'violet' : 'surface'}
                    size="sm"
                    active={active}
                    onClick={() => onSelectView(item.id)}
                    className="w-full justify-between px-3.5 py-2.5"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {badgeText && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'text-[#101024]/85' : 'text-[#D8C9FF]/60'
                        }`}
                      >
                        {badgeText}
                      </span>
                    )}
                  </Tactile3DButton>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Sidebar Controls */}
        <div className="space-y-2 border-t border-[#D8C9FF]/12 pt-4">
          <Tactile3DButton
            variant="surface"
            size="sm"
            onClick={onOpenOptions}
            className="w-full justify-start"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#9B70FF]" aria-hidden="true" />
            <span>App Options</span>
          </Tactile3DButton>

          <Tactile3DButton
            variant="ghost"
            size="sm"
            onClick={onSignOut}
            className="w-full justify-start text-[#FF806E] hover:text-[#FF806E]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign Out</span>
          </Tactile3DButton>
        </div>
      </aside>
    </>
  );
};
