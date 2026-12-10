import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import embeddedCsvRaw from '../data/HR_Attrition_Employee_Data.csv?raw';
import {
  DatasetValidationResult,
  EmployeeRecord,
  FilterState,
  HighPerformerStats,
  HrStoryData,
  KpiMetrics,
} from '../types/hr';
import { formatFilterSummary } from './hrAnalytics';

export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export const REPORTING_PERIOD = '1 April 2025 – 31 March 2026';

function toFiniteNumber(value: unknown, fallback = NaN): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  const str = String(value ?? '').trim();
  if (!str) return fallback;
  const parsed = Number(str);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeYesNo(value: unknown): 'Yes' | 'No' | null {
  const s = String(value ?? '').trim().toLowerCase();
  if (s === 'yes' || s === 'y' || s === '1' || s === 'true') return 'Yes';
  if (s === 'no' || s === 'n' || s === '0' || s === 'false') return 'No';
  return null;
}

export function validateAndTransformRows(
  rawRows: Record<string, unknown>[],
  detectedHeaders: string[]
): DatasetValidationResult {
  const trimmedHeaders = detectedHeaders.map((h) => String(h).trim());
  const missingColumns = REQUIRED_COLUMNS.filter(
    (col) => !trimmedHeaders.includes(col)
  );

  if (missingColumns.length > 0) {
    return {
      success: false,
      records: [],
      errors: [
        `Missing ${missingColumns.length} required column(s): ${missingColumns.join(', ')}.`,
      ],
      warnings: [],
      rowCount: rawRows.length,
      missingColumns: [...missingColumns],
    };
  }

  if (rawRows.length === 0) {
    return {
      success: false,
      records: [],
      errors: ['The uploaded file contains headers but zero employee data rows.'],
      warnings: [],
      rowCount: 0,
      missingColumns: [],
    };
  }

  const records: EmployeeRecord[] = [];
  const errors: string[] = [];
  const warnings: string[] = [];
  let skippedInvalidRows = 0;
  let blankExitReasonLeavers = 0;

  rawRows.forEach((raw, idx) => {
    const rowNum = idx + 2;
    const empId = String(raw.Employee_ID ?? '').trim();
    const dept = String(raw.Department ?? '').trim();
    const level = String(raw.Job_Level ?? '').trim();
    const loc = String(raw.Location ?? '').trim();

    if (!empId || !dept || !level || !loc) {
      skippedInvalidRows += 1;
      if (errors.length < 5) {
        errors.push(`Row ${rowNum}: missing Employee_ID, Department, Job_Level, or Location.`);
      }
      return;
    }

    const attrition = normalizeYesNo(raw.Attrition);
    const overtime = normalizeYesNo(raw.Overtime);
    if (!attrition || !overtime) {
      skippedInvalidRows += 1;
      if (errors.length < 5) {
        errors.push(`Row ${rowNum} (${empId}): Attrition and Overtime must be Yes/No.`);
      }
      return;
    }

    const age = toFiniteNumber(raw.Age);
    const tenure = toFiniteNumber(raw.Tenure_Years);
    const ctc = toFiniteNumber(raw.Annual_CTC_Lakh);
    const commute = toFiniteNumber(raw.Commute_Minutes, 0);
    const jobSat = toFiniteNumber(raw.Job_Satisfaction);
    const wlb = toFiniteNumber(raw.Work_Life_Balance);
    const mgr = toFiniteNumber(raw.Manager_Rating);
    const perf = toFiniteNumber(raw.Performance_Rating);
    const promoGap = toFiniteNumber(raw.Years_Since_Promotion, 0);
    const training = toFiniteNumber(raw.Training_Hours, 0);

    if (
      !Number.isFinite(age) ||
      !Number.isFinite(tenure) ||
      !Number.isFinite(ctc) ||
      !Number.isFinite(jobSat) ||
      !Number.isFinite(wlb) ||
      !Number.isFinite(mgr) ||
      !Number.isFinite(perf)
    ) {
      skippedInvalidRows += 1;
      if (errors.length < 5) {
        errors.push(`Row ${rowNum} (${empId}): invalid numeric values in core metrics.`);
      }
      return;
    }

    const exitDate = String(raw.Exit_Date ?? '').trim();
    const exitType = String(raw.Exit_Type ?? '').trim();
    const exitReason = String(raw.Exit_Reason ?? '').trim();

    if (attrition === 'Yes' && !exitReason) {
      blankExitReasonLeavers += 1;
    }

    records.push({
      Employee_ID: empId,
      Department: dept,
      Job_Level: level,
      Location: loc,
      Gender: String(raw.Gender ?? '').trim() || 'Unspecified',
      Age: age,
      Tenure_Years: Math.max(0, tenure),
      Annual_CTC_Lakh: Math.max(0, ctc),
      Work_Mode: String(raw.Work_Mode ?? '').trim() || 'Office',
      Commute_Minutes: Math.max(0, commute),
      Overtime: overtime,
      Job_Satisfaction: jobSat,
      Work_Life_Balance: wlb,
      Manager_Rating: mgr,
      Performance_Rating: perf,
      Years_Since_Promotion: Math.max(0, promoGap),
      Training_Hours: Math.max(0, training),
      Attrition: attrition,
      Exit_Date: attrition === 'Yes' ? exitDate : '',
      Exit_Type: attrition === 'Yes' ? exitType : '',
      Exit_Reason: attrition === 'Yes' ? exitReason : '',
    });
  });

  if (records.length === 0) {
    return {
      success: false,
      records: [],
      errors: errors.length > 0 ? errors : ['No valid employee records found after validation.'],
      warnings: [],
      rowCount: rawRows.length,
      missingColumns: [],
    };
  }

  if (skippedInvalidRows > 0) {
    warnings.push(
      `Skipped ${skippedInvalidRows} row(s) with invalid or missing core values; loaded ${records.length} valid records.`
    );
  }
  if (blankExitReasonLeavers > 0) {
    warnings.push(
      `${blankExitReasonLeavers} exited employee record(s) have a blank Exit_Reason; excluded from Exit Reason distributions.`
    );
  }

  return {
    success: true,
    records,
    errors: [],
    warnings,
    rowCount: records.length,
    missingColumns: [],
  };
}

