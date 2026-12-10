import React, { useMemo } from 'react';
import { ChartConfiguration } from 'chart.js';
import { ShieldCheck } from 'lucide-react';
import { HighPerformerStats } from '../types/hr';
import { AnimatedNumber } from './AnimatedNumber';
import { ChartJsCanvas } from './ChartJsCanvas';

interface HighPerformerAnalysisProps {
  stats: HighPerformerStats;
}

export const HighPerformerAnalysis: React.FC<HighPerformerAnalysisProps> = ({
  stats,
}) => {
  const deptChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    const depts = stats.departmentBreakdown;
    return {
      type: 'bar',
      data: {
        labels: depts.map((d) => d.department),
        datasets: [
          {
            label: 'High-Performer Attrition Rate (%)',
            data: depts.map((d) => Number(d.attritionRate.toFixed(2))),
            backgroundColor: depts.map((d) =>
              d.attritionRate >= 30 ? '#FF806E' : '#FFB15E'
            ),
            borderRadius: 6,
            barThickness: 26,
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
                const d = depts[ctx.dataIndex];
                if (!d) return '';
                return [
                  `HP Attrition Rate: ${d.attritionRate.toFixed(2)}%`,
                  `HP Exits: ${d.exits} / ${d.highPerformers} strong performers`,
                  `Share of all HP Exits: ${d.shareOfHpExits.toFixed(1)}%`,
                ];
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 45,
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
              font: { family: 'DM Sans, sans-serif', size: 11 },
            },
          },
        },
      },
    };
  }, [stats]);

  const maxReasonCount =
    stats.exitReasons.length > 0
      ? Math.max(...stats.exitReasons.map((r) => r.count))
      : 1;

  return (
    <section
      id="high-performers"
      className="border-b border-[#D8C9FF]/12 bg-[radial-gradient(ellipse_at_bottom_left,rgba(48,32,92,0.42),#101024_65%)] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#D8C9FF]/12 pb-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FFB15E]">
              04. The Hidden Story — High-Performer Exits
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#F5F0E8] text-balance sm:text-4xl">
              Losing the Brightest Stars in the Sky
            </h2>
          </div>

          <div className="flex max-w-md items-start gap-2.5 rounded-xl border border-[#53DCCB]/28 bg-[#101024]/80 px-4 py-3 text-xs leading-relaxed text-[#D8C9FF]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#53DCCB]" aria-hidden="true" />
            <span>
              <strong>Responsible HR Principle:</strong> Strong-performer analytics identify
              systemic retention gaps—never individual risk predictions or punitive actions against
              employees.
            </span>
          </div>
        </div>

        {/* Highlight Metrics Row */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="observatory-panel rounded-2xl p-6">
            <div className="font-mono text-xs uppercase tracking-wider text-[#D8C9FF]/65">
              Strong Performers (Rating 4 &amp; 5)
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="font-serif text-4xl font-semibold text-[#F5F0E8]">
                <AnimatedNumber value={stats.totalHighPerformers} />
              </span>
              <span className="font-mono text-xs text-[#D8C9FF]/65">employees</span>
            </div>
            <p className="mt-2 text-xs text-[#D8C9FF]/70">
              Employees with Performance_Rating equal to 4 or 5 in the active filter.
            </p>
          </div>

          <div className="observatory-panel rounded-2xl p-6">
            <div className="font-mono text-xs uppercase tracking-wider text-[#FFB15E]">
              High-Performer Exits
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="font-serif text-4xl font-semibold text-[#FFB15E]">
                <AnimatedNumber value={stats.highPerformerExits} />
              </span>
              <span className="font-mono text-xs text-[#D8C9FF]/75">
                ({stats.shareOfAllExits.toFixed(1)}% of total exits)
              </span>
            </div>
            <p className="mt-2 text-xs text-[#D8C9FF]/70">
              Regrettable departures carrying high replacement cost and domain knowledge loss.
            </p>
          </div>

          <div className="observatory-panel rounded-2xl p-6">
            <div className="font-mono text-xs uppercase tracking-wider text-[#FF806E]">
              Strong-Performer Attrition Rate
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="font-serif text-4xl font-semibold text-[#FF806E]">
                <AnimatedNumber value={stats.highPerformerAttritionRate} decimals={1} suffix="%" />
              </span>
              <span className="font-mono text-xs text-[#D8C9FF]/70">
                vs {stats.nonHighPerformerAttritionRate.toFixed(1)}% (Rating 1–3)
              </span>
            </div>
            <p className="mt-2 text-xs text-[#D8C9FF]/70">
              Calculated as HP exits ÷ total strong performers × 100.
            </p>
          </div>
        </div>

        {/* Visualisations Grid: Dept Distribution + Exit Reasons among High Performers */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Departmental High-Performer Attrition (7 cols) */}
          <article className="observatory-panel rounded-2xl p-6 lg:col-span-7">
            <div className="mb-4">
              <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                High-Performer Attrition by Department
              </h3>
              <p className="mt-1 text-xs text-[#D8C9FF]/70">
                Attrition rate among Rating 4–5 employees within each department (hover for exact
                exit counts).
              </p>
            </div>

            {stats.departmentBreakdown.length === 0 ? (
              <div className="flex h-60 items-center justify-center text-sm text-[#D8C9FF]/60">
                No high-performer records match the active filters.
              </div>
            ) : (
              <>
                <ChartJsCanvas
                  config={deptChartConfig}
                  heightClass="h-64"
                  ariaLabel="High performer attrition rate by department"
                />
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#D8C9FF]/12 pt-4 sm:grid-cols-4">
                  {stats.departmentBreakdown.slice(0, 4).map((d) => (
                    <div key={d.department} className="text-xs">
                      <div className="truncate font-medium text-[#F5F0E8]">{d.department}</div>
                      <div className="mt-0.5 font-mono tabular-nums text-[#FFB15E]">
                        {d.exits} / {d.highPerformers}{' '}
                        <span className="text-[#D8C9FF]/65">({d.attritionRate.toFixed(1)}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </article>

          {/* Exit Reasons Among Strong Performers (5 cols) */}
          <article className="observatory-panel flex flex-col justify-between rounded-2xl p-6 lg:col-span-5">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                Why High Performers Leave
              </h3>
              <p className="mt-1 text-xs text-[#D8C9FF]/70">
                Documented exit reasons among departing Rating 4–5 employees.
              </p>

              {stats.exitReasons.length === 0 ? (
                <div className="flex h-52 items-center justify-center text-sm text-[#D8C9FF]/60">
                  No strong-performer exits in this selection.
                </div>
              ) : (
                <div className="mt-5 space-y-3.5">
                  {stats.exitReasons.map((item) => {
                    const widthPct = (item.count / maxReasonCount) * 100;
                    return (
                      <div key={item.reason}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-[#F5F0E8]">{item.reason}</span>
                          <span className="font-mono tabular-nums text-[#D8C9FF]/80">
                            {item.count}{' '}
                            <span className="text-[#D8C9FF]/55">
                              ({item.pctOfDocumentedExits.toFixed(1)}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#30205C]/65">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-[#FFB15E] to-[#FF806E] transition-all duration-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-[#D8C9FF]/12 pt-4 text-xs leading-relaxed text-[#D8C9FF]/75">
              High-performer retention requires proactive recognition, fair workload boundaries, and
              visible promotion pathways—not reactive exit counteroffers.
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
