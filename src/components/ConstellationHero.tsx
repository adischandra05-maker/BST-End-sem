import React from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import { DepartmentMetric, EmployeeRecord, FilterState, KpiMetrics } from '../types/hr';
import { REPORTING_PERIOD } from '../utils/csvLoader';
import { AnimatedNumber } from './AnimatedNumber';
import { BrandLogo } from './BrandLogo';
import { ConstellationCanvas } from './ConstellationCanvas';
import { Tactile3DButton } from './Tactile3DButton';

interface ConstellationHeroProps {
  allRecords: EmployeeRecord[];
  filteredRecords: EmployeeRecord[];
  kpis: KpiMetrics;
  departmentMetrics: DepartmentMetric[];
  filters: FilterState;
  datasetName: string;
  onExploreClick: () => void;
  onOpenStoryClick: () => void;
  onSelectDepartment: (dept: string) => void;
}

export const ConstellationHero: React.FC<ConstellationHeroProps> = ({
  allRecords,
  filteredRecords,
  kpis,
  departmentMetrics,
  filters,
  datasetName,
  onExploreClick,
  onOpenStoryClick,
  onSelectDepartment,
}) => {
  return (
    <section
      id="constellation"
      className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_right,rgba(48,32,92,0.55),#101024_62%)]"
    >
      <div className="mx-auto max-w-[1320px] px-4 py-6 sm:px-8 lg:py-10">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Editorial Column (5 cols) */}
          <div className="flex flex-col justify-between gap-7 lg:col-span-5 lg:py-2">
            <div className="space-y-5">
              <div className="flex items-center gap-3.5">
                <BrandLogo size="md" />
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#D8C9FF]/75">
                  <span>MBBA 3070L</span>
                  <span aria-hidden="true">·</span>
                  <span>{REPORTING_PERIOD}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#9B70FF]">
                  AttritionLens Observatory
                </p>
                <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#F5F0E8] text-balance sm:text-5xl">
                  The Human Constellation
                </h1>
                <p className="font-serif text-lg italic text-[#D8C9FF]">
                  “Every departure leaves a pattern. Every pattern tells a story.”
                </p>
              </div>

              <p className="max-w-prose text-sm leading-relaxed text-[#D8C9FF]/80">
                Inspect {allRecords.length.toLocaleString()} employee records as seven orbiting
                departmental clusters. Drag to orbit, hover a cluster to read live rates, or click
                any department star cloud to filter the entire app.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Tactile3DButton variant="primary" size="md" onClick={onExploreClick}>
                  Explore Workforce KPIs
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Tactile3DButton>

                <Tactile3DButton variant="surface" size="md" onClick={onOpenStoryClick}>
                  <BookOpen className="h-4 w-4 text-[#9B70FF]" aria-hidden="true" />
                  Read HR Story
                </Tactile3DButton>
              </div>
            </div>

            {/* Live Active Dataset & Observatory Strip */}
            <div className="border-t border-[#D8C9FF]/14 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-[#D8C9FF]/60">Active Dataset: </span>
                  <span className="font-medium text-[#F5F0E8]">{datasetName}</span>
                </div>
                <div className="font-mono tabular-nums text-[#D8C9FF]/75">
                  <span>{filteredRecords.length.toLocaleString()}</span>
                  <span className="text-[#D8C9FF]/45"> / {allRecords.length.toLocaleString()} records</span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-4">
                <div>
                  <div className="text-[11px] text-[#D8C9FF]/60">Active Headcount</div>
                  <div className="mt-0.5 font-mono text-xl font-semibold text-[#F5F0E8]">
                    <AnimatedNumber value={kpis.headcount} />
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#D8C9FF]/60">Observed Exits</div>
                  <div className="mt-0.5 font-mono text-xl font-semibold text-[#FF806E]">
                    <AnimatedNumber value={kpis.exits} />
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#D8C9FF]/60">Attrition Rate</div>
                  <div className="mt-0.5 font-mono text-xl font-semibold text-[#FFB15E]">
                    <AnimatedNumber value={kpis.attritionRate} decimals={1} suffix="%" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right 3D Constellation Viewport (7 cols) */}
          <div className="min-h-[420px] sm:min-h-[480px] lg:col-span-7 lg:min-h-[540px]">
            <ConstellationCanvas
              allRecords={allRecords}
              filteredRecords={filteredRecords}
              departmentMetrics={departmentMetrics}
              filters={filters}
              onSelectDepartment={onSelectDepartment}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
