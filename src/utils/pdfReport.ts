import { Chart, ChartConfiguration, Plugin, registerables } from 'chart.js';
import { jsPDF } from 'jspdf';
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
import { REPORTING_PERIOD } from './csvLoader';
import { formatFilterSummary } from './hrAnalytics';

Chart.register(...registerables);

export type ReportTheme = 'editorial' | 'cosmic';

export interface ExecutiveReportConfig {
  title: string;
  preparedFor: string;
  preparedBy: string;
  executiveNote: string;
  theme: ReportTheme;
  includeFilters: boolean;
  includeKpis: boolean;
  includeCharts: boolean;
  includeMatrix: boolean;
  includeFindings: boolean;
  includeHighPerformers: boolean;
  includeRecommendations: boolean;
}

export interface ExecutiveReportData {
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
  highPerformer: HighPerformerStats;
  story: HrStoryData;
}

function renderChartToPng(
  config: ChartConfiguration,
  bgHex: string,
  width = 880,
  height = 420
): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const bgPlugin: Plugin = {
    id: 'pdfChartBg',
    beforeDraw: (chart) => {
      const c = chart.ctx;
      c.save();
      c.fillStyle = bgHex;
      c.fillRect(0, 0, chart.width, chart.height);
      c.restore();
    },
  };

  const cloned: ChartConfiguration = {
    ...config,
    plugins: [...(config.plugins ?? []), bgPlugin],
    options: {
      ...(config.options ?? {}),
      responsive: false,
      maintainAspectRatio: false,
      animation: false,
    },
  };

  const instance = new Chart(ctx, cloned);
  instance.update('none');
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  instance.destroy();
  return dataUrl;
}

function buildDeptChartImage(
  departmentMetrics: DepartmentMetric[],
  theme: ReportTheme
): string | null {
  if (departmentMetrics.length === 0) return null;
  const isDark = theme === 'cosmic';
  const textPrimary = isDark ? '#F5F0E8' : '#181830';
  const textMuted = isDark ? 'rgba(216,201,255,0.75)' : '#525270';
  const gridColor = isDark ? 'rgba(216,201,255,0.12)' : 'rgba(16,16,36,0.08)';
  const bg = isDark ? '#181636' : '#FAF8F4';

  return renderChartToPng(
    {
      type: 'bar',
      data: {
        labels: departmentMetrics.map((d) => `${d.department} (${d.exits}/${d.headcount})`),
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
            borderRadius: 6,
            barThickness: 24,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        layout: { padding: { top: 14, right: 24, bottom: 10, left: 12 } },
        plugins: { legend: { display: false } },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: 45,
            grid: { color: gridColor },
            ticks: {
              color: textMuted,
              font: { size: 14 },
              callback: (v) => `${v}%`,
            },
          },
          y: {
            grid: { display: false },
            ticks: {
              color: textPrimary,
              font: { size: 15, weight: 600 },
            },
          },
        },
      },
    },
    bg,
    920,
    430
  );
}

function buildOvertimeChartImage(
  overtimeMetrics: OvertimeMetric[],
  theme: ReportTheme
): string | null {
  if (overtimeMetrics.length === 0) return null;
  const isDark = theme === 'cosmic';
  const textPrimary = isDark ? '#F5F0E8' : '#181830';
  const textMuted = isDark ? 'rgba(216,201,255,0.75)' : '#525270';
  const gridColor = isDark ? 'rgba(216,201,255,0.12)' : 'rgba(16,16,36,0.08)';
  const bg = isDark ? '#181636' : '#FAF8F4';

  return renderChartToPng(
    {
      type: 'bar',
      data: {
        labels: overtimeMetrics.map(
          (m) => `${m.label} (${m.attritionRate.toFixed(1)}%)`
        ),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: overtimeMetrics.map((m) => Number(m.attritionRate.toFixed(2))),
            backgroundColor: ['#E05A47', '#249E8E'],
            borderRadius: 10,
            barThickness: 84,
          },
        ],
      },
      options: {
        layout: { padding: { top: 18, right: 20, bottom: 12, left: 12 } },
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            suggestedMax: 50,
            grid: { color: gridColor },
            ticks: {
              color: textMuted,
              font: { size: 14 },
              callback: (v) => `${v}%`,
            },
          },
          x: {
            grid: { display: false },
            ticks: {
              color: textPrimary,
              font: { size: 15, weight: 600 },
            },
          },
        },
      },
    },
    bg,
    620,
    380
  );
}

