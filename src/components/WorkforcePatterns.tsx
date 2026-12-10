import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import {
  DepartmentMetric,
  ExitReasonMetric,
  MatrixCell,
  OvertimeMetric,
} from '../types/hr';
import { ChartJsCanvas } from './ChartJsCanvas';

interface WorkforcePatternsProps {
  departmentMetrics: DepartmentMetric[];
  matrix: {
    jobLevels: string[];
    locations: string[];
    cells: MatrixCell[];
  };
  exitReasonsData: {
    reasons: ExitReasonMetric[];
    missingReasonCount: number;
    documentedExits: number;
    totalExits: number;
  };
  overtimeMetrics: OvertimeMetric[];
}

const DONUT_COLORS = [
  '#FF806E', // Coral
  '#FFB15E', // Tangerine
  '#9B70FF', // Electric Violet
  '#53DCCB', // Turquoise
  '#D8C9FF', // Soft Lavender
  '#6E8BFF', // Cosmic Blue
  '#E46C9A', // Nebula Rose
];

function getHeatmapCellStyle(rate: number, headcount: number) {
  if (headcount === 0) {
    return {
      bg: 'rgba(25, 22, 54, 0.35)',
      border: 'rgba(216, 201, 255, 0.08)',
      text: 'rgba(216, 201, 255, 0.45)',
    };
  }
  if (rate >= 35) {
    return {
      bg: 'rgba(255, 128, 110, 0.34)',
      border: 'rgba(255, 128, 110, 0.55)',
      text: '#F5F0E8',
    };
  }
  if (rate >= 26) {
    return {
      bg: 'rgba(255, 177, 94, 0.28)',
      border: 'rgba(255, 177, 94, 0.48)',
      text: '#F5F0E8',
    };
  }
  if (rate >= 18) {
    return {
      bg: 'rgba(155, 112, 255, 0.24)',
      border: 'rgba(155, 112, 255, 0.42)',
      text: '#F5F0E8',
    };
  }
  return {
    bg: 'rgba(83, 220, 203, 0.16)',
    border: 'rgba(83, 220, 203, 0.35)',
    text: '#F5F0E8',
  };
}

