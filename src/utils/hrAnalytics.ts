import {
  ActionRecommendation,
  BinMetric,
  DepartmentMetric,
  EmployeeRecord,
  ExitReasonMetric,
  FactorSummaryRow,
  FilterState,
  HighPerformerDeptMetric,
  HighPerformerStats,
  HrStoryData,
  KpiMetrics,
  MatrixCell,
  OvertimeMetric,
} from '../types/hr';

const JOB_LEVEL_ORDER = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'];

export function getFilterOptions(records: EmployeeRecord[]) {
  const departments = Array.from(new Set(records.map((r) => r.Department))).sort();
  const jobLevels = Array.from(new Set(records.map((r) => r.Job_Level))).sort((a, b) => {
    const ia = JOB_LEVEL_ORDER.indexOf(a);
    const ib = JOB_LEVEL_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });
  const locations = Array.from(new Set(records.map((r) => r.Location))).sort();
  return { departments, jobLevels, locations };
}

export function applyFilters(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.departments.length > 0 && !filters.departments.includes(r.Department)) {
      return false;
    }
    if (filters.jobLevels.length > 0 && !filters.jobLevels.includes(r.Job_Level)) {
      return false;
    }
    if (filters.locations.length > 0 && !filters.locations.includes(r.Location)) {
      return false;
    }
    return true;
  });
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.departments.length > 0 ||
    filters.jobLevels.length > 0 ||
    filters.locations.length > 0
  );
}

export function formatFilterSummary(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.departments.length > 0) parts.push(`Dept: ${filters.departments.join(', ')}`);
  if (filters.jobLevels.length > 0) parts.push(`Level: ${filters.jobLevels.join(', ')}`);
  if (filters.locations.length > 0) parts.push(`Location: ${filters.locations.join(', ')}`);
  return parts.length > 0 ? parts.join(' · ') : 'All Departments · All Job Levels · All Locations';
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function computeKpis(records: EmployeeRecord[]): KpiMetrics {
  const headcount = records.length;
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const exits = leavers.length;
  const retained = headcount - exits;
  const attritionRate = headcount > 0 ? (exits / headcount) * 100 : 0;

  const tenures = leavers.map((r) => r.Tenure_Years);
  const avgTenureLeavers = mean(tenures);
  const medianTenureLeavers = median(tenures);

  const voluntaryExits = leavers.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'voluntary'
  ).length;
  const involuntaryExits = leavers.filter(
    (r) => r.Exit_Type.trim().toLowerCase() === 'involuntary'
  ).length;
  const unspecifiedExitType = Math.max(0, exits - voluntaryExits - involuntaryExits);

  const voluntaryPctOfExits = exits > 0 ? (voluntaryExits / exits) * 100 : 0;
  const involuntaryPctOfExits = exits > 0 ? (involuntaryExits / exits) * 100 : 0;

  return {
    headcount,
    retained,
    exits,
    attritionRate,
    avgTenureLeavers,
    medianTenureLeavers,
    voluntaryExits,
    involuntaryExits,
    unspecifiedExitType,
    voluntaryPctOfExits,
    involuntaryPctOfExits,
  };
}

export function computeDepartmentMetrics(records: EmployeeRecord[]): DepartmentMetric[] {
  const map = new Map<string, { headcount: number; exits: number }>();
  for (const r of records) {
    const entry = map.get(r.Department) ?? { headcount: 0, exits: 0 };
    entry.headcount += 1;
    if (r.Attrition === 'Yes') entry.exits += 1;
    map.set(r.Department, entry);
  }

  return Array.from(map.entries())
    .map(([department, stats]) => ({
      department,
      headcount: stats.headcount,
      exits: stats.exits,
      retained: stats.headcount - stats.exits,
      attritionRate: stats.headcount > 0 ? (stats.exits / stats.headcount) * 100 : 0,
    }))
    .sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
}

