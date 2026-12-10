import React from 'react';
import { AlertTriangle, Download, FileText } from 'lucide-react';
import { FilterState, HrStoryData } from '../types/hr';
import { formatFilterSummary } from '../utils/hrAnalytics';
import { Tactile3DButton } from './Tactile3DButton';

interface HrStorySectionProps {
  story: HrStoryData;
  filters: FilterState;
  onDownloadPdf: () => void;
  onOpenReportStudio?: () => void;
}

export const HrStorySection: React.FC<HrStorySectionProps> = ({
  story,
  filters,
  onDownloadPdf,
  onOpenReportStudio,
}) => {
  return (
    <section
      id="hr-story"
      className="border-b border-[#D8C9FF]/12 bg-[#101024] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        {/* Editorial Report Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 border-b border-[#D8C9FF]/14 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#9B70FF]">
              05. The HR Story — Context · Insight · Action
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#F5F0E8] text-balance sm:text-4xl">
              Executive Narrative &amp; Priority Decisions
            </h2>
            <p className="mt-2 text-xs font-mono text-[#D8C9FF]/65">
              Active Slice: {formatFilterSummary(filters)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onOpenReportStudio && (
              <Tactile3DButton variant="violet" size="md" onClick={onOpenReportStudio}>
                <FileText className="h-4 w-4" aria-hidden="true" />
                Open Report Studio
              </Tactile3DButton>
            )}
            <Tactile3DButton variant="primary" size="md" onClick={onDownloadPdf}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Download HR Story PDF
            </Tactile3DButton>
          </div>
        </div>

        {/* Small Sample Caution Banner */}
        {story.isSmallSample && (
          <div
            role="status"
            className="mb-8 flex items-start gap-3 rounded-2xl border border-[#FFB15E]/40 bg-[#FFB15E]/10 px-5 py-4 text-sm text-[#F5F0E8]"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FFB15E]" aria-hidden="true" />
            <div>
              <div className="font-semibold text-[#FFB15E]">Small Subgroup Sample Caution</div>
              <p className="mt-1 text-xs leading-relaxed text-[#F5F0E8]/85">
                {story.sampleCautionMessage}
              </p>
            </div>
          </div>
        )}

        {/* STAGE 1: CONTEXT */}
        <div className="mb-12 grid grid-cols-1 gap-8 border-b border-[#D8C9FF]/12 pb-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="font-mono text-xs uppercase tracking-widest text-[#53DCCB]">
              Chapter 01 · Context
            </div>
            <h3 className="mt-2 font-serif text-2xl font-semibold text-[#F5F0E8]">
              What Happened?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#D8C9FF]/70">
              Establishing the baseline scale of departures, exit type composition, and how
              attrition distributes across departments.
            </p>
          </div>

          <div className="observatory-panel rounded-2xl p-6 sm:p-8 lg:col-span-8">
            <h4 className="font-serif text-xl font-semibold text-[#F5F0E8] sm:text-2xl">
              {story.contextHeadline}
            </h4>
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#D8C9FF]/88 sm:text-base">
              {story.contextSummary}
            </p>

            {story.contextBullets.length > 0 && (
              <ul className="mt-6 space-y-2.5 border-t border-[#D8C9FF]/12 pt-5">
                {story.contextBullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-3 text-xs leading-relaxed text-[#D8C9FF]/80 sm:text-sm">
                    <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#53DCCB]" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* STAGE 2: INSIGHT */}
        <div className="mb-12 border-b border-[#D8C9FF]/12 pb-12">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-[#FFB15E]">
                Chapter 02 · Insight
              </div>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-[#F5F0E8]">
                What Patterns Deserve Attention?
              </h3>
            </div>
            <p className="text-xs text-[#D8C9FF]/65">
              Observed descriptive associations—not proven causal mechanisms.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {story.insights.map((ins) => (
              <article key={ins.id} className="observatory-panel-subtle rounded-2xl p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-serif text-lg font-semibold text-[#F5F0E8]">
                    {ins.title}
                  </h4>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#FFB15E]">
                    {ins.metricCallout}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#D8C9FF]/82">{ins.detail}</p>
              </article>
            ))}
          </div>
        </div>

        {/* STAGE 3: RECOMMENDED ACTION */}
        <div>
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-[#FF806E]">
                Chapter 03 · Recommended Action
              </div>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-[#F5F0E8]">
                What Should HR Do First?
              </h3>
            </div>
            <p className="text-xs text-[#D8C9FF]/65">
              Three highest-priority actions ranked dynamically from the active dataset.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {story.recommendations.map((rec, idx) => (
              <article
                key={rec.id}
                className="observatory-panel flex flex-col justify-between rounded-2xl p-6"
              >
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#9B70FF]">
                      <span>Priority 0{idx + 1}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rec.area}</span>
                    </div>
                    <h4 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#F5F0E8]">
                      {rec.title}
                    </h4>
                  </div>

                  <div className="space-y-3 border-t border-[#D8C9FF]/12 pt-4 text-xs leading-relaxed">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#FFB15E]">
                        Supporting Numerical Evidence
                      </div>
                      <p className="mt-1 text-[#F5F0E8]/90">{rec.evidence}</p>
                    </div>

                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#D8C9FF]/60">
                        Why HR Should Pay Attention
                      </div>
                      <p className="mt-1 text-[#D8C9FF]/80">{rec.whyItMatters}</p>
                    </div>

                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#D8C9FF]/60">
                        Practical Implementation
                      </div>
                      <p className="mt-1 text-[#D8C9FF]/80">{rec.implementation}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 border-t border-[#D8C9FF]/14 pt-4 text-xs">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#53DCCB]">
                      Measurable KPI:{' '}
                    </span>
                    <span className="text-[#F5F0E8]/90">{rec.kpi}</span>
                  </div>
                  <div className="rounded-xl border border-[#9B70FF]/25 bg-[#30205C]/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#D8C9FF]">
                    {rec.proposedTarget}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