export const WorkforcePatterns: React.FC<WorkforcePatternsProps> = ({
  departmentMetrics,
  matrix,
  exitReasonsData,
  overtimeMetrics,
}) => {
  const [hoveredCell, setHoveredCell] = useState<MatrixCell | null>(null);

  // Chart 1: Departmental Attrition Horizontal Bar Chart (Sorted by Attrition Rate)
  const deptChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    return {
      type: 'bar',
      data: {
        labels: departmentMetrics.map((d) => d.department),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: departmentMetrics.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: departmentMetrics.map((d) =>
              d.attritionRate >= 30
                ? '#FF806E'
                : d.attritionRate >= 24
                ? '#FFB15E'
                : '#53DCCB'
            ),
            borderRadius: 6,
            barThickness: 22,
          },
        ],
      },
      options: {
        indexAxis: 'y',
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
                const metric = departmentMetrics[ctx.dataIndex];
                if (!metric) return '';
                return [
                  `Attrition Rate: ${metric.attritionRate.toFixed(2)}%`,
                  `Exits: ${metric.exits} / ${metric.headcount} headcount`,
                  `Retained: ${metric.retained}`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: 45,
            grid: { color: 'rgba(216, 201, 255, 0.08)' },
            ticks: {
              color: 'rgba(216, 201, 255, 0.72)',
              font: { family: 'JetBrains Mono, monospace', size: 11 },
              callback: (val) => `${val}%`,
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: '#F5F0E8',
              font: { family: 'DM Sans, sans-serif', size: 12, weight: 500 },
            },
          },
        },
      },
    };
  }, [departmentMetrics]);

  // Chart 3: Exit Reasons Donut Chart
  const donutChartConfig: ChartConfiguration<'doughnut'> = useMemo(() => {
    const reasons = exitReasonsData.reasons;
    return {
      type: 'doughnut',
      data: {
        labels: reasons.map((r) => r.reason),
        datasets: [
          {
            data: reasons.map((r) => r.count),
            backgroundColor: reasons.map((_, idx) => DONUT_COLORS[idx % DONUT_COLORS.length]),
            borderColor: '#101024',
            borderWidth: 2,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        cutout: '64%',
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
                const item = reasons[ctx.dataIndex];
                if (!item) return '';
                return ` ${item.count} exits (${item.pctOfDocumentedExits.toFixed(1)}% of documented exits)`;
              },
            },
          },
        },
      },
    };
  }, [exitReasonsData]);

  // Chart 4: Overtime vs No Overtime Attrition Rate Comparison
  const overtimeChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    return {
      type: 'bar',
      data: {
        labels: overtimeMetrics.map((m) => m.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: overtimeMetrics.map((m) => Number(m.attritionRate.toFixed(2))),
            backgroundColor: ['#FF806E', '#53DCCB'],
            borderRadius: 10,
            barThickness: 56,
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
                const item = overtimeMetrics[ctx.dataIndex];
                if (!item) return '';
                return [
                  `Attrition Rate: ${item.attritionRate.toFixed(2)}%`,
                  `Exits: ${item.exits} of ${item.headcount} employees`,
                  `Retained: ${item.retained}`,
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
              callback: (val) => `${val}%`,
            },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: '#F5F0E8',
              font: { family: 'DM Sans, sans-serif', size: 13, weight: 600 },
            },
          },
        },
      },
    };
  }, [overtimeMetrics]);

  const cellLookup = useMemo(() => {
    const map = new Map<string, MatrixCell>();
    matrix.cells.forEach((c) => map.set(`${c.jobLevel}|||${c.location}`, c));
    return map;
  }, [matrix]);

  const otYes = overtimeMetrics.find((m) => m.overtime === 'Yes');
  const otNo = overtimeMetrics.find((m) => m.overtime === 'No');
  const otDelta = (otYes?.attritionRate ?? 0) - (otNo?.attritionRate ?? 0);

  return (
    <section
      id="patterns"
      className="border-b border-[#D8C9FF]/12 bg-[#101024] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#D8C9FF]/12 pb-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#9B70FF]">
              02. Workforce Patterns — Structural Formations
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#F5F0E8] text-balance sm:text-4xl">
              Where and Why Stars Fade
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#D8C9FF]/75">
            Four distinct visualisations mapping departmental attrition rates, job-level and
            location intersections, documented exit reasons, and overtime exposure.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Chart 1: Departmental Attrition (7 cols) */}
          <article className="observatory-panel rounded-2xl p-6 lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                  Departmental Attrition Rates
                </h3>
                <p className="mt-1 text-xs text-[#D8C9FF]/70">
                  Sorted descending by exit rate (department exits ÷ department headcount × 100).
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#D8C9FF]/60">Sorted Bar Chart</span>
            </div>

            {departmentMetrics.length === 0 ? (
              <div className="flex h-64 items-center justify-center text-sm text-[#D8C9FF]/60">
                No department records match the current filter.
              </div>
            ) : (
              <>
                <ChartJsCanvas
                  config={deptChartConfig}
                  heightClass="h-64"
                  ariaLabel="Horizontal bar chart showing departmental attrition rates sorted descending"
                />
                <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#D8C9FF]/12 pt-4 sm:grid-cols-4">
                  {departmentMetrics.slice(0, 4).map((d) => (
                    <div key={d.department} className="text-xs">
                      <div className="truncate font-medium text-[#F5F0E8]">{d.department}</div>
                      <div className="mt-0.5 font-mono tabular-nums text-[#D8C9FF]/75">
                        {d.exits}/{d.headcount}{' '}
                        <span className="text-[#FF806E]">({d.attritionRate.toFixed(1)}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </article>

          {/* Chart 4: Overtime & Attrition (5 cols) */}
          <article className="observatory-panel rounded-2xl p-6 lg:col-span-5">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                  Overtime & Attrition Exposure
                </h3>
                <p className="mt-1 text-xs text-[#D8C9FF]/70">
                  Comparing exit rates between employees logging overtime and non-overtime peers.
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#D8C9FF]/60">Comparison Bar</span>
            </div>

            <ChartJsCanvas
              config={overtimeChartConfig}
              heightClass="h-60"
              ariaLabel="Comparison bar chart of attrition rate by overtime status"
            />

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-[#D8C9FF]/12 pt-4">
              {overtimeMetrics.map((m) => (
                <div key={m.overtime}>
                  <div className="text-xs text-[#D8C9FF]/70">{m.label}</div>
                  <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#F5F0E8]">
                    {m.attritionRate.toFixed(1)}%
                  </div>
                  <div className="font-mono text-[11px] tabular-nums text-[#D8C9FF]/60">
                    {m.exits} exits / {m.headcount} staff
                  </div>
                </div>
              ))}
            </div>
            {otYes && otNo && otYes.headcount > 0 && otNo.headcount > 0 && (
              <p className="mt-3 text-xs text-[#FFB15E]">
                Observed gap: {otDelta >= 0 ? '+' : ''}
                {otDelta.toFixed(1)} percentage points for overtime cohorts.
              </p>
            )}
          </article>

          {/* Chart 2: Job Level × Location Heatmap (7 cols) */}
          <article className="observatory-panel rounded-2xl p-6 lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                  Job Level & Location Matrix
                </h3>
                <p className="mt-1 text-xs text-[#D8C9FF]/70">
                  Attrition rate (%) and exit counts across hierarchy tiers and Indian office hubs.
                </p>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-mono text-[#D8C9FF]/70">
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#53DCCB]/40" /> &lt;18%
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#9B70FF]/50" /> 18–26%
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#FFB15E]/55" /> 26–35%
                </span>
                <span className="flex items-center gap-1">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#FF806E]/65" /> 35%+
                </span>
              </div>
            </div>

            {matrix.jobLevels.length === 0 || matrix.locations.length === 0 ? (
              <div className="flex h-60 items-center justify-center text-sm text-[#D8C9FF]/60">
                No cells match the active filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-separate border-spacing-1.5 text-left">
                  <thead>
                    <tr>
                      <th className="py-1.5 pr-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[#D8C9FF]/60">
                        Job Level
                      </th>
                      {matrix.locations.map((loc) => (
                        <th
                          key={loc}
                          className="py-1.5 text-center font-mono text-[11px] font-medium uppercase tracking-wider text-[#D8C9FF]/75"
                        >
                          {loc}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.jobLevels.map((lvl) => (
                      <tr key={lvl}>
                        <td className="py-1 pr-2 text-xs font-medium text-[#F5F0E8] whitespace-nowrap">
                          {lvl}
                        </td>
                        {matrix.locations.map((loc) => {
                          const cell = cellLookup.get(`${lvl}|||${loc}`);
                          const headcount = cell?.headcount ?? 0;
                          const exits = cell?.exits ?? 0;
                          const rate = cell?.attritionRate ?? 0;
                          const style = getHeatmapCellStyle(rate, headcount);
                          return (
                            <td key={loc} className="p-0">
                              <button
                                type="button"
                                onMouseEnter={() => cell && setHoveredCell(cell)}
                                onFocus={() => cell && setHoveredCell(cell)}
                                onMouseLeave={() => setHoveredCell(null)}
                                style={{
                                  backgroundColor: style.bg,
                                  borderColor: style.border,
                                  color: style.text,
                                }}
                                className="flex w-full flex-col items-center justify-center rounded-lg border px-2 py-2.5 transition-transform duration-150 hover:scale-[1.03] cursor-default"
                              >
                                <span className="font-mono text-sm font-semibold tabular-nums">
                                  {headcount > 0 ? `${rate.toFixed(1)}%` : '—'}
                                </span>
                                <span className="mt-0.5 font-mono text-[10px] tabular-nums opacity-75">
                                  {headcount > 0 ? `${exits}/${headcount}` : '0/0'}
                                </span>
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 min-h-[20px] border-t border-[#D8C9FF]/12 pt-3 text-xs text-[#D8C9FF]/75">
              {hoveredCell ? (
                <span className="font-mono tabular-nums">
                  {hoveredCell.jobLevel} · {hoveredCell.location}: {hoveredCell.exits} exits out of{' '}
                  {hoveredCell.headcount} employees ({hoveredCell.attritionRate.toFixed(2)}%
                  attrition rate).
                </span>
              ) : (
                <span>Hover or focus any matrix cell to inspect subgroup counts and exact rates.</span>
              )}
            </div>
          </article>

          {/* Chart 3: Why People Leave Donut Chart (5 cols) */}
          <article className="observatory-panel rounded-2xl p-6 lg:col-span-5">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                  Why People Leave
                </h3>
                <p className="mt-1 text-xs text-[#D8C9FF]/70">
                  Documented exit reasons across {exitReasonsData.documentedExits.toLocaleString()}{' '}
                  departures (counts &amp; share).
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#D8C9FF]/60">Donut Chart</span>
            </div>

            {exitReasonsData.reasons.length === 0 ? (
              <div className="flex h-60 items-center justify-center text-sm text-[#D8C9FF]/60">
                No documented exit reasons in this selection.
              </div>
            ) : (
              <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
                <div className="relative sm:col-span-5">
                  <ChartJsCanvas
                    config={donutChartConfig}
                    heightClass="h-52"
                    ariaLabel="Donut chart of documented exit reasons"
                  />
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-mono text-2xl font-semibold tabular-nums text-[#F5F0E8]">
                      {exitReasonsData.documentedExits}
                    </span>
                    <span className="text-[10px] uppercase tracking-wider text-[#D8C9FF]/65">
                      documented
                    </span>
                  </div>
                </div>

                <ul className="space-y-2 sm:col-span-7">
                  {exitReasonsData.reasons.map((item, idx) => (
                    <li
                      key={item.reason}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="flex items-center gap-2 truncate text-[#F5F0E8]">
                        <span
                          className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{
                            backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length],
                          }}
                        />
                        <span className="truncate">{item.reason}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[#D8C9FF]/80 shrink-0">
                        {item.count}{' '}
                        <span className="text-[#D8C9FF]/55">
                          ({item.pctOfDocumentedExits.toFixed(1)}%)
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {exitReasonsData.missingReasonCount > 0 && (
              <p className="mt-4 border-t border-[#D8C9FF]/12 pt-3 text-[11px] text-[#FFB15E]">
                Note: Excludes {exitReasonsData.missingReasonCount} exit(s) with blank/missing
                Exit_Reason so unrecorded entries are not misclassified.
              </p>
            )}
          </article>
        </div>
      </div>
    </section>
  );
};