function buildExitReasonsChartImage(
  reasons: ExitReasonMetric[],
  theme: ReportTheme
): string | null {
  if (reasons.length === 0) return null;
  const isDark = theme === 'cosmic';
  const textPrimary = isDark ? '#F5F0E8' : '#181830';
  const textMuted = isDark ? 'rgba(216,201,255,0.75)' : '#525270';
  const gridColor = isDark ? 'rgba(216,201,255,0.12)' : 'rgba(16,16,36,0.08)';
  const bg = isDark ? '#181636' : '#FAF8F4';
  const palette = ['#E05A47', '#E59238', '#7C4DFF', '#249E8E', '#8F7BE8', '#4F6FE8'];

  return renderChartToPng(
    {
      type: 'bar',
      data: {
        labels: reasons.map((r) => `${r.reason} (${r.pctOfDocumentedExits.toFixed(1)}%)`),
        datasets: [
          {
            label: 'Documented Exits',
            data: reasons.map((r) => r.count),
            backgroundColor: reasons.map((_, i) => palette[i % palette.length]),
            borderRadius: 6,
            barThickness: 22,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        layout: { padding: { top: 14, right: 20, bottom: 10, left: 12 } },
        plugins: { legend: { display: false } },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: { color: textMuted, font: { size: 13 } },
          },
          y: {
            grid: { display: false },
            ticks: { color: textPrimary, font: { size: 14, weight: 500 } },
          },
        },
      },
    },
    bg,
    720,
    380
  );
}

