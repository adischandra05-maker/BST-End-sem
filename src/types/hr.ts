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

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No';
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  departments: string[];
  jobLevels: string[];
  locations: string[];
}

export interface KpiMetrics {
  headcount: number;
  retained: number;
  exits: number;
  attritionRate: number;
  avgTenureLeavers: number;
  medianTenureLeavers: number;
  voluntaryExits: number;
  involuntaryExits: number;
  unspecifiedExitType: number;
  voluntaryPctOfExits: number;
  involuntaryPctOfExits: number;
}

export interface DepartmentMetric {
  department: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
}

export interface MatrixCell {
  jobLevel: string;
  location: string;
  headcount: number;
  exits: number;
  attritionRate: number;
}

export interface ExitReasonMetric {
  reason: string;
  count: number;
  pctOfDocumentedExits: number;
  pctOfAllExits: number;
}

export interface OvertimeMetric {
  label: string;
  overtime: 'Yes' | 'No';
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
}

export interface FactorSummaryRow {
  key: string;
  label: string;
  unit: string;
  leaverMean: number;
  stayerMean: number;
  leaverMedian: number;
  stayerMedian: number;
  deltaMean: number;
  interpretation: string;
}

export interface BinMetric {
  label: string;
  headcount: number;
  exits: number;
  retained: number;
  attritionRate: number;
}

export interface HighPerformerDeptMetric {
  department: string;
  highPerformers: number;
  exits: number;
  attritionRate: number;
  shareOfHpExits: number;
}

export interface HighPerformerStats {
  totalHighPerformers: number;
  highPerformerExits: number;
  highPerformerAttritionRate: number;
  nonHighPerformerTotal: number;
  nonHighPerformerExits: number;
  nonHighPerformerAttritionRate: number;
  shareOfAllExits: number;
  exitReasons: ExitReasonMetric[];
  missingReasonCount: number;
  departmentBreakdown: HighPerformerDeptMetric[];
}

export interface ActionRecommendation {
  id: string;
  priorityScore: number;
  area: string;
  title: string;
  evidence: string;
  whyItMatters: string;
  implementation: string;
  kpi: string;
  proposedTarget: string;
}

export interface HrStoryData {
  isSmallSample: boolean;
  sampleCautionMessage: string;
  contextHeadline: string;
  contextSummary: string;
  contextBullets: string[];
  insights: {
    id: string;
    title: string;
    metricCallout: string;
    detail: string;
  }[];
  recommendations: ActionRecommendation[];
}

export interface DatasetValidationResult {
  success: boolean;
  records: EmployeeRecord[];
  errors: string[];
  warnings: string[];
  rowCount: number;
  missingColumns: string[];
}