export function computeLevelLocationMatrix(records: EmployeeRecord[]): {
  jobLevels: string[];
  locations: string[];
  cells: MatrixCell[];
} {
  const { jobLevels, locations } = getFilterOptions(records);
  const cellMap = new Map<string, { headcount: number; exits: number }>();

  for (const r of records) {
    const key = `${r.Job_Level}|||${r.Location}`;
    const current = cellMap.get(key) ?? { headcount: 0, exits: 0 };
    current.headcount += 1;
    if (r.Attrition === 'Yes') current.exits += 1;
    cellMap.set(key, current);
  }

  const cells: MatrixCell[] = [];
  for (const jobLevel of jobLevels) {
    for (const location of locations) {
      const stats = cellMap.get(`${jobLevel}|||${location}`) ?? { headcount: 0, exits: 0 };
      cells.push({
        jobLevel,
        location,
        headcount: stats.headcount,
        exits: stats.exits,
        attritionRate: stats.headcount > 0 ? (stats.exits / stats.headcount) * 100 : 0,
      });
    }
  }

  return { jobLevels, locations, cells };
}

export function computeExitReasons(records: EmployeeRecord[]): {
  reasons: ExitReasonMetric[];
  missingReasonCount: number;
  documentedExits: number;
  totalExits: number;
} {
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const totalExits = leavers.length;
  const counts = new Map<string, number>();
  let missingReasonCount = 0;

  for (const r of leavers) {
    const reason = r.Exit_Reason.trim();
    if (!reason) {
      missingReasonCount += 1;
      continue;
    }
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }

  const documentedExits = totalExits - missingReasonCount;
  const reasons: ExitReasonMetric[] = Array.from(counts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      pctOfDocumentedExits: documentedExits > 0 ? (count / documentedExits) * 100 : 0,
      pctOfAllExits: totalExits > 0 ? (count / totalExits) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  return { reasons, missingReasonCount, documentedExits, totalExits };
}

export function computeOvertimeComparison(records: EmployeeRecord[]): OvertimeMetric[] {
  const groups: ('Yes' | 'No')[] = ['Yes', 'No'];
  return groups.map((ot) => {
    const sub = records.filter((r) => r.Overtime === ot);
    const exits = sub.filter((r) => r.Attrition === 'Yes').length;
    const headcount = sub.length;
    return {
      label: ot === 'Yes' ? 'Works Overtime' : 'No Overtime',
      overtime: ot,
      headcount,
      exits,
      retained: headcount - exits,
      attritionRate: headcount > 0 ? (exits / headcount) * 100 : 0,
    };
  });
}

export function computeDeepDiveFactors(records: EmployeeRecord[]): {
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
} {
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const stayers = records.filter((r) => r.Attrition === 'No');

  const factorDefs: {
    key: keyof EmployeeRecord;
    label: string;
    unit: string;
    buildInterpretation: (lMean: number, sMean: number) => string;
  }[] = [
    {
      key: 'Job_Satisfaction',
      label: 'Job Satisfaction',
      unit: '1–5 scale',
      buildInterpretation: (l, s) =>
        l < s
          ? `Leavers report ${(s - l).toFixed(2)} pts lower average satisfaction than stayers.`
          : 'Average job satisfaction is comparable between leavers and stayers.',
    },
    {
      key: 'Work_Life_Balance',
      label: 'Work-Life Balance',
      unit: '1–5 scale',
      buildInterpretation: (l, s) =>
        l < s
          ? `Leavers report ${(s - l).toFixed(2)} pts lower work-life balance rating on average.`
          : 'Work-life balance averages show minimal difference across exit status.',
    },
    {
      key: 'Manager_Rating',
      label: 'Manager Rating',
      unit: '1–5 scale',
      buildInterpretation: (l, s) =>
        l < s
          ? `Leavers scored manager support ${(s - l).toFixed(2)} pts lower than retained staff.`
          : 'Manager ratings are broadly aligned between leavers and stayers.',
    },
    {
      key: 'Performance_Rating',
      label: 'Performance Rating',
      unit: '1–5 scale',
      buildInterpretation: (l, s) =>
        l >= s
          ? 'Leavers average equal or higher performance scores than retained staff, pointing to regrettable talent loss.'
          : 'Leavers average slightly lower performance ratings than retained staff.',
    },
    {
      key: 'Annual_CTC_Lakh',
      label: 'Annual Compensation',
      unit: '₹ Lakh',
      buildInterpretation: (l, s) =>
        l < s
          ? `Leaver pay averages ₹${(s - l).toFixed(2)}L lower; pay-band breakdown below clarifies level mix.`
          : 'Compensation averages are similar; pay competitiveness varies by job level.',
    },
    {
      key: 'Tenure_Years',
      label: 'Tenure',
      unit: 'years',
      buildInterpretation: (l, s) =>
        l < s
          ? `Departures skew earlier in tenure (avg ${l.toFixed(2)} yrs vs ${s.toFixed(2)} yrs for stayers).`
          : `Leavers average ${l.toFixed(2)} years tenure compared to ${s.toFixed(2)} years for stayers.`,
    },
    {
      key: 'Years_Since_Promotion',
      label: 'Years Since Promotion',
      unit: 'years',
      buildInterpretation: (l, s) =>
        l > s
          ? `Leavers experienced a ${(l - s).toFixed(2)} yr longer promotion gap on average.`
          : 'Promotion recency varies primarily across tenure cohorts (see binned view).',
    },
  ];

  const summaries: FactorSummaryRow[] = factorDefs.map((def) => {
    const lVals = leavers.map((r) => Number(r[def.key]));
    const sVals = stayers.map((r) => Number(r[def.key]));
    const lMean = mean(lVals);
    const sMean = mean(sVals);
    return {
      key: String(def.key),
      label: def.label,
      unit: def.unit,
      leaverMean: lMean,
      stayerMean: sMean,
      leaverMedian: median(lVals),
      stayerMedian: median(sVals),
      deltaMean: lMean - sMean,
      interpretation: def.buildInterpretation(lMean, sMean),
    };
  });

  const makeDiscreteBins = (
    field: 'Job_Satisfaction' | 'Work_Life_Balance' | 'Manager_Rating' | 'Performance_Rating'
  ): BinMetric[] => {
    return [1, 2, 3, 4, 5].map((rating) => {
      const sub = records.filter((r) => Math.round(r[field]) === rating);
      const exits = sub.filter((r) => r.Attrition === 'Yes').length;
      const headcount = sub.length;
      return {
        label: `Rating ${rating}`,
        headcount,
        exits,
        retained: headcount - exits,
        attritionRate: headcount > 0 ? (exits / headcount) * 100 : 0,
      };
    });
  };

  const makeRangeBins = (
    ranges: { label: string; test: (r: EmployeeRecord) => boolean }[]
  ): BinMetric[] =>
    ranges.map((rng) => {
      const sub = records.filter(rng.test);
      const exits = sub.filter((r) => r.Attrition === 'Yes').length;
      const headcount = sub.length;
      return {
        label: rng.label,
        headcount,
        exits,
        retained: headcount - exits,
        attritionRate: headcount > 0 ? (exits / headcount) * 100 : 0,
      };
    });

  return {
    summaries,
    discreteRates: {
      Job_Satisfaction: makeDiscreteBins('Job_Satisfaction'),
      Work_Life_Balance: makeDiscreteBins('Work_Life_Balance'),
      Manager_Rating: makeDiscreteBins('Manager_Rating'),
      Performance_Rating: makeDiscreteBins('Performance_Rating'),
    },
    continuousBins: {
      Annual_CTC_Lakh: makeRangeBins([
        { label: '< ₹5L', test: (r) => r.Annual_CTC_Lakh < 5 },
        { label: '₹5L – 10L', test: (r) => r.Annual_CTC_Lakh >= 5 && r.Annual_CTC_Lakh < 10 },
        { label: '₹10L – 18L', test: (r) => r.Annual_CTC_Lakh >= 10 && r.Annual_CTC_Lakh < 18 },
        { label: '₹18L+', test: (r) => r.Annual_CTC_Lakh >= 18 },
      ]),
      Tenure_Years: makeRangeBins([
        { label: '< 1 yr', test: (r) => r.Tenure_Years < 1 },
        { label: '1 – 2 yrs', test: (r) => r.Tenure_Years >= 1 && r.Tenure_Years < 2 },
        { label: '2 – 4 yrs', test: (r) => r.Tenure_Years >= 2 && r.Tenure_Years < 4 },
        { label: '4 – 6 yrs', test: (r) => r.Tenure_Years >= 4 && r.Tenure_Years < 6 },
        { label: '6+ yrs', test: (r) => r.Tenure_Years >= 6 },
      ]),
      Years_Since_Promotion: makeRangeBins([
        { label: '< 1 yr', test: (r) => r.Years_Since_Promotion < 1 },
        { label: '1 – 2 yrs', test: (r) => r.Years_Since_Promotion >= 1 && r.Years_Since_Promotion < 2 },
        { label: '2 – 4 yrs', test: (r) => r.Years_Since_Promotion >= 2 && r.Years_Since_Promotion < 4 },
        { label: '4+ yrs', test: (r) => r.Years_Since_Promotion >= 4 },
      ]),
    },
  };
}

export function computeHighPerformerStats(records: EmployeeRecord[]): HighPerformerStats {
  const highPerformers = records.filter((r) => r.Performance_Rating >= 4);
  const nonHighPerformers = records.filter((r) => r.Performance_Rating < 4);

  const hpLeavers = highPerformers.filter((r) => r.Attrition === 'Yes');
  const nonHpLeavers = nonHighPerformers.filter((r) => r.Attrition === 'Yes');

  const totalExits = records.filter((r) => r.Attrition === 'Yes').length;

  const { reasons: exitReasons, missingReasonCount } = computeExitReasons(highPerformers);

  const deptMap = new Map<string, { total: number; exits: number }>();
  for (const r of highPerformers) {
    const entry = deptMap.get(r.Department) ?? { total: 0, exits: 0 };
    entry.total += 1;
    if (r.Attrition === 'Yes') entry.exits += 1;
    deptMap.set(r.Department, entry);
  }

  const departmentBreakdown: HighPerformerDeptMetric[] = Array.from(deptMap.entries())
    .map(([department, s]) => ({
      department,
      highPerformers: s.total,
      exits: s.exits,
      attritionRate: s.total > 0 ? (s.exits / s.total) * 100 : 0,
      shareOfHpExits: hpLeavers.length > 0 ? (s.exits / hpLeavers.length) * 100 : 0,
    }))
    .sort((a, b) => b.exits - a.exits || b.attritionRate - a.attritionRate);

  return {
    totalHighPerformers: highPerformers.length,
    highPerformerExits: hpLeavers.length,
    highPerformerAttritionRate:
      highPerformers.length > 0 ? (hpLeavers.length / highPerformers.length) * 100 : 0,
    nonHighPerformerTotal: nonHighPerformers.length,
    nonHighPerformerExits: nonHpLeavers.length,
    nonHighPerformerAttritionRate:
      nonHighPerformers.length > 0 ? (nonHpLeavers.length / nonHighPerformers.length) * 100 : 0,
    shareOfAllExits: totalExits > 0 ? (hpLeavers.length / totalExits) * 100 : 0,
    exitReasons,
    missingReasonCount,
    departmentBreakdown,
  };
}

export function generateHrStory(
  records: EmployeeRecord[],
  filters: FilterState
): HrStoryData {
  const kpis = computeKpis(records);
  const depts = computeDepartmentMetrics(records);
  const ot = computeOvertimeComparison(records);
  const { reasons, documentedExits } = computeExitReasons(records);
  const deep = computeDeepDiveFactors(records);
  const hp = computeHighPerformerStats(records);

  const isSmallSample = kpis.headcount < 30 || kpis.exits < 5;
  const sampleCautionMessage =
    kpis.headcount === 0
      ? 'No employees match the current filter combination. Reset filters to restore analysis.'
      : isSmallSample
      ? `Small filtered sample (${kpis.headcount} employees, ${kpis.exits} exits). Percentages may fluctuate sharply; interpret subgroup comparisons with caution.`
      : '';

  const topDept = depts[0];
  const lowDept = depts[depts.length - 1];
  const otYes = ot.find((x) => x.overtime === 'Yes');
  const otNo = ot.find((x) => x.overtime === 'No');
  const otGap = (otYes?.attritionRate ?? 0) - (otNo?.attritionRate ?? 0);

  const contextHeadline =
    kpis.headcount === 0
      ? 'No records selected under current filters'
      : `${kpis.exits.toLocaleString()} departures across ${kpis.headcount.toLocaleString()} employees (${kpis.attritionRate.toFixed(1)}% attrition rate)`;

  const filterText = formatFilterSummary(filters);
  const deptSpreadText =
    depts.length >= 2
      ? `Attrition varies across units, led by ${topDept.department} at ${topDept.attritionRate.toFixed(1)}% (${topDept.exits}/${topDept.headcount}) compared with ${lowDept.department} at ${lowDept.attritionRate.toFixed(1)}% (${lowDept.exits}/${lowDept.headcount}).`
      : topDept
      ? `Within ${topDept.department}, ${topDept.exits} of ${topDept.headcount} employees exited (${topDept.attritionRate.toFixed(1)}%).`
      : '';

  const contextSummary =
    kpis.headcount === 0
      ? 'Adjust or reset the Department, Job Level, or Location filters to inspect workforce attrition.'
      : `Within the active slice (${filterText}) from 1 April 2025 to 31 March 2026, ${kpis.exits.toLocaleString()} employees left the organisation out of ${kpis.headcount.toLocaleString()}, representing a ${kpis.attritionRate.toFixed(2)}% attrition rate. ${kpis.voluntaryExits.toLocaleString()} departures (${kpis.voluntaryPctOfExits.toFixed(1)}% of all exits) were voluntary, while ${kpis.involuntaryExits.toLocaleString()} (${kpis.involuntaryPctOfExits.toFixed(1)}%) were involuntary. Leavers averaged ${kpis.avgTenureLeavers.toFixed(2)} years of tenure. ${deptSpreadText}`;

  const contextBullets: string[] =
    kpis.headcount === 0
      ? []
      : [
          `Voluntary departures account for ${kpis.voluntaryPctOfExits.toFixed(1)}% of all exits (${kpis.voluntaryExits} of ${kpis.exits}), indicating predominantly employee-initiated turnover.`,
          deptSpreadText,
          `Departing employees served an average of ${kpis.avgTenureLeavers.toFixed(2)} years (median ${kpis.medianTenureLeavers.toFixed(2)} years) prior to exit.`,
        ];

  const topReason = reasons[0];
  const secondReason = reasons[1];
  const mgrRow = deep.summaries.find((s) => s.key === 'Manager_Rating');
  const satRow = deep.summaries.find((s) => s.key === 'Job_Satisfaction');
  const ctcRow = deep.summaries.find((s) => s.key === 'Annual_CTC_Lakh');
  const promoRow = deep.summaries.find((s) => s.key === 'Years_Since_Promotion');
  const tenureRow = deep.summaries.find((s) => s.key === 'Tenure_Years');

  const earlyTenureBin = deep.continuousBins.Tenure_Years[0];
  const midEarlyTenureBin = deep.continuousBins.Tenure_Years[1];
  const lowCtcBin = deep.continuousBins.Annual_CTC_Lakh[0];
  const lowMgrBin = deep.discreteRates.Manager_Rating[0];
  const highMgrBin = deep.discreteRates.Manager_Rating[4];

  const insights =
    kpis.headcount === 0
      ? []
      : [
          {
            id: 'overtime',
            title: 'Overtime Workload Association',
            metricCallout:
              otYes && otNo && otYes.headcount > 0 && otNo.headcount > 0
                ? `${otYes.attritionRate.toFixed(1)}% vs ${otNo.attritionRate.toFixed(1)}%`
                : `${kpis.attritionRate.toFixed(1)}% overall`,
            detail:
              otYes && otNo && otYes.headcount > 0 && otNo.headcount > 0
                ? `Employees working overtime exited at ${otYes.attritionRate.toFixed(1)}% (${otYes.exits}/${otYes.headcount}), which is ${Math.abs(otGap).toFixed(1)} percentage points ${otGap >= 0 ? 'higher' : 'lower'} than non-overtime peers (${otNo.attritionRate.toFixed(1)}%, ${otNo.exits}/${otNo.headcount}).`
                : 'Overtime split is concentrated in a single category for this filtered selection.',
          },
          {
            id: 'reasons-and-leadership',
            title: 'Primary Documented Exit Drivers & Manager Ratings',
            metricCallout: topReason
              ? `${topReason.reason}: ${topReason.count} exits (${topReason.pctOfDocumentedExits.toFixed(1)}%)`
              : 'No documented reasons',
            detail: `${
              topReason && secondReason
                ? `Among ${documentedExits} exits with documented reasons, "${topReason.reason}" (${topReason.count}, ${topReason.pctOfDocumentedExits.toFixed(1)}%) and "${secondReason.reason}" (${secondReason.count}, ${secondReason.pctOfDocumentedExits.toFixed(1)}%) lead departures. `
                : ''
            }${
              mgrRow
                ? `Leavers rated managers ${mgrRow.leaverMean.toFixed(2)}/5 on average vs ${mgrRow.stayerMean.toFixed(2)}/5 among stayers${
                    lowMgrBin && highMgrBin && lowMgrBin.headcount > 0 && highMgrBin.headcount > 0
                      ? ` (Rating 1 attrition: ${lowMgrBin.attritionRate.toFixed(1)}% vs Rating 5: ${highMgrBin.attritionRate.toFixed(1)}%)`
                      : ''
                  }.`
                : ''
            }`,
          },
          {
            id: 'high-performers',
            title: 'Regrettable High-Performer Attrition',
            metricCallout: `${hp.highPerformerAttritionRate.toFixed(1)}% (${hp.highPerformerExits}/${hp.totalHighPerformers})`,
            detail: `Strong performers (Performance Rating 4 or 5) exited at ${hp.highPerformerAttritionRate.toFixed(1)}% compared to ${hp.nonHighPerformerAttritionRate.toFixed(1)}% among peers rated 1–3, representing ${hp.shareOfAllExits.toFixed(1)}% of total departures in this view.`,
          },
          {
            id: 'comp-tenure-promo',
            title: 'Compensation, Tenure & Promotion Horizon',
            metricCallout: lowCtcBin
              ? `${lowCtcBin.label} CTC: ${lowCtcBin.attritionRate.toFixed(1)}% attrition`
              : `${kpis.avgTenureLeavers.toFixed(2)} yrs avg leaver tenure`,
            detail: `${
              ctcRow
                ? `Leavers averaged ₹${ctcRow.leaverMean.toFixed(2)}L CTC vs ₹${ctcRow.stayerMean.toFixed(2)}L for stayers (${
                    lowCtcBin && lowCtcBin.headcount > 0
                      ? `${lowCtcBin.label} band shows ${lowCtcBin.attritionRate.toFixed(1)}% attrition`
                      : 'varies across pay bands'
                  }). `
                : ''
            }${
              earlyTenureBin && midEarlyTenureBin
                ? `Early-tenure cohorts show ${earlyTenureBin.attritionRate.toFixed(1)}% attrition under 1 year and ${midEarlyTenureBin.attritionRate.toFixed(1)}% in years 1–2. `
                : ''
            }${
              satRow && promoRow && tenureRow
                ? `Mean satisfaction is ${satRow.leaverMean.toFixed(2)} vs ${satRow.stayerMean.toFixed(2)}, while promotion gap averages ${promoRow.leaverMean.toFixed(2)} yrs (leavers) vs ${promoRow.stayerMean.toFixed(2)} yrs (stayers).`
                : ''
            }`,
          },
        ];

  // Score candidate recommendations dynamically so the top 3 always reflect the active slice
  const reasonCount = (keyword: string) =>
    reasons
      .filter((r) => r.reason.toLowerCase().includes(keyword))
      .reduce((acc, r) => acc + r.count, 0);

  const wlbExits = reasonCount('work-life');
  const payExits = reasonCount('better pay');
  const mgrExits = reasonCount('manager');
  const careerExits = reasonCount('career growth');

  const wlbShare = documentedExits > 0 ? (wlbExits / documentedExits) * 100 : 0;
  const payShare = documentedExits > 0 ? (payExits / documentedExits) * 100 : 0;
  const mgrShare = documentedExits > 0 ? (mgrExits / documentedExits) * 100 : 0;
  const careerShare = documentedExits > 0 ? (careerExits / documentedExits) * 100 : 0;

  const overtimeScore = Math.max(0, otGap) * 1.6 + wlbShare * 0.9;
  const mgrGap = (mgrRow?.stayerMean ?? 0) - (mgrRow?.leaverMean ?? 0);
  const mgrScore = Math.max(0, mgrGap) * 28 + mgrShare * 1.15;
  const payGapRatio =
    ctcRow && ctcRow.stayerMean > 0
      ? Math.max(0, (ctcRow.stayerMean - ctcRow.leaverMean) / ctcRow.stayerMean) * 40
      : 0;
  const payScore = payShare * 1.2 + payGapRatio;
  const earlyTenureRate =
    earlyTenureBin && earlyTenureBin.headcount > 0 ? earlyTenureBin.attritionRate : 0;
  const careerScore = careerShare * 1.05 + (hp.highPerformerAttritionRate > kpis.attritionRate ? 12 : 4);
  const onboardingScore = Math.max(0, earlyTenureRate - kpis.attritionRate) * 1.25 + (kpis.avgTenureLeavers < 3 ? 10 : 3);

  const candidates: ActionRecommendation[] = [
    {
      id: 'overtime-governance',
      priorityScore: overtimeScore,
      area: 'Workload & Overtime Governance',
      title: 'Rebalance Overtime Allocation & Recovery Guardrails',
      evidence:
        otYes && otNo
          ? `Overtime employees show ${otYes.attritionRate.toFixed(1)}% attrition (${otYes.exits}/${otYes.headcount}) vs ${otNo.attritionRate.toFixed(1)}% for non-overtime peers, and ${wlbExits} exits (${wlbShare.toFixed(1)}% of documented exits) cited Work-life balance.`
          : `${wlbExits} documented exits (${wlbShare.toFixed(1)}%) cited Work-life balance.`,
      whyItMatters:
        'Sustained overtime is strongly associated with elevated voluntary turnover, eroding retention across operational and high-performing cohorts.',
      implementation: `Audit peak-hour scheduling in ${topDept ? topDept.department : 'high-attrition teams'}, introduce rotating shift buffers or compensatory rest days after consecutive overtime weeks, and flag teams exceeding overtime thresholds during monthly staffing reviews.`,
      kpi: 'Overtime employee attrition rate (%) & % of staff logging consecutive overtime months',
      proposedTarget:
        'Proposed Management Target: Narrow the overtime vs. non-overtime attrition gap by 6–8 percentage points within 2 quarters (reviewed quarterly).',
    },
    {
      id: 'manager-coaching',
      priorityScore: mgrScore,
      area: 'Manager Feedback & Capability',
      title: 'Targeted Manager Coaching & Skip-Level Listening Loops',
      evidence: `${mgrExits} exits (${mgrShare.toFixed(1)}% of documented exits) cited Manager relationship; leavers averaged ${
        mgrRow ? mgrRow.leaverMean.toFixed(2) : '—'
      }/5 manager rating vs ${mgrRow ? mgrRow.stayerMean.toFixed(2) : '—'}/5 for stayers${
        lowMgrBin && lowMgrBin.headcount > 0
          ? ` (Rating 1 cohort attrition: ${lowMgrBin.attritionRate.toFixed(1)}%)`
          : ''
      }.`,
      whyItMatters:
        'Manager relationship is one of the most actionable internal levers because day-to-day recognition, psychological safety, and workload fairness sit directly within team leadership.',
      implementation:
        'Deploy structured 1-on-1 coaching rubrics, upward feedback diagnostics at the team level (never punitive against individuals), and confidential quarterly skip-level pulse check-ins in departments with above-average manager-related exits.',
      kpi: 'Average Manager Rating in quarterly pulse surveys & Manager-relationship exit share (%)',
      proposedTarget:
        'Proposed Management Target: Reduce manager-relationship share of voluntary exits below 12% and raise bottom-quartile team manager ratings by 0.4 points over 2 quarters.',
    },
    {
      id: 'compensation-benchmarking',
      priorityScore: payScore,
      area: 'Compensation Competitiveness',
      title: 'Level-by-Level Pay Band Benchmarking & Retention Parity',
      evidence: `"Better pay" accounts for ${payExits} exits (${payShare.toFixed(1)}% of documented exits). Leavers averaged ₹${
        ctcRow ? ctcRow.leaverMean.toFixed(2) : '—'
      }L CTC vs ₹${ctcRow ? ctcRow.stayerMean.toFixed(2) : '—'}L for retained staff${
        lowCtcBin && lowCtcBin.headcount > 0
          ? `, with ${lowCtcBin.label} employees exiting at ${lowCtcBin.attritionRate.toFixed(1)}%`
          : ''
      }.`,
      whyItMatters:
        'Below-market base compensation at entry and mid-career levels drives preventable voluntary exits to competing employers, especially among high performers.',
      implementation:
        'Conduct a semi-annual market compensation benchmark segmented by Job_Level, Location, and Department; prioritize pay-band compression adjustments for L1/L2 cohorts and strong performers sitting below band midpoint.',
      kpi: 'Compa-ratio against market median by Job Level & "Better pay" exit rate (%)',
      proposedTarget:
        'Proposed Management Target: Bring 90% of high-performing employees within 0.95–1.05x market midpoint before the next annual appraisal cycle (6-month review).',
    },
    {
      id: 'career-mobility',
      priorityScore: careerScore,
      area: 'Career Progression & Transparency',
      title: 'Structured Internal Mobility & High-Performer Growth Pathways',
      evidence: `High performers (Rating 4–5) exited at ${hp.highPerformerAttritionRate.toFixed(1)}% (${hp.highPerformerExits}/${hp.totalHighPerformers}), and ${careerExits} exits (${careerShare.toFixed(1)}% of documented exits) cited Career growth.`,
      whyItMatters:
        'Losing top-rated contributors creates disproportionate capability and institutional-knowledge drain that external hiring cannot immediately replace.',
      implementation:
        'Publish transparent level-progression criteria, establish semi-annual internal talent mobility sprints before external posting, and pair Rating 4–5 cohorts with cross-functional stretch projects or structured promotion milestones.',
      kpi: 'High-performer (Rating 4–5) attrition rate (%) & internal role-transfer fill rate (%)',
      proposedTarget:
        'Proposed Management Target: Reduce high-performer attrition below 20% and achieve 25%+ internal fill rate for L2–L3 openings within 12 months.',
    },
    {
      id: 'early-tenure-onboarding',
      priorityScore: onboardingScore,
      area: 'Early-Tenure Engagement',
      title: '90/180-Day Role Alignment & Early-Tenure Checkpoints',
      evidence:
        earlyTenureBin && earlyTenureBin.headcount > 0
          ? `Employees under 1 year tenure recorded ${earlyTenureBin.attritionRate.toFixed(1)}% attrition (${earlyTenureBin.exits}/${earlyTenureBin.headcount}); overall leaver tenure averages ${kpis.avgTenureLeavers.toFixed(2)} years.`
          : `Departing employees averaged ${kpis.avgTenureLeavers.toFixed(2)} years of tenure.`,
      whyItMatters:
        'Early departures incur recruiting and ramp-up costs before employees reach full productivity, often signaling expectation mismatches.',
      implementation:
        'Institute structured 30-60-90-180 day onboarding milestones, buddy mentorship, and role-clarity check-ins led jointly by HR business partners and hiring managers.',
      kpi: 'First-year (<1 yr) attrition rate (%) & 90-day onboarding satisfaction score',
      proposedTarget:
        'Proposed Management Target: Lower first-year attrition by 5 percentage points across the next two hiring cohorts (6-month review).',
    },
  ];

  const recommendations =
    kpis.headcount === 0
      ? []
      : candidates
          .sort((a, b) => b.priorityScore - a.priorityScore)
          .slice(0, 3);

  return {
    isSmallSample,
    sampleCautionMessage,
    contextHeadline,
    contextSummary,
    contextBullets,
    insights,
    recommendations,
  };
}