export function exportExecutiveReportPdf(
  config: ExecutiveReportConfig,
  data: ExecutiveReportData
): void {
  const {
    datasetName,
    filters,
    kpis,
    departmentMetrics,
    overtimeMetrics,
    exitReasonsData,
    matrix,
    highPerformer,
    story,
  } = data;

  const isDark = config.theme === 'cosmic';
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const maxWidth = pageWidth - margin * 2;

  const colors = isDark
    ? {
        pageBg: [16, 16, 36] as [number, number, number],
        cardBg: [25, 22, 54] as [number, number, number],
        cardBorder: [74, 62, 128] as [number, number, number],
        heading: [245, 240, 232] as [number, number, number],
        body: [216, 201, 255] as [number, number, number],
        muted: [168, 155, 210] as [number, number, number],
        accent: [155, 112, 255] as [number, number, number],
        teal: [83, 220, 203] as [number, number, number],
        coral: [255, 128, 110] as [number, number, number],
        amber: [255, 177, 94] as [number, number, number],
      }
    : {
        pageBg: [255, 254, 251] as [number, number, number],
        cardBg: [248, 245, 239] as [number, number, number],
        cardBorder: [222, 215, 202] as [number, number, number],
        heading: [20, 19, 45] as [number, number, number],
        body: [46, 45, 68] as [number, number, number],
        muted: [104, 102, 126] as [number, number, number],
        accent: [72, 48, 138] as [number, number, number],
        teal: [20, 122, 109] as [number, number, number],
        coral: [192, 62, 46] as [number, number, number],
        amber: [176, 100, 18] as [number, number, number],
      };

  const paintPageBackground = () => {
    doc.setFillColor(...colors.pageBg);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  };

  paintPageBackground();

  let y = 0;

  const startNewPage = () => {
    doc.addPage();
    paintPageBackground();
    y = 46;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      startNewPage();
    }
  };

  const addSectionHeading = (kicker: string, title: string) => {
    ensureSpace(44);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...colors.accent);
    doc.text(kicker.toUpperCase(), margin, y);
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...colors.heading);
    doc.text(title, margin, y);
    y += 8;
    doc.setDrawColor(...colors.cardBorder);
    doc.setLineWidth(0.75);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addWrapped = (
    text: string,
    fontSize: number,
    color: [number, number, number],
    fontStyle: 'normal' | 'bold' | 'italic' = 'normal',
    x = margin,
    width = maxWidth,
    lineGap = 1.38
  ) => {
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, width) as string[];
    const step = fontSize * lineGap;
    lines.forEach((line) => {
      ensureSpace(step + 2);
      doc.text(line, x, y);
      y += step;
    });
  };

  // Masthead Header
  doc.setFillColor(16, 16, 36);
  doc.rect(0, 0, pageWidth, 122, 'F');
  doc.setFillColor(155, 112, 255);
  doc.rect(0, 120, pageWidth, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(83, 220, 203);
  doc.text('ATTRITIONLENS  ·  THE HUMAN CONSTELLATION  ·  EXECUTIVE BRIEF', margin, 30);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18.5);
  doc.setTextColor(245, 240, 232);
  const titleLines = doc.splitTextToSize(
    config.title.trim() || 'Workforce Attrition Executive Brief',
    maxWidth
  ) as string[];
  doc.text(titleLines[0] ?? 'Workforce Attrition Executive Brief', margin, 54);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(216, 201, 255);
  doc.text(
    `Prepared For: ${config.preparedFor || 'Executive Leadership'}   |   Prepared By: ${config.preparedBy || 'HR Head'}`,
    margin,
    76
  );
  doc.text(
    `Reporting Period: ${REPORTING_PERIOD}   |   Generated: ${new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`,
    margin,
    92
  );
  doc.setTextColor(168, 155, 210);
  doc.text(`Dataset: ${datasetName}`, margin, 108);

  y = 144;

  // Current Filters Scope Box
  if (config.includeFilters) {
    const filterText = `Active Scope: ${formatFilterSummary(filters)}   (${kpis.headcount.toLocaleString()} active slice records)`;
    const filterLines = doc.splitTextToSize(filterText, maxWidth - 24) as string[];
    const boxH = Math.max(36, filterLines.length * 13 + 18);
    ensureSpace(boxH + 10);
    doc.setFillColor(...colors.cardBg);
    doc.setDrawColor(...colors.cardBorder);
    doc.roundedRect(margin, y, maxWidth, boxH, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...colors.heading);
    doc.text(filterLines, margin + 12, y + 20);
    y += boxH + 14;
  }

  // Optional Executive Cover Note
  if (config.executiveNote.trim()) {
    const noteLines = doc.splitTextToSize(config.executiveNote.trim(), maxWidth - 24) as string[];
    const noteH = noteLines.length * 13 + 30;
    ensureSpace(noteH + 12);
    doc.setFillColor(...colors.cardBg);
    doc.setDrawColor(...colors.accent);
    doc.roundedRect(margin, y, maxWidth, noteH, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...colors.accent);
    doc.text('HR HEAD COVER NOTE', margin + 12, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...colors.body);
    doc.text(noteLines, margin + 12, y + 32);
    y += noteH + 16;
  }

  // KPI Scorecard
  if (config.includeKpis) {
    addSectionHeading('Section 01 · Scorecard', 'Executive Workforce KPIs');
    const cardGap = 10;
    const cardW = (maxWidth - cardGap * 3) / 4;
    const cardH = 68;
    ensureSpace(cardH + 16);

    const kpiCards = [
      {
        label: 'HEADCOUNT',
        value: kpis.headcount.toLocaleString(),
        sub: `${kpis.retained.toLocaleString()} retained`,
        color: colors.teal,
      },
      {
        label: 'TOTAL EXITS',
        value: `${kpis.attritionRate.toFixed(1)}%`,
        sub: `${kpis.exits.toLocaleString()} departures`,
        color: colors.coral,
      },
      {
        label: 'VOLUNTARY MIX',
        value: `${kpis.voluntaryPctOfExits.toFixed(1)}%`,
        sub: `${kpis.voluntaryExits} vol / ${kpis.involuntaryExits} invol`,
        color: colors.amber,
      },
      {
        label: 'TOP TALENT EXITS',
        value: `${highPerformer.highPerformerAttritionRate.toFixed(1)}%`,
        sub: `${highPerformer.highPerformerExits}/${highPerformer.totalHighPerformers} · ${kpis.avgTenureLeavers.toFixed(1)}y avg`,
        color: colors.accent,
      },
    ];

    kpiCards.forEach((card, i) => {
      const x = margin + i * (cardW + cardGap);
      doc.setFillColor(...colors.cardBg);
      doc.setDrawColor(...colors.cardBorder);
      doc.roundedRect(x, y, cardW, cardH, 6, 6, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...colors.muted);
      doc.text(card.label, x + 10, y + 16);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.setTextColor(...card.color);
      doc.text(card.value, x + 10, y + 38);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...colors.body);
      const subLines = doc.splitTextToSize(card.sub, cardW - 18) as string[];
      doc.text(subLines[0] ?? '', x + 10, y + 54);
    });

    y += cardH + 20;
  }

  // Embedded Visual Charts
  if (config.includeCharts) {
    addSectionHeading('Section 02 · Visual Evidence', 'Workforce & Departure Patterns');

    const deptPng = buildDeptChartImage(departmentMetrics, config.theme);
    if (deptPng) {
      ensureSpace(205);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(...colors.heading);
      doc.text('Departmental Attrition Rates (Sorted Descending)', margin, y);
      y += 8;
      doc.setDrawColor(...colors.cardBorder);
      doc.roundedRect(margin, y, maxWidth, 178, 6, 6, 'S');
      doc.addImage(deptPng, 'PNG', margin + 4, y + 4, maxWidth - 8, 170);
      y += 192;
    }

    const otPng = buildOvertimeChartImage(overtimeMetrics, config.theme);
    const reasonPng = buildExitReasonsChartImage(exitReasonsData.reasons, config.theme);
    if (otPng || reasonPng) {
      ensureSpace(190);
      const halfW = (maxWidth - 12) / 2;

      if (otPng) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...colors.heading);
        doc.text('Overtime Exposure Comparison', margin, y);
        doc.setDrawColor(...colors.cardBorder);
        doc.roundedRect(margin, y + 8, halfW, 152, 6, 6, 'S');
        doc.addImage(otPng, 'PNG', margin + 3, y + 11, halfW - 6, 146);
      }

      if (reasonPng) {
        const rightX = margin + halfW + 12;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...colors.heading);
        doc.text(
          `Documented Exit Reasons (n=${exitReasonsData.documentedExits})`,
          rightX,
          y
        );
        doc.setDrawColor(...colors.cardBorder);
        doc.roundedRect(rightX, y + 8, halfW, 152, 6, 6, 'S');
        doc.addImage(reasonPng, 'PNG', rightX + 3, y + 11, halfW - 6, 146);
      }

      y += 174;
    }
  }

  // Job Level x Location Matrix Table
  if (config.includeMatrix && matrix.jobLevels.length > 0 && matrix.locations.length > 0) {
    const rowH = 22;
    const totalTableH = 24 + (matrix.jobLevels.length + 1) * rowH + 14;
    ensureSpace(totalTableH);
    addSectionHeading('Matrix Breakdown', 'Attrition Rate by Job Level & Location');

    const levelColW = 104;
    const locColW = (maxWidth - levelColW) / matrix.locations.length;
    const lookup = new Map<string, MatrixCell>();
    matrix.cells.forEach((c) => lookup.set(`${c.jobLevel}|||${c.location}`, c));

    // Header row
    doc.setFillColor(...colors.cardBg);
    doc.rect(margin, y, maxWidth, rowH, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...colors.muted);
    doc.text('JOB LEVEL', margin + 8, y + 14);
    matrix.locations.forEach((loc, idx) => {
      doc.text(
        loc.toUpperCase(),
        margin + levelColW + idx * locColW + locColW / 2,
        y + 14,
        { align: 'center' }
      );
    });
    y += rowH;

    matrix.jobLevels.forEach((lvl) => {
      ensureSpace(rowH + 4);
      doc.setDrawColor(...colors.cardBorder);
      doc.line(margin, y, pageWidth - margin, y);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...colors.heading);
      doc.text(lvl, margin + 8, y + 14);

      matrix.locations.forEach((loc, idx) => {
        const cell = lookup.get(`${lvl}|||${loc}`);
        const cellX = margin + levelColW + idx * locColW;
        const rate = cell?.attritionRate ?? 0;
        const hc = cell?.headcount ?? 0;
        const color =
          hc === 0
            ? colors.muted
            : rate >= 35
            ? colors.coral
            : rate >= 26
            ? colors.amber
            : rate >= 18
            ? colors.accent
            : colors.teal;

        doc.setFont('helvetica', hc > 0 && rate >= 26 ? 'bold' : 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...color);
        doc.text(
          hc > 0 ? `${rate.toFixed(1)}% (${cell?.exits ?? 0}/${hc})` : '—',
          cellX + locColW / 2,
          y + 14,
          { align: 'center' }
        );
      });
      y += rowH;
    });
    y += 16;
  }

  // Key Analytical Findings & High Performers
  if (config.includeFindings) {
    addSectionHeading('Section 03 · Findings', 'Context & Key Analytical Insights');

    if (story.isSmallSample) {
      addWrapped(`Sample Size Note: ${story.sampleCautionMessage}`, 8.8, colors.amber, 'italic');
      y += 6;
    }

    addWrapped(story.contextHeadline, 11, colors.heading, 'bold');
    y += 2;
    addWrapped(story.contextSummary, 9.5, colors.body);
    y += 10;

    story.insights.forEach((ins, idx) => {
      ensureSpace(48);
      addWrapped(
        `${idx + 1}. ${ins.title}  —  ${ins.metricCallout}`,
        9.8,
        colors.heading,
        'bold'
      );
      addWrapped(ins.detail, 9.2, colors.body);
      y += 6;
    });

    if (config.includeHighPerformers) {
      ensureSpace(64);
      const hpBoxH = 54;
      doc.setFillColor(...colors.cardBg);
      doc.setDrawColor(...colors.cardBorder);
      doc.roundedRect(margin, y, maxWidth, hpBoxH, 6, 6, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...colors.amber);
      doc.text('HIGH-PERFORMER RETENTION SPOTLIGHT (RATINGS 4–5)', margin + 12, y + 17);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...colors.body);
      const hpLine = `${highPerformer.highPerformerExits} of ${highPerformer.totalHighPerformers} high performers exited (${highPerformer.highPerformerAttritionRate.toFixed(
        2
      )}% attrition) vs ${highPerformer.nonHighPerformerAttritionRate.toFixed(
        2
      )}% among other employees. Top cited reason: ${highPerformer.exitReasons[0]?.reason || 'N/A'}.`;
      const hpWrapped = doc.splitTextToSize(hpLine, maxWidth - 24) as string[];
      doc.text(hpWrapped, margin + 12, y + 32);
      y += hpBoxH + 16;
    }
  }

  // Prioritized Recommendations
  if (config.includeRecommendations) {
    addSectionHeading('Section 04 · Action Plan', 'Prioritized HR Recommendations');

    story.recommendations.forEach((rec, idx) => {
      ensureSpace(125);
      doc.setFillColor(...colors.cardBg);
      doc.setDrawColor(...colors.cardBorder);

      const evidenceLines = doc.splitTextToSize(`Evidence: ${rec.evidence}`, maxWidth - 24) as string[];
      const whyLines = doc.splitTextToSize(`Why It Matters: ${rec.whyItMatters}`, maxWidth - 24) as string[];
      const implLines = doc.splitTextToSize(`Implementation: ${rec.implementation}`, maxWidth - 24) as string[];
      const targetLines = doc.splitTextToSize(`KPI: ${rec.kpi}  |  ${rec.proposedTarget}`, maxWidth - 24) as string[];

      const boxHeight =
        34 +
        (evidenceLines.length + whyLines.length + implLines.length + targetLines.length) * 12.2 +
        24;

      if (y + boxHeight > pageHeight - 54) {
        startNewPage();
      }

      doc.roundedRect(margin, y, maxWidth, boxHeight, 6, 6, 'FD');
      let innerY = y + 18;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...colors.accent);
      doc.text(`PRIORITY 0${idx + 1}  ·  ${rec.area.toUpperCase()}`, margin + 12, innerY);
      innerY += 14;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(...colors.heading);
      doc.text(rec.title, margin + 12, innerY);
      innerY += 15;

      const drawBlock = (lines: string[], color: [number, number, number], style: 'normal' | 'italic' = 'normal') => {
        doc.setFont('helvetica', style);
        doc.setFontSize(8.8);
        doc.setTextColor(...color);
        doc.text(lines, margin + 12, innerY);
        innerY += lines.length * 12.2 + 3;
      };

      drawBlock(evidenceLines, colors.body);
      drawBlock(whyLines, colors.body);
      drawBlock(implLines, colors.body);
      drawBlock(targetLines, colors.teal, 'italic');

      y += boxHeight + 12;
    });
  }

  // Page Numbers & Responsible Analysis Footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...colors.cardBorder);
    doc.setLineWidth(0.5);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.5);
    doc.setTextColor(...colors.muted);
    doc.text(
      'Descriptive analysis of synthetic dataset (MBBA 3070L, Bennett University). Associations do not prove causation.',
      margin,
      pageHeight - 22
    );
    doc.setFont('helvetica', 'normal');
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 22, {
      align: 'right',
    });
  }

  const safeTitle = (config.title || 'AttritionLens_Executive_Report')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 48);
  doc.save(`${safeTitle}_${kpis.headcount}_records.pdf`);
}
