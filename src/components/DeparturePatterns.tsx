import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import { Info } from 'lucide-react';
import { BinMetric, FactorSummaryRow, OvertimeMetric } from '../types/hr';
import { ChartJsCanvas } from './ChartJsCanvas';
import { Tactile3DButton } from './Tactile3DButton';

interface DeparturePatternsProps {
  summaries: FactorSummaryRow[];
  discreteRates: Record<
    'Job_Satisfaction' | 'Work_Life_Balance' | 'Manager_Rating' | 'Performance_Rating',
    BinMetric[]
  >;
  continuousBins: {
    Annual_CTC_Lakh: BinMetric[];
    Tenure_Years: BinMetric[];
    Years_Since_Promotion: BinMetric[];
  };
  overtimeMetrics: OvertimeMetric[];
}

type DiscreteKey =
  | 'Job_Satisfaction'
  | 'Work_Life_Balance'
  | 'Manager_Rating'
  | 'Performance_Rating';

type ContinuousKey = 'Annual_CTC_Lakh' | 'Tenure_Years' | 'Years_Since_Promotion';

const DISCRETE_LABELS: { key: DiscreteKey; label: string }[] = [
  { key: 'Manager_Rating', label: 'Manager Rating' },
  { key: 'Job_Satisfaction', label: 'Job Satisfaction' },
  { key: 'Work_Life_Balance', label: 'Work-Life Balance' },
  { key: 'Performance_Rating', label: 'Performance Rating' },
];

const CONTINUOUS_LABELS: { key: ContinuousKey; label: string; subtitle: string }[] = [
  {
    key: 'Tenure_Years',
    label: 'Tenure Cohorts',
    subtitle: 'Binned tenure brackets showing cohort headcount and attrition rate (%).',
  },
  {
    key: 'Annual_CTC_Lakh',
    label: 'Annual CTC Bands',
    subtitle: 'Binned compensation brackets (₹ Lakh) showing headcount and attrition rate (%).',
  },
  {
    key: 'Years_Since_Promotion',
    label: 'Promotion Gap',
    subtitle: 'Years since last promotion binned across cohorts to avoid misleading averages.',
  },
];