export function loadEmbeddedDataset(): EmployeeRecord[] {
  const parsed = Papa.parse<Record<string, unknown>>(embeddedCsvRaw, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });
  const result = validateAndTransformRows(
    parsed.data,
    parsed.meta.fields ?? []
  );
  if (!result.success) {
    throw new Error(result.errors.join(' '));
  }
  return result.records;
}

export async function parseUploadedFile(file: File): Promise<DatasetValidationResult> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
    });
    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      return {
        success: false,
        records: [],
        errors: [`CSV parsing failed: ${parsed.errors[0].message}`],
        warnings: [],
        rowCount: 0,
        missingColumns: [],
      };
    }
    return validateAndTransformRows(parsed.data, parsed.meta.fields ?? []);
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return {
        success: false,
        records: [],
        errors: ['The Excel workbook contains no sheets.'],
        warnings: [],
        rowCount: 0,
        missingColumns: [],
      };
    }
    const sheet = workbook.Sheets[firstSheetName];
    const headerMatrix = XLSX.utils.sheet_to_json<string[]>(sheet, {
      header: 1,
      defval: '',
    });
    const headers = (headerMatrix[0] ?? []).map((h) => String(h).trim()).filter(Boolean);
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });
    return validateAndTransformRows(jsonRows, headers);
  }

  return {
    success: false,
    records: [],
    errors: ['Unsupported file format. Please upload a .csv or .xlsx file.'],
    warnings: [],
    rowCount: 0,
    missingColumns: [],
  };
}

