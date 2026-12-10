import React from 'react';
import { ArrowRight } from 'lucide-react';
import { KpiMetrics } from '../types/hr';
import { AppViewId } from './LoginPage';
import { AnimatedNumber } from './AnimatedNumber';
import { Tactile3DButton } from './Tactile3DButton';

interface WorkforceOverviewProps {
  kpis: KpiMetrics;
  onNavigate?: (view: AppViewId) => void;
}

export const WorkforceOverview: React.FC<WorkforceOverviewProps> = ({ kpis, onNavigate }) => {
  const retainedPct = kpis.headcount > 0 ? (kpis.retained / kpis.headcount) * 100 : 0;
  const gaugeRadius = 46;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const clampedRate = Math.min(100, Math.max(0, kpis.attritionRate));
  const strokeDashoffset = gaugeCircumference * (1 - clampedRate / 100);

  return (
    <section
      id="overview"
      className="border-b border-[#D8C9FF]/12 bg-[#101024] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        {/* Editorial Section Heading */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#D8C9FF]/12 pb-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#53DCCB]">
              01. The Workforce — Who Is Leaving?
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#F5F0E8] text-balance sm:text-4xl">
              Vital Signs of the Constellation
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#D8C9FF]/75">
            Every metric below recalculates dynamically from the active employee population. Counts
            and percentage shares are strictly separated for analytical clarity.
          </p>
        </div>

        {/* Asymmetrical 12-column Observatory KPI Composition */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* KPI 1: Total Headcount (4 cols) */}
          <div className="observatory-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-4">
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-[#D8C9FF]/65">
                Total Headcount
              </div>
              <div className="mt-3 flex items-baseline gap-2.5">
                <span className="font-serif text-5xl font-semibold text-[#F5F0E8]">
                  <AnimatedNumber value={kpis.headcount} />
                </span>
                <span className="font-mono text-xs text-[#D8C9FF]/65">employees</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#D8C9FF]/70">
                Active denominator used for overall attrition rate calculations in this selection.
              </p>
            </div>

            <div className="mt-6 space-y-2 border-t border-[#D8C9FF]/12 pt-4">
              <div className="flex justify-between font-mono text-xs tabular-nums">
                <span className="text-[#53DCCB]">
                  {kpis.retained.toLocaleString()} retained ({retainedPct.toFixed(1)}%)
                </span>
                <span className="text-[#FF806E]">
                  {kpis.exits.toLocaleString()} exits
                </span>
              </div>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#30205C]/60">
                <div
                  style={{ width: `${retainedPct}%` }}
                  className="bg-[#53DCCB] transition-all duration-500"
                />
                <div
                  style={{ width: `${Math.max(0, 100 - retainedPct)}%` }}
                  className="bg-[#FF806E] transition-all duration-500"
                />
              </div>
            </div>
          </div>

          {/* KPI 2: Employee Exits + Voluntary / Involuntary Breakdown (5 cols) */}
          <div className="observatory-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-[#FF806E]">
                  Employee Exits
                </div>
                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="font-serif text-5xl font-semibold text-[#FF806E]">
                    <AnimatedNumber value={kpis.exits} />
                  </span>
                  <span className="font-mono text-xs text-[#D8C9FF]/65">
                    departures (Attrition = Yes)
                  </span>
                </div>
              </div>
            </div>

            {/* Voluntary vs Involuntary Split */}
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#D8C9FF]/12 pt-4 sm:grid-cols-2">
              <div>
                <div className="text-xs text-[#D8C9FF]/70">Voluntary Exits</div>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-2xl font-semibold text-[#FFB15E]">
                    <AnimatedNumber value={kpis.voluntaryExits} />
                  </span>
                  <span className="text-xs text-[#D8C9FF]/70">
                    ({kpis.voluntaryPctOfExits.toFixed(1)}% of all exits)
                  </span>
                </div>
              </div>

              <div>
                <div className="text-xs text-[#D8C9FF]/70">Involuntary Exits</div>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-2xl font-semibold text-[#9B70FF]">
                    <AnimatedNumber value={kpis.involuntaryExits} />
                  </span>
                  <span className="text-xs text-[#D8C9FF]/70">
                    ({kpis.involuntaryPctOfExits.toFixed(1)}% of all exits)
                  </span>
                </div>
              </div>
            </div>

            {kpis.exits > 0 && (
              <div className="mt-4">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#30205C]/60">
                  <div
                    style={{ width: `${kpis.voluntaryPctOfExits}%` }}
                    className="bg-[#FFB15E] transition-all duration-500"
                    title={`Voluntary: ${kpis.voluntaryPctOfExits.toFixed(1)}%`}
                  />
                  <div
                    style={{ width: `${kpis.involuntaryPctOfExits}%` }}
                    className="bg-[#9B70FF] transition-all duration-500"
                    title={`Involuntary: ${kpis.involuntaryPctOfExits.toFixed(1)}%`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* KPI 3: Overall Attrition Rate (Orbital Gauge - 3 cols) */}
          <div className="observatory-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-3">
            <div className="font-mono text-xs uppercase tracking-wider text-[#FFB15E]">
              Overall Attrition Rate
            </div>

            <div className="my-4 flex items-center gap-5">
              <svg
                width="112"
                height="112"
                viewBox="0 0 112 112"
                className="shrink-0"
                role="img"
                aria-label={`Overall attrition rate ${kpis.attritionRate.toFixed(2)} percent`}
              >
                <circle
                  cx="56"
                  cy="56"
                  r={gaugeRadius}
                  fill="none"
                  stroke="rgba(216, 201, 255, 0.14)"
                  strokeWidth="8"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={gaugeRadius}
                  fill="none"
                  stroke="#FFB15E"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={gaugeCircumference}
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90 56 56)"
                  className="transition-all duration-500"
                />
                <text
                  x="56"
                  y="60"
                  textAnchor="middle"
                  fill="#F5F0E8"
                  fontSize="16"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                >
                  {kpis.attritionRate.toFixed(1)}%
                </text>
              </svg>

              <div>
                <div className="font-serif text-3xl font-semibold text-[#F5F0E8]">
                  <AnimatedNumber value={kpis.attritionRate} decimals={2} suffix="%" />
                </div>
                <div className="mt-1 font-mono text-[11px] tabular-nums text-[#D8C9FF]/70">
                  {kpis.exits} ÷ {kpis.headcount} × 100
                </div>
              </div>
            </div>

            <div className="border-t border-[#D8C9FF]/12 pt-3 text-[11px] text-[#D8C9FF]/65">
              Proportion of selected workforce departing during FY 2025–26.
            </div>
          </div>

          {/* KPI 4: Average Tenure of Leavers (Full-width horizontal observatory bar) */}
          <div className="observatory-panel-subtle flex flex-col justify-between gap-6 rounded-2xl p-6 lg:col-span-12 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-baseline gap-6">
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-[#9B70FF]">
                  Average Tenure of Leavers
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-serif text-4xl font-semibold text-[#F5F0E8]">
                    <AnimatedNumber value={kpis.avgTenureLeavers} decimals={2} />
                  </span>
                  <span className="font-mono text-sm text-[#D8C9FF]/75">years</span>
                </div>
              </div>

              <div className="border-l border-[#D8C9FF]/14 pl-6">
                <div className="text-xs text-[#D8C9FF]/65">Median Leaver Tenure</div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#D8C9FF]">
                  <AnimatedNumber value={kpis.medianTenureLeavers} decimals={2} suffix=" yrs" />
                </div>
              </div>
            </div>

            {/* Horizon Scale Indicator (0 to 10 years) */}
            <div className="w-full max-w-md space-y-2">
              <div className="flex justify-between font-mono text-[11px] text-[#D8C9FF]/60">
                <span>0 yrs (Onboarding)</span>
                <span>5 yrs</span>
                <span>10+ yrs</span>
              </div>
              <div className="relative h-2.5 w-full rounded-full bg-[#30205C]/70">
                <div
                  style={{
                    width: `${Math.min(100, (kpis.avgTenureLeavers / 10) * 100)}%`,
                  }}
                  className="h-full rounded-full bg-gradient-to-r from-[#9B70FF] to-[#53DCCB] transition-all duration-500"
                />
              </div>
              <p className="text-xs text-[#D8C9FF]/70">
                Calculated exclusively across {kpis.exits.toLocaleString()} exited employees
                (Attrition = Yes).
              </p>
            </div>
          </div>
        </div>

        {onNavigate && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D8C9FF]/12 bg-[#14132D] px-6 py-4">
            <span className="text-xs text-[#D8C9FF]/80">
              Continue the investigation across departmental patterns, top-performer risk, or the executive HR story.
            </span>
            <div className="flex flex-wrap gap-2.5">
              <Tactile3DButton variant="violet" size="sm" onClick={() => onNavigate('patterns')}>
                Inspect 4 Charts
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Tactile3DButton>
              <Tactile3DButton variant="tangerine" size="sm" onClick={() => onNavigate('high-performers')}>
                High Performers
              </Tactile3DButton>
              <Tactile3DButton variant="primary" size="sm" onClick={() => onNavigate('hr-story')}>
                Open HR Story
              </Tactile3DButton>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
