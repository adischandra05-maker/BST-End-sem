import React, { useMemo, useState } from 'react';
import { ChartConfiguration } from 'chart.js';
import {
  CheckCircle2,
  Download,
  FileText,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { UserSession } from '../types/auth';
import {
  DepartmentMetric,
  ExitReasonMetric,
  FilterState,
  HighPerformerStats,
  HrStoryData,
  KpiMetrics,
  MatrixCell,
  OvertimeMetric,
} from '../types/hr';
import { REPORTING_PERIOD } from '../utils/csvLoader';
import { formatFilterSummary } from '../utils/hrAnalytics';
import {
  ExecutiveReportConfig,
  exportExecutiveReportPdf,
  ReportTheme,
} from '../utils/pdfReport';
import { BrandLogo } from './BrandLogo';
import { ChartJsCanvas } from './ChartJsCanvas';
import { Tactile3DButton } from './Tactile3DButton';

interface ExecutiveReportGeneratorProps {
  session: UserSession;
  datasetName: string;
  filters: FilterState;
  kpis: KpiMetrics;
  departmentMetrics: DepartmentMetric[];
  overtimeMetrics: OvertimeMetric[];
  exitReasonsData: {
    reasons: ExitReasonMetric[];
    missingReasonCount: number;
    documentedExits: number;
    totalExits: number;
  };
  matrix: {
    jobLevels: string[];
    locations: string[];
    cells: MatrixCell[];
  };
  highPerformerStats: HighPerformerStats;
  story: HrStoryData;
}

export const ExecutiveReportGenerator: React.FC<ExecutiveReportGeneratorProps> = ({
  session,
  datasetName,
  filters,
  kpis,
  departmentMetrics,
  overtimeMetrics,
  exitReasonsData,
  matrix,
  highPerformerStats,
  story,
}) => {
  const defaultTitle = 'Workforce Attrition Executive Brief';
  const defaultPreparedFor = 'Executive Leadership & People Committee';
  const defaultPreparedBy = `${session.name} · ${session.role}`;

  const [title, setTitle] = useState(defaultTitle);
  const [preparedFor, setPreparedFor] = useState(defaultPreparedFor);
  const [preparedBy, setPreparedBy] = useState(defaultPreparedBy);
  const [executiveNote, setExecutiveNote] = useState('');
  const [theme, setTheme] = useState<ReportTheme>('editorial');

  const [includeFilters, setIncludeFilters] = useState(true);
  const [includeKpis, setIncludeKpis] = useState(true);
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeMatrix, setIncludeMatrix] = useState(true);
  const [includeFindings, setIncludeFindings] = useState(true);
  const [includeHighPerformers, setIncludeHighPerformers] = useState(true);
  const [includeRecommendations, setIncludeRecommendations] = useState(true);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const isDarkPreview = theme === 'cosmic';

  const reportConfig: ExecutiveReportConfig = {
    title,
    preparedFor,
    preparedBy,
    executiveNote,
    theme,
    includeFilters,
    includeKpis,
    includeCharts,
    includeMatrix,
    includeFindings,
    includeHighPerformers,
    includeRecommendations,
  };

  const deptChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    const labelColor = isDarkPreview ? '#F5F0E8' : '#181830';
    const tickColor = isDarkPreview ? 'rgba(216,201,255,0.75)' : '#525270';
    const gridColor = isDarkPreview ? 'rgba(216,201,255,0.1)' : 'rgba(16,16,36,0.08)';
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
                ? '#E05A47'
                : d.attritionRate >= 24
                ? '#E59238'
                : '#249E8E'
            ),
            borderRadius: 5,
            barThickness: 18,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: 45,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: 'JetBrains Mono, monospace', size: 10 },
              callback: (v) => `${v}%`,
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: labelColor,
              font: { family: 'DM Sans, sans-serif', size: 11, weight: 500 },
            },
          },
        },
      },
    };
  }, [departmentMetrics, isDarkPreview]);

  const overtimeChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    const labelColor = isDarkPreview ? '#F5F0E8' : '#181830';
    const tickColor = isDarkPreview ? 'rgba(216,201,255,0.75)' : '#525270';
    const gridColor = isDarkPreview ? 'rgba(216,201,255,0.1)' : 'rgba(16,16,36,0.08)';
    return {
      type: 'bar',
      data: {
        labels: overtimeMetrics.map((m) => m.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: overtimeMetrics.map((m) => Number(m.attritionRate.toFixed(2))),
            backgroundColor: ['#E05A47', '#249E8E'],
            borderRadius: 8,
            barThickness: 46,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 50,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: 'JetBrains Mono, monospace', size: 10 },
              callback: (v) => `${v}%`,
            },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: labelColor,
              font: { family: 'DM Sans, sans-serif', size: 11, weight: 600 },
            },
          },
        },
      },
    };
  }, [overtimeMetrics, isDarkPreview]);

  const reasonsChartConfig: ChartConfiguration<'bar'> = useMemo(() => {
    const labelColor = isDarkPreview ? '#F5F0E8' : '#181830';
    const tickColor = isDarkPreview ? 'rgba(216,201,255,0.75)' : '#525270';
    const gridColor = isDarkPreview ? 'rgba(216,201,255,0.1)' : 'rgba(16,16,36,0.08)';
    const palette = ['#E05A47', '#E59238', '#7C4DFF', '#249E8E', '#8F7BE8', '#4F6FE8'];
    return {
      type: 'bar',
      data: {
        labels: exitReasonsData.reasons.map((r) => r.reason),
        datasets: [
          {
            label: 'Documented Exits',
            data: exitReasonsData.reasons.map((r) => r.count),
            backgroundColor: exitReasonsData.reasons.map(
              (_, i) => palette[i % palette.length]
            ),
            borderRadius: 5,
            barThickness: 16,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              font: { family: 'JetBrains Mono, monospace', size: 10 },
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: labelColor,
              font: { family: 'DM Sans, sans-serif', size: 11 },
            },
          },
        },
      },
    };
  }, [exitReasonsData, isDarkPreview]);

  const matrixLookup = useMemo(() => {
    const map = new Map<string, MatrixCell>();
    matrix.cells.forEach((c) => map.set(`${c.jobLevel}|||${c.location}`, c));
    return map;
  }, [matrix]);

  const handleDownloadPdf = () => {
    exportExecutiveReportPdf(reportConfig, {
      datasetName,
      filters,
      kpis,
      departmentMetrics,
      overtimeMetrics,
      exitReasonsData,
      matrix,
      highPerformer: highPerformerStats,
      story,
    });
    setExportStatus(
      `Exported "${title || defaultTitle}" (${kpis.headcount.toLocaleString()} records) as a multi-page PDF with embedded charts.`
    );
  };

  const handlePrint = () => {
    window.print();
  };

  const handleReset = () => {
    setTitle(defaultTitle);
    setPreparedFor(defaultPreparedFor);
    setPreparedBy(defaultPreparedBy);
    setExecutiveNote('');
    setTheme('editorial');
    setIncludeFilters(true);
    setIncludeKpis(true);
    setIncludeCharts(true);
    setIncludeMatrix(true);
    setIncludeFindings(true);
    setIncludeHighPerformers(true);
    setIncludeRecommendations(true);
    setExportStatus(null);
  };

  const generatedDate = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <section
      id="report-generator"
      className="border-b border-[#D8C9FF]/12 bg-[#101024] py-12 sm:py-16 print:border-none print:bg-white print:p-0"
    >
      <div className="mx-auto max-w-[1380px] px-4 sm:px-8 print:max-w-none print:px-0">
        {/* Studio Header (hidden on print) */}
        <div className="mb-8 flex flex-col justify-between gap-5 border-b border-[#D8C9FF]/14 pb-6 lg:flex-row lg:items-end print:hidden">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#9B70FF]">
              Executive Report Studio
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#F5F0E8] text-balance sm:text-4xl">
              Executive Report Generator
            </h2>
            <p className="mt-2 text-sm text-[#D8C9FF]/75">
              Assemble a board-ready report reflecting your active filter slice, live KPIs,
              embedded Chart.js figures, Context → Insight findings, and prioritized HR actions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Tactile3DButton variant="surface" size="md" onClick={handlePrint}>
              <Printer className="h-4 w-4 text-[#53DCCB]" aria-hidden="true" />
              <span>Print Brief</span>
            </Tactile3DButton>

            <Tactile3DButton variant="primary" size="md" onClick={handleDownloadPdf}>
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Download Executive PDF</span>
            </Tactile3DButton>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-12 print:block">
          {/* Left Builder Controls (4 cols, hidden when printing) */}
          <aside className="space-y-6 xl:col-span-4 print:hidden">
            <div className="observatory-panel rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#D8C9FF]/12 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#9B70FF]" aria-hidden="true" />
                  <h3 className="font-serif text-lg font-semibold text-[#F5F0E8]">
                    Report Configuration
                  </h3>
                </div>
                <Tactile3DButton variant="ghost" size="xs" onClick={handleReset}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </Tactile3DButton>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label
                    htmlFor="report-title-input"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                  >
                    Report Title
                  </label>
                  <input
                    id="report-title-input"
                    type="text"
                    value={title}
                    maxLength={90}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3.5 py-2 text-sm text-[#F5F0E8] focus:border-[#9B70FF] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  <div>
                    <label
                      htmlFor="report-for-input"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                    >
                      Prepared For
                    </label>
                    <input
                      id="report-for-input"
                      type="text"
                      value={preparedFor}
                      maxLength={80}
                      onChange={(e) => setPreparedFor(e.target.value)}
                      className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3.5 py-2 text-sm text-[#F5F0E8] focus:border-[#9B70FF] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="report-by-input"
                      className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                    >
                      Prepared By
                    </label>
                    <input
                      id="report-by-input"
                      type="text"
                      value={preparedBy}
                      maxLength={80}
                      onChange={(e) => setPreparedBy(e.target.value)}
                      className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3.5 py-2 text-sm text-[#F5F0E8] focus:border-[#9B70FF] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="report-note-input"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70"
                  >
                    HR Head Cover Note (Optional)
                  </label>
                  <textarea
                    id="report-note-input"
                    rows={3}
                    value={executiveNote}
                    maxLength={480}
                    onChange={(e) => setExecutiveNote(e.target.value)}
                    placeholder="Add context for the People Committee or highlight an urgent priority..."
                    className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3.5 py-2 text-xs leading-relaxed text-[#F5F0E8] placeholder-[#D8C9FF]/35 focus:border-[#9B70FF] focus:outline-none"
                  />
                </div>

                {/* Visual Style Selector */}
                <div>
                  <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70">
                    Document Style
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Tactile3DButton
                      type="button"
                      variant={theme === 'editorial' ? 'turquoise' : 'surface'}
                      size="sm"
                      active={theme === 'editorial'}
                      onClick={() => setTheme('editorial')}
                      className="w-full"
                    >
                      Editorial Paper
                    </Tactile3DButton>
                    <Tactile3DButton
                      type="button"
                      variant={theme === 'cosmic' ? 'violet' : 'surface'}
                      size="sm"
                      active={theme === 'cosmic'}
                      onClick={() => setTheme('cosmic')}
                      className="w-full"
                    >
                      Cosmic Dark
                    </Tactile3DButton>
                  </div>
                </div>

                {/* Section Inclusion Toggles */}
                <div className="border-t border-[#D8C9FF]/12 pt-4">
                  <div className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/70">
                    Included Sections
                  </div>
                  <div className="space-y-2 text-xs text-[#F5F0E8]/90">
                    {[
                      {
                        label: 'Current Filters & Scope Banner',
                        checked: includeFilters,
                        onChange: setIncludeFilters,
                      },
                      {
                        label: 'Executive KPI Scorecard',
                        checked: includeKpis,
                        onChange: setIncludeKpis,
                      },
                      {
                        label: 'Charts (Department, Overtime, Exit Reasons)',
                        checked: includeCharts,
                        onChange: setIncludeCharts,
                      },
                      {
                        label: 'Job Level × Location Matrix Table',
                        checked: includeMatrix,
                        onChange: setIncludeMatrix,
                      },
                      {
                        label: 'Context & Key Analytical Findings',
                        checked: includeFindings,
                        onChange: setIncludeFindings,
                      },
                      {
                        label: 'High-Performer Retention Spotlight',
                        checked: includeHighPerformers,
                        onChange: setIncludeHighPerformers,
                      },
                      {
                        label: 'Prioritized HR Recommendations (Action Plan)',
                        checked: includeRecommendations,
                        onChange: setIncludeRecommendations,
                      },
                    ].map((item) => (
                      <label
                        key={item.label}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#D8C9FF]/10 bg-[#101024]/50 px-3 py-2 hover:border-[#9B70FF]/35"
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={(e) => item.onChange(e.target.checked)}
                          className="h-4 w-4 rounded accent-[#9B70FF]"
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {exportStatus && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-[#53DCCB]/40 bg-[#53DCCB]/10 px-3.5 py-2.5 text-xs text-[#F5F0E8]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#53DCCB]" />
                  <span>{exportStatus}</span>
                </div>
              )}

              <Tactile3DButton
                variant="primary"
                size="md"
                onClick={handleDownloadPdf}
                className="w-full"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Generate Polished PDF</span>
              </Tactile3DButton>
            </div>
          </aside>

          {/* Right Live Report Preview Sheet (8 cols) */}
          <div className="xl:col-span-8 print:w-full">
            <article
              id="executive-report-sheet"
              className={`overflow-hidden rounded-3xl border shadow-[0_28px_80px_rgba(6,6,20,0.75)] transition-colors duration-200 print:rounded-none print:border-none print:shadow-none ${
                isDarkPreview
                  ? 'border-[#D8C9FF]/18 bg-[#14132D] text-[#F5F0E8]'
                  : 'border-[#DED7CA] bg-[#FAF8F4] text-[#181830]'
              }`}
            >
              {/* Report Masthead */}
              <header className="border-b border-[#9B70FF]/35 bg-[#101024] px-6 py-7 text-[#F5F0E8] sm:px-9">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <BrandLogo size="md" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#53DCCB]">
                        AttritionLens · Executive Intelligence Brief
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-semibold leading-tight text-[#F5F0E8] sm:text-3xl">
                        {title || defaultTitle}
                      </h3>
                    </div>
                  </div>
                  <div className="text-left font-mono text-[11px] text-[#D8C9FF]/75 sm:text-right">
                    <div>Generated: {generatedDate}</div>
                    <div className="mt-0.5 text-[#53DCCB]">{REPORTING_PERIOD}</div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#D8C9FF]/14 pt-4 text-xs text-[#D8C9FF]/80">
                  <span>
                    <strong className="font-medium text-[#F5F0E8]">Prepared For:</strong>{' '}
                    {preparedFor || defaultPreparedFor}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="font-medium text-[#F5F0E8]">Prepared By:</strong>{' '}
                    {preparedBy || defaultPreparedBy}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-[#D8C9FF]/65">
                    Source: {datasetName}
                  </span>
                </div>
              </header>

              {/* Report Body */}
              <div className="space-y-8 p-6 sm:p-9">
                {/* Active Filters Scope */}
                {includeFilters && (
                  <div
                    className={`rounded-2xl border px-5 py-4 ${
                      isDarkPreview
                        ? 'border-[#D8C9FF]/14 bg-[#19173A]/75'
                        : 'border-[#DED7CA] bg-[#F2EFE7]'
                    }`}
                  >
                    <div
                      className={`font-mono text-[10px] uppercase tracking-wider ${
                        isDarkPreview ? 'text-[#53DCCB]' : 'text-[#246A62]'
                      }`}
                    >
                      Active Analytical Scope
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
                      <span>{formatFilterSummary(filters)}</span>
                      <span className="font-mono text-xs tabular-nums opacity-80">
                        {kpis.headcount.toLocaleString()} employees in active slice
                      </span>
                    </div>
                  </div>
                )}

                {/* Optional Cover Note */}
                {executiveNote.trim() && (
                  <div
                    className={`rounded-2xl border px-5 py-4 ${
                      isDarkPreview
                        ? 'border-[#9B70FF]/35 bg-[#30205C]/30'
                        : 'border-[#9B70FF]/35 bg-[#EFEBF9]'
                    }`}
                  >
                    <div
                      className={`font-mono text-[10px] uppercase tracking-wider ${
                        isDarkPreview ? 'text-[#9B70FF]' : 'text-[#4C2F9E]'
                      }`}
                    >
                      HR Head Cover Note
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed">
                      {executiveNote}
                    </p>
                  </div>
                )}

                {/* 01. Executive KPIs */}
                {includeKpis && (
                  <section className="space-y-4">
                    <div className="border-b border-current/12 pb-2">
                      <div
                        className={`font-mono text-[10px] uppercase tracking-widest ${
                          isDarkPreview ? 'text-[#9B70FF]' : 'text-[#4C2F9E]'
                        }`}
                      >
                        01 · Workforce Scorecard
                      </div>
                      <h4 className="mt-0.5 font-serif text-xl font-semibold">
                        Executive KPI Summary
                      </h4>
                    </div>

                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      {[
                        {
                          label: 'Total Headcount',
                          value: kpis.headcount.toLocaleString(),
                          detail: `${kpis.retained.toLocaleString()} retained`,
                          accent: isDarkPreview ? 'text-[#53DCCB]' : 'text-[#187A6D]',
                        },
                        {
                          label: 'Overall Attrition',
                          value: `${kpis.attritionRate.toFixed(1)}%`,
                          detail: `${kpis.exits.toLocaleString()} total exits`,
                          accent: isDarkPreview ? 'text-[#FF806E]' : 'text-[#C03E2E]',
                        },
                        {
                          label: 'Voluntary Share',
                          value: `${kpis.voluntaryPctOfExits.toFixed(1)}%`,
                          detail: `${kpis.voluntaryExits} vol · ${kpis.involuntaryExits} invol`,
                          accent: isDarkPreview ? 'text-[#FFB15E]' : 'text-[#B06412]',
                        },
                        {
                          label: 'Top Talent Attrition',
                          value: `${highPerformerStats.highPerformerAttritionRate.toFixed(1)}%`,
                          detail: `${highPerformerStats.highPerformerExits}/${highPerformerStats.totalHighPerformers} · ${kpis.avgTenureLeavers.toFixed(1)}y avg tenure`,
                          accent: isDarkPreview ? 'text-[#9B70FF]' : 'text-[#4C2F9E]',
                        },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className={`rounded-2xl border p-4 ${
                            isDarkPreview
                              ? 'border-[#D8C9FF]/14 bg-[#19173A]/65'
                              : 'border-[#DED7CA] bg-white'
                          }`}
                        >
                          <div className="font-mono text-[10px] uppercase tracking-wider opacity-65">
                            {kpi.label}
                          </div>
                          <div
                            className={`mt-1.5 font-serif text-2xl font-semibold tabular-nums ${kpi.accent}`}
                          >
                            {kpi.value}
                          </div>
                          <div className="mt-1 font-mono text-[11px] tabular-nums opacity-70">
                            {kpi.detail}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 02. Visual Charts */}
                {includeCharts && (
                  <section className="space-y-5">
                    <div className="border-b border-current/12 pb-2">
                      <div
                        className={`font-mono text-[10px] uppercase tracking-widest ${
                          isDarkPreview ? 'text-[#53DCCB]' : 'text-[#187A6D]'
                        }`}
                      >
                        02 · Visual Evidence
                      </div>
                      <h4 className="mt-0.5 font-serif text-xl font-semibold">
                        Departmental, Overtime &amp; Exit Reason Charts
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                      <div
                        className={`rounded-2xl border p-4 lg:col-span-12 ${
                          isDarkPreview
                            ? 'border-[#D8C9FF]/14 bg-[#19173A]/55'
                            : 'border-[#DED7CA] bg-white'
                        }`}
                      >
                        <div className="mb-3 flex items-baseline justify-between gap-2">
                          <h5 className="font-serif text-base font-semibold">
                            Departmental Attrition Rates (%)
                          </h5>
                          <span className="font-mono text-[10px] opacity-65">
                            Sorted Descending
                          </span>
                        </div>
                        <ChartJsCanvas
                          config={deptChartConfig}
                          heightClass="h-56"
                          ariaLabel="Report departmental attrition bar chart"
                        />
                      </div>

                      <div
                        className={`rounded-2xl border p-4 lg:col-span-6 ${
                          isDarkPreview
                            ? 'border-[#D8C9FF]/14 bg-[#19173A]/55'
                            : 'border-[#DED7CA] bg-white'
                        }`}
                      >
                        <h5 className="mb-3 font-serif text-base font-semibold">
                          Overtime vs No-Overtime Exposure
                        </h5>
                        <ChartJsCanvas
                          config={overtimeChartConfig}
                          heightClass="h-48"
                          ariaLabel="Report overtime comparison chart"
                        />
                      </div>

                      <div
                        className={`rounded-2xl border p-4 lg:col-span-6 ${
                          isDarkPreview
                            ? 'border-[#D8C9FF]/14 bg-[#19173A]/55'
                            : 'border-[#DED7CA] bg-white'
                        }`}
                      >
                        <h5 className="mb-3 font-serif text-base font-semibold">
                          Documented Exit Reasons (n={exitReasonsData.documentedExits})
                        </h5>
                        {exitReasonsData.reasons.length === 0 ? (
                          <p className="py-10 text-center text-xs opacity-65">
                            No documented exit reasons in the current slice.
                          </p>
                        ) : (
                          <ChartJsCanvas
                            config={reasonsChartConfig}
                            heightClass="h-48"
                            ariaLabel="Report exit reasons chart"
                          />
                        )}
                      </div>
                    </div>
                  </section>
                )}

                {/* Job Level x Location Matrix */}
                {includeMatrix &&
                  matrix.jobLevels.length > 0 &&
                  matrix.locations.length > 0 && (
                    <section className="space-y-3">
                      <div className="border-b border-current/12 pb-2">
                        <h4 className="font-serif text-lg font-semibold">
                          Job Level &times; Location Attrition Matrix
                        </h4>
                      </div>
                      <div
                        className={`overflow-x-auto rounded-2xl border p-4 ${
                          isDarkPreview
                            ? 'border-[#D8C9FF]/14 bg-[#19173A]/55'
                            : 'border-[#DED7CA] bg-white'
                        }`}
                      >
                        <table className="w-full min-w-[520px] text-left text-xs">
                          <thead>
                            <tr className="border-b border-current/12">
                              <th className="py-2 pr-3 font-mono text-[10px] uppercase tracking-wider opacity-65">
                                Job Level
                              </th>
                              {matrix.locations.map((loc) => (
                                <th
                                  key={loc}
                                  className="py-2 text-center font-mono text-[10px] uppercase tracking-wider opacity-70"
                                >
                                  {loc}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {matrix.jobLevels.map((lvl) => (
                              <tr key={lvl} className="border-b border-current/8 last:border-none">
                                <td className="py-2 pr-3 font-medium whitespace-nowrap">
                                  {lvl}
                                </td>
                                {matrix.locations.map((loc) => {
                                  const cell = matrixLookup.get(`${lvl}|||${loc}`);
                                  const hc = cell?.headcount ?? 0;
                                  const rate = cell?.attritionRate ?? 0;
                                  const tone =
                                    hc === 0
                                      ? 'opacity-45'
                                      : rate >= 35
                                      ? isDarkPreview
                                        ? 'font-semibold text-[#FF806E]'
                                        : 'font-semibold text-[#C03E2E]'
                                      : rate >= 26
                                      ? isDarkPreview
                                        ? 'font-semibold text-[#FFB15E]'
                                        : 'font-semibold text-[#B06412]'
                                      : isDarkPreview
                                      ? 'text-[#53DCCB]'
                                      : 'text-[#187A6D]';
                                  return (
                                    <td
                                      key={loc}
                                      className={`py-2 text-center font-mono tabular-nums ${tone}`}
                                    >
                                      {hc > 0 ? `${rate.toFixed(1)}% (${cell?.exits}/${hc})` : '—'}
                                    </td>
                                  );
                                })}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                {/* 03. Findings & Context */}
                {includeFindings && (
                  <section className="space-y-4">
                    <div className="border-b border-current/12 pb-2">
                      <div
                        className={`font-mono text-[10px] uppercase tracking-widest ${
                          isDarkPreview ? 'text-[#FFB15E]' : 'text-[#B06412]'
                        }`}
                      >
                        03 · Context &amp; Key Findings
                      </div>
                      <h4 className="mt-0.5 font-serif text-xl font-semibold">
                        {story.contextHeadline}
                      </h4>
                    </div>

                    {story.isSmallSample && (
                      <div
                        className={`rounded-xl border px-4 py-3 text-xs ${
                          isDarkPreview
                            ? 'border-[#FFB15E]/40 bg-[#FFB15E]/10 text-[#F5F0E8]'
                            : 'border-[#E59238]/50 bg-[#FFF5E8] text-[#663A0A]'
                        }`}
                      >
                        <strong>Sample Caution:</strong> {story.sampleCautionMessage}
                      </div>
                    )}

                    <p className="text-sm leading-relaxed opacity-90">{story.contextSummary}</p>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {story.insights.map((ins, idx) => (
                        <div
                          key={ins.id}
                          className={`rounded-2xl border p-4 ${
                            isDarkPreview
                              ? 'border-[#D8C9FF]/14 bg-[#19173A]/55'
                              : 'border-[#DED7CA] bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h5 className="font-serif text-base font-semibold">
                              0{idx + 1}. {ins.title}
                            </h5>
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums ${
                                isDarkPreview ? 'text-[#FFB15E]' : 'text-[#B06412]'
                              }`}
                            >
                              {ins.metricCallout}
                            </span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed opacity-85">{ins.detail}</p>
                        </div>
                      ))}
                    </div>

                    {includeHighPerformers && (
                      <div
                        className={`rounded-2xl border p-4 ${
                          isDarkPreview
                            ? 'border-[#FFB15E]/35 bg-[#FFB15E]/8'
                            : 'border-[#E59238]/40 bg-[#FFF8EE]'
                        }`}
                      >
                        <div
                          className={`font-mono text-[10px] uppercase tracking-wider ${
                            isDarkPreview ? 'text-[#FFB15E]' : 'text-[#B06412]'
                          }`}
                        >
                          High-Performer Spotlight (Ratings 4–5)
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed">
                          <strong>
                            {highPerformerStats.highPerformerExits} of{' '}
                            {highPerformerStats.totalHighPerformers}
                          </strong>{' '}
                          high performers exited (
                          <strong>
                            {highPerformerStats.highPerformerAttritionRate.toFixed(2)}%
                          </strong>{' '}
                          vs {highPerformerStats.nonHighPerformerAttritionRate.toFixed(2)}% for
                          peers). Top recorded exit reason:{' '}
                          <strong>
                            {highPerformerStats.exitReasons[0]?.reason || 'Not recorded'}
                          </strong>
                          .
                        </p>
                      </div>
                    )}
                  </section>
                )}

                {/* 04. Recommendations */}
                {includeRecommendations && (
                  <section className="space-y-4">
                    <div className="border-b border-current/12 pb-2">
                      <div
                        className={`font-mono text-[10px] uppercase tracking-widest ${
                          isDarkPreview ? 'text-[#FF806E]' : 'text-[#C03E2E]'
                        }`}
                      >
                        04 · Recommended Action Plan
                      </div>
                      <h4 className="mt-0.5 font-serif text-xl font-semibold">
                        Prioritized Interventions for HR Leadership
                      </h4>
                    </div>

                    <div className="space-y-4">
                      {story.recommendations.map((rec, idx) => (
                        <div
                          key={rec.id}
                          className={`rounded-2xl border p-5 ${
                            isDarkPreview
                              ? 'border-[#D8C9FF]/14 bg-[#19173A]/65'
                              : 'border-[#DED7CA] bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <span
                              className={`font-mono text-[10px] uppercase tracking-wider ${
                                isDarkPreview ? 'text-[#9B70FF]' : 'text-[#4C2F9E]'
                              }`}
                            >
                              Priority 0{idx + 1} · {rec.area}
                            </span>
                            <span className="font-mono text-[11px] opacity-75">
                              KPI: {rec.kpi}
                            </span>
                          </div>
                          <h5 className="mt-1 font-serif text-lg font-semibold">{rec.title}</h5>

                          <div className="mt-3 grid grid-cols-1 gap-3 text-xs leading-relaxed md:grid-cols-3">
                            <div>
                              <div className="font-mono text-[10px] uppercase tracking-wider opacity-60">
                                Evidence
                              </div>
                              <p className="mt-1 opacity-90">{rec.evidence}</p>
                            </div>
                            <div>
                              <div className="font-mono text-[10px] uppercase tracking-wider opacity-60">
                                Why It Matters
                              </div>
                              <p className="mt-1 opacity-85">{rec.whyItMatters}</p>
                            </div>
                            <div>
                              <div className="font-mono text-[10px] uppercase tracking-wider opacity-60">
                                Implementation
                              </div>
                              <p className="mt-1 opacity-85">{rec.implementation}</p>
                            </div>
                          </div>

                          <div
                            className={`mt-3 rounded-xl px-3.5 py-2 text-[11px] ${
                              isDarkPreview
                                ? 'bg-[#30205C]/45 text-[#53DCCB]'
                                : 'bg-[#F2EFE7] text-[#187A6D]'
                            }`}
                          >
                            {rec.proposedTarget}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Report Footer Disclaimer */}
                <footer className="border-t border-current/12 pt-4 text-[11px] italic opacity-65">
                  Methodological Note: Figures are computed client-side from the active synthetic HR
                  dataset ({REPORTING_PERIOD}, MBBA 3070L, Bennett University). Observed patterns are
                  descriptive associations and do not establish causal proof.
                </footer>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
};