export function exportFilteredCsv(records: EmployeeRecord[], filenamePrefix = 'AttritionLens_Filtered'): void {
  const csv = Papa.unparse(records, {
    columns: [...REQUIRED_COLUMNS],
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenamePrefix}_${records.length}_records.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportStoryPdf(params: {
  datasetName: string;
  filters: FilterState;
  kpis: KpiMetrics;
  highPerformer: HighPerformerStats;
  story: HrStoryData;
}): void {
  const { datasetName, filters, kpis, highPerformer, story } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 50;
    }
  };

  const addWrapped = (
    text: string,
    fontSize: number,
    color: [number, number, number] = [30, 30, 50],
    fontStyle: 'normal' | 'bold' | 'italic' = 'normal',
    lineGap = 1.38
  ) => {
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    const step = fontSize * lineGap;
    lines.forEach((line) => {
      ensureSpace(step);
      doc.text(line, margin, y);
      y += step;
    });
  };

  // Header Banner
  doc.setFillColor(16, 16, 36);
  doc.rect(0, 0, pageWidth, 118, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(245, 240, 232);
  doc.text('ATTRITIONLENS — THE HUMAN CONSTELLATION', margin, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(216, 201, 255);
  doc.text('Executive HR Intelligence Brief · Context -> Insight -> Action', margin, 64);
  doc.text(`Reporting Period: ${REPORTING_PERIOD}  |  Dataset: ${datasetName}`, margin, 82);
  doc.text(`Active Filters: ${formatFilterSummary(filters)}`, margin, 99);

  y = 144;

  // KPI Summary Grid
  addWrapped('WORKFORCE OVERVIEW (ACTIVE POPULATION)', 11, [48, 32, 92], 'bold');
  y += 4;
  const kpiLines = [
    `Total Headcount: ${kpis.headcount.toLocaleString()} employees   |   Employee Exits: ${kpis.exits.toLocaleString()} (${kpis.attritionRate.toFixed(2)}% overall attrition rate)`,
    `Exit Mix: ${kpis.voluntaryExits} Voluntary (${kpis.voluntaryPctOfExits.toFixed(1)}% of exits) · ${kpis.involuntaryExits} Involuntary (${kpis.involuntaryPctOfExits.toFixed(1)}% of exits)`,
    `Average Tenure of Leavers: ${kpis.avgTenureLeavers.toFixed(2)} years (Median: ${kpis.medianTenureLeavers.toFixed(2)} years)`,
    `High Performers (Rating 4–5): ${highPerformer.highPerformerExits} exits out of ${highPerformer.totalHighPerformers} (${highPerformer.highPerformerAttritionRate.toFixed(2)}% attrition rate)`,
  ];
  kpiLines.forEach((line) => addWrapped(line, 9.5, [40, 40, 60]));
  y += 10;

  if (story.isSmallSample) {
    addWrapped(`Sample Size Note: ${story.sampleCautionMessage}`, 9, [160, 60, 40], 'italic');
    y += 8;
  }

  // Context
  addWrapped('01. CONTEXT — WHAT HAPPENED', 11, [48, 32, 92], 'bold');
  y += 3;
  addWrapped(story.contextHeadline, 10.5, [16, 16, 36], 'bold');
  y += 2;
  addWrapped(story.contextSummary, 9.5, [45, 45, 65]);
  y += 10;

  // Insights
  addWrapped('02. INSIGHT — PATTERNS DESERVING ATTENTION (DESCRIPTIVE ASSOCIATIONS)', 11, [48, 32, 92], 'bold');
  y += 4;
  story.insights.forEach((ins, idx) => {
    ensureSpace(44);
    addWrapped(`${idx + 1}. ${ins.title} — ${ins.metricCallout}`, 9.8, [16, 16, 36], 'bold');
    addWrapped(ins.detail, 9.2, [55, 55, 75]);
    y += 4;
  });
  y += 6;

  // Recommendations
  addWrapped('03. RECOMMENDED ACTION — PRIORITIZED HR INTERVENTIONS', 11, [48, 32, 92], 'bold');
  y += 4;
  story.recommendations.forEach((rec, idx) => {
    ensureSpace(88);
    addWrapped(`Recommendation ${idx + 1}: ${rec.title} (${rec.area})`, 10, [16, 16, 36], 'bold');
    addWrapped(`Observed Evidence: ${rec.evidence}`, 9, [45, 45, 65]);
    addWrapped(`Why HR Should Pay Attention: ${rec.whyItMatters}`, 9, [45, 45, 65]);
    addWrapped(`Implementation Suggestion: ${rec.implementation}`, 9, [45, 45, 65]);
    addWrapped(`KPI to Monitor: ${rec.kpi}`, 9, [45, 45, 65]);
    addWrapped(`Proposed Management Target (not a historical finding): ${rec.proposedTarget}`, 9, [48, 32, 92], 'italic');
    y += 8;
  });

  // Methodological note footer
  ensureSpace(36);
  doc.setDrawColor(210, 205, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 14;
  addWrapped(
    'Responsible Analysis Note: All metrics reflect descriptive associations in synthetic classroom data (MBBA 3070L, Bennett University). Associations do not establish causal proof; never evaluate individuals solely by aggregate scores.',
    8,
    [100, 100, 120],
    'italic'
  );

  doc.save(`AttritionLens_HR_Story_${kpis.headcount}_records.pdf`);
}