export const DeparturePatterns: React.FC<DeparturePatternsProps> = ({
  summaries,
  discreteRates,
  continuousBins,
  overtimeMetrics,
}) => {
  const [activeDiscrete, setActiveDiscrete] = useState<DiscreteKey>('Manager_Rating');
  const [activeContinuous, setActiveContinuous] = useState<ContinuousKey>('Tenure_Years');

  const discreteBins = discreteRates[activeDiscrete];
  const selectedContinuousMeta =
    CONTINUOUS_LABELS.find((c) => c.key === activeContinuous) ?? CONTINUOUS_LABELS[0];
  const activeContBins = continuousBins[activeContinuous];

  const discreteChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    return {
      type: 'bar',
      data: {
        labels: discreteBins.map((b) => b.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: discreteBins.map((b) => Number(b.attritionRate.toFixed(2))),
            backgroundColor: discreteBins.map((b) =>
              b.attritionRate >= 32
                ? '#FF806E'
                : b.attritionRate >= 24
                ? '#FFB15E'
                : '#9B70FF'
            ),
            borderRadius: 8,
            barThickness: 36,
          },
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#101024',
            borderColor: 'rgba(216, 201, 255, 0.25)',
            borderWidth: 1,
            titleColor: '#F5F0E8',
            bodyColor: '#D8C9FF',
            padding: 12,
            callbacks: {
              label: (ctx) => {
                const bin = discreteBins[ctx.dataIndex];
                if (!bin) return '';
                return [
                  `Attrition Rate: ${bin.attritionRate.toFixed(2)}%`,
                  `Exits: ${bin.exits} / ${bin.headcount} employees`,
                  `Retained: ${bin.retained}`,
                ];
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 50,
            grid: { color: 'rgba(216, 201, 255, 0.08)' },
            ticks: {
              color: 'rgba(216, 201, 255, 0.72)',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback: (v) => `${v}%`,
            },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: '#F5F0E8',
              font: { family: 'DM Sans, sans-serif', size: 12 },
            },
          },
        },
      },
    };
  }, [discreteBins]);

  const continuousChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    return {
      type: 'bar',
      data: {
        labels: activeContBins.map((b) => b.label),
        datasets: [
          {
            label: 'Retained Headcount',
            data: activeContBins.map((b) => b.retained),
            backgroundColor: 'rgba(83, 220, 203, 0.55)',
            borderColor: '#53DCCB',
            borderWidth: 1,
            borderRadius: 4,
            stack: 'stack0',
            yAxisID: 'yCount',
          },
          {
            label: 'Exited Headcount',
            data: activeContBins.map((b) => b.exits),
            backgroundColor: 'rgba(255, 128, 110, 0.8)',
            borderColor: '#FF806E',
            borderWidth: 1,
            borderRadius: 4,
            stack: 'stack0',
            yAxisID: 'yCount',
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            labels: {
              color: '#D8C9FF',
              font: { family: 'DM Sans, sans-serif', size: 11 },
              boxWidth: 12,
            },
          },
          tooltip: {
            backgroundColor: '#101024',
            borderColor: 'rgba(216, 201, 255, 0.25)',
            borderWidth: 1,
            titleColor: '#F5F0E8',
            bodyColor: '#D8C9FF',
            padding: 12,
            callbacks: {
              afterBody: (items) => {
                const idx = items[0]?.dataIndex;
                if (idx === undefined) return '';
                const bin = activeContBins[idx];
                if (!bin) return '';
                return `Bin Attrition Rate: ${bin.attritionRate.toFixed(2)}% (${bin.exits}/${bin.headcount})`;
              },
            },
          },
        },
        scales: {
          yCount: {
            stacked: true,
            beginAtZero: true,
            grid: { color: 'rgba(216, 201, 255, 0.08)' },
            ticks: {
              color: 'rgba(216, 201, 255, 0.72)',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
            },
          },
          x: {
            stacked: true,
            grid: { display: false },
            ticks: {
              color: '#F5F0E8',
              font: { family: 'DM Sans, sans-serif', size: 12 },
            },
          },
        },
      },
    };
  }, [activeContBins]);

  const otYes = overtimeMetrics.find((o) => o.overtime === 'Yes');
  const otNo = overtimeMetrics.find((o) => o.overtime === 'No');

  return (
    <section
      id="deep-dive"
      className="border-b border-[#D8C9FF]/12 bg-[#13122B] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        {/* Heading */}
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#D8C9FF]/12 pb-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FFB15E]">
              03. Analytical Deep Dive — Leavers vs. Stayers
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#F5F0E8] text-balance sm:text-4xl">
              The Patterns Behind Departures
            </h2>
          </div>

          <div className="flex max-w-md items-start gap-2.5 rounded-xl border border-[#9B70FF]/30 bg-[#30205C]/35 px-4 py-3 text-xs leading-relaxed text-[#D8C9FF]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9B70FF]" aria-hidden="true" />
            <span>
              <strong>Descriptive Associations Only:</strong> Comparisons below reveal statistical
              patterns in the selected cohort; they do not establish causal relationships.
            </span>
          </div>
        </div>

        {/* 8-Factor Comparison Table (Overtime + 7 Quantitative Scales) */}
        <div className="observatory-panel mb-10 overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8C9FF]/12 px-6 py-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#F5F0E8]">
                Eight-Factor Cohort Profile: Leavers vs. Retained Staff
              </h3>
              <p className="text-xs text-[#D8C9FF]/70">
                Mean and median metrics alongside Overtime rate comparison across the active filter.
              </p>
            </div>
            {otYes && otNo && (
              <div className="font-mono text-xs tabular-nums text-[#D8C9FF]">
                Overtime Rate:{' '}
                <span className="text-[#FF806E]">{otYes.attritionRate.toFixed(1)}% (Yes)</span>
                <span className="mx-2 text-[#D8C9FF]/40">vs</span>
                <span className="text-[#53DCCB]">{otNo.attritionRate.toFixed(1)}% (No)</span>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#D8C9FF]/12 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/60">
                  <th className="px-6 py-3 font-medium">Factor</th>
                  <th className="px-4 py-3 font-medium text-right">Leaver Mean (Med)</th>
                  <th className="px-4 py-3 font-medium text-right">Stayer Mean (Med)</th>
                  <th className="px-4 py-3 font-medium text-right">Mean Delta</th>
                  <th className="px-6 py-3 font-medium">Descriptive Reading</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8C9FF]/10">
                {summaries.map((row) => {
                  const isNegativeGap = row.deltaMean < -0.05;
                  const isPositiveGap = row.deltaMean > 0.05;
                  return (
                    <tr key={row.key} className="hover:bg-[#30205C]/20">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-[#F5F0E8]">{row.label}</div>
                        <div className="font-mono text-[11px] text-[#D8C9FF]/55">{row.unit}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#FF806E]">
                        {row.leaverMean.toFixed(2)}{' '}
                        <span className="text-xs text-[#D8C9FF]/55">
                          ({row.leaverMedian.toFixed(2)})
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#53DCCB]">
                        {row.stayerMean.toFixed(2)}{' '}
                        <span className="text-xs text-[#D8C9FF]/55">
                          ({row.stayerMedian.toFixed(2)})
                        </span>
                      </td>
                      <td
                        className={`px-4 py-3.5 text-right font-mono tabular-nums ${
                          isNegativeGap
                            ? 'text-[#FF806E]'
                            : isPositiveGap
                            ? 'text-[#FFB15E]'
                            : 'text-[#D8C9FF]/70'
                        }`}
                      >
                        {row.deltaMean >= 0 ? '+' : ''}
                        {row.deltaMean.toFixed(2)}
                      </td>
                      <td className="px-6 py-3.5 text-xs leading-relaxed text-[#D8C9FF]/80">
                        {row.interpretation}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Dual-Pane Explorers: Discrete Scales + Binned Continuous Variables */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Discrete Rating Explorer (6 cols) */}
          <article className="observatory-panel rounded-2xl p-6 lg:col-span-6">
            <div className="mb-4">
              <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                Attrition Across 1–5 Rating Scales
              </h3>
              <p className="mt-1 text-xs text-[#D8C9FF]/70">
                Select a qualitative dimension to inspect attrition rates at each rating tier.
              </p>
            </div>

            <div className="mb-5 flex flex-wrap gap-2">
              {DISCRETE_LABELS.map((tab) => (
                <Tactile3DButton
                  key={tab.key}
                  variant={activeDiscrete === tab.key ? 'violet' : 'surface'}
                  size="xs"
                  active={activeDiscrete === tab.key}
                  onClick={() => setActiveDiscrete(tab.key)}
                >
                  {tab.label}
                </Tactile3DButton>
              ))}
            </div>

            <ChartJsCanvas
              config={discreteChartConfig}
              heightClass="h-60"
              ariaLabel={`Attrition rate across ${activeDiscrete} ratings 1 to 5`}
            />

            <div className="mt-4 grid grid-cols-5 gap-2 border-t border-[#D8C9FF]/12 pt-3 text-center">
              {discreteBins.map((b) => (
                <div key={b.label} className="text-[11px]">
                  <div className="font-mono text-[#D8C9FF]/60">{b.label}</div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#F5F0E8]">
                    {b.attritionRate.toFixed(1)}%
                  </div>
                  <div className="font-mono text-[10px] tabular-nums text-[#D8C9FF]/50">
                    {b.exits}/{b.headcount}
                  </div>
                </div>
              ))}
            </div>
          </article>

          {/* Right: Binned Continuous Variables Explorer (6 cols) */}
          <article className="observatory-panel rounded-2xl p-6 lg:col-span-6">
            <div className="mb-4">
              <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                Binned Distributions: Pay, Tenure &amp; Promotion Gap
              </h3>
              <p className="mt-1 text-xs text-[#D8C9FF]/70">
                {selectedContinuousMeta.subtitle}
              </p>
            </div>

            <div className="mb-5 flex flex-wrap gap-2">
              {CONTINUOUS_LABELS.map((tab) => (
                <Tactile3DButton
                  key={tab.key}
                  variant={activeContinuous === tab.key ? 'turquoise' : 'surface'}
                  size="xs"
                  active={activeContinuous === tab.key}
                  onClick={() => setActiveContinuous(tab.key)}
                >
                  {tab.label}
                </Tactile3DButton>
              ))}
            </div>

            <ChartJsCanvas
              config={continuousChartConfig}
              heightClass="h-60"
              ariaLabel={`Binned headcount and exits for ${selectedContinuousMeta.label}`}
            />

            <div className="mt-4 flex flex-wrap justify-between gap-2 border-t border-[#D8C9FF]/12 pt-3">
              {activeContBins.map((b) => (
                <div key={b.label} className="min-w-[80px] text-xs">
                  <div className="font-mono text-[#D8C9FF]/65">{b.label}</div>
                  <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#FFB15E]">
                    {b.attritionRate.toFixed(1)}%
                  </div>
                  <div className="font-mono text-[10px] tabular-nums text-[#D8C9FF]/50">
                    {b.exits}/{b.headcount}
                  </div>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
