import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Upload,
  XCircle,
} from 'lucide-react';
import { EmployeeRecord, FilterState } from '../types/hr';
import {
  parseUploadedFile,
  REPORTING_PERIOD,
  REQUIRED_COLUMNS,
} from '../utils/csvLoader';
import { formatFilterSummary } from '../utils/hrAnalytics';
import { Tactile3DButton } from './Tactile3DButton';

interface DataLabSectionProps {
  allRecords: EmployeeRecord[];
  filteredRecords: EmployeeRecord[];
  datasetName: string;
  isCustomDataset: boolean;
  filters: FilterState;
  onDatasetReplaced: (records: EmployeeRecord[], fileName: string) => void;
  onRestoreOriginal: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onOpenReportStudio?: () => void;
}

export const DataLabSection: React.FC<DataLabSectionProps> = ({
  allRecords,
  filteredRecords,
  datasetName,
  isCustomDataset,
  filters,
  onDatasetReplaced,
  onRestoreOriginal,
  onExportCsv,
  onExportPdf,
  onOpenReportStudio,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    warnings?: string[];
  } | null>(null);

  const handleFile = async (file: File) => {
    setIsParsing(true);
    setFeedback(null);
    try {
      const result = await parseUploadedFile(file);
      if (!result.success) {
        setFeedback({
          type: 'error',
          message: result.errors.join(' '),
        });
      } else {
        onDatasetReplaced(result.records, file.name);
        setFeedback({
          type: 'success',
          message: `Validated and loaded ${result.records.length.toLocaleString()} records from "${file.name}". All charts, KPIs, and story panels have recalculated.`,
          warnings: result.warnings,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Failed to read the uploaded file. Please verify its format.',
      });
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <section
      id="data-lab"
      className="border-b border-[#D8C9FF]/12 bg-[#13122B] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 border-b border-[#D8C9FF]/12 pb-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#53DCCB]">
              06. The Data Lab — Upload · Validate · Export
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#F5F0E8] text-balance sm:text-4xl">
              Dataset Governance &amp; Brief Exports
            </h2>
          </div>
          <div className="font-mono text-xs text-[#D8C9FF]/75">
            <span>Reporting Period: {REPORTING_PERIOD}</span>
            <span className="mx-2 text-[#D8C9FF]/35">·</span>
            <span>21 Required Columns</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Upload & Validation Panel (7 cols) */}
          <div className="observatory-panel rounded-2xl p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                  Upload Replacement Dataset (.csv or .xlsx)
                </h3>
                <p className="mt-1 text-xs text-[#D8C9FF]/75">
                  Active source:{' '}
                  <span className="font-medium text-[#F5F0E8]">{datasetName}</span> (
                  {allRecords.length.toLocaleString()} records). Upload replaces the dataset only
                  after passing all 21-column checks.
                </p>
              </div>

              {isCustomDataset && (
                <Tactile3DButton
                  variant="tangerine"
                  size="xs"
                  onClick={() => {
                    onRestoreOriginal();
                    setFeedback({
                      type: 'success',
                      message:
                        'Restored the embedded original dataset (1,200 records, 21 columns).',
                    });
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore Original Dataset
                </Tactile3DButton>
              )}
            </div>

            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              className={`mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-10 text-center transition-colors ${
                isDragging
                  ? 'border-[#53DCCB] bg-[#53DCCB]/10'
                  : 'border-[#D8C9FF]/25 bg-[#101024]/60 hover:border-[#9B70FF]/60'
              }`}
            >
              <Upload className="h-7 w-7 text-[#9B70FF]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-[#F5F0E8]">
                {isParsing
                  ? 'Validating schema and records...'
                  : 'Drop a CSV or Excel (.xlsx) file here, or browse from disk'}
              </p>
              <p className="mt-1 text-xs text-[#D8C9FF]/65">
                Parsed client-side via PapaParse &amp; SheetJS · Zero external uploads
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
              <Tactile3DButton
                variant="violet"
                size="sm"
                disabled={isParsing}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4"
              >
                Select CSV / XLSX File
              </Tactile3DButton>
            </div>

            {/* Validation Feedback */}
            {feedback && (
              <div
                role="status"
                className={`mt-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                  feedback.type === 'success'
                    ? 'border-[#53DCCB]/40 bg-[#53DCCB]/10 text-[#F5F0E8]'
                    : 'border-[#FF806E]/45 bg-[#FF806E]/12 text-[#F5F0E8]'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#53DCCB]" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF806E]" />
                )}
                <div className="space-y-1">
                  <p>{feedback.message}</p>
                  {feedback.warnings &&
                    feedback.warnings.map((w, i) => (
                      <p key={i} className="text-[#FFB15E]">
                        {w}
                      </p>
                    ))}
                </div>
              </div>
            )}

            {/* Required 21-Column Schema */}
            <div className="mt-6 border-t border-[#D8C9FF]/12 pt-5">
              <div className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/65">
                Validated Schema (21 Columns)
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-[11px] text-[#D8C9FF]/75">
                {REQUIRED_COLUMNS.map((col, idx) => (
                  <span key={col}>
                    {col}
                    {idx < REQUIRED_COLUMNS.length - 1 ? ' ·' : ''}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Export Panel (5 cols) */}
          <div className="observatory-panel flex flex-col justify-between rounded-2xl p-6 sm:p-8 lg:col-span-5">
            <div>
              <h3 className="font-serif text-xl font-semibold text-[#F5F0E8]">
                Export Current Observatory View
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#D8C9FF]/75">
                Both exports match your currently active filter selection ({formatFilterSummary(filters)}).
              </p>

              <div className="mt-6 space-y-4">
                <div className="rounded-xl border border-[#D8C9FF]/14 bg-[#101024]/65 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F0E8]">
                        <FileSpreadsheet className="h-4 w-4 text-[#53DCCB]" aria-hidden="true" />
                        Filtered Employee CSV
                      </div>
                      <p className="mt-1 text-xs text-[#D8C9FF]/70">
                        Downloads {filteredRecords.length.toLocaleString()} matching records across
                        all 21 schema columns.
                      </p>
                    </div>
                  </div>
                  <Tactile3DButton
                    variant="turquoise"
                    size="sm"
                    disabled={filteredRecords.length === 0}
                    onClick={onExportCsv}
                    className="mt-4 w-full"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Export Filtered CSV ({filteredRecords.length.toLocaleString()} rows)
                  </Tactile3DButton>
                </div>

                <div className="rounded-xl border border-[#D8C9FF]/14 bg-[#101024]/65 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F0E8]">
                        <FileText className="h-4 w-4 text-[#FFB15E]" aria-hidden="true" />
                        Executive HR Story PDF
                      </div>
                      <p className="mt-1 text-xs text-[#D8C9FF]/70">
                        Generates a formatted PDF brief with active filters, KPIs, Context,
                        Insights, and the 3 dynamic recommendations.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-col gap-2.5">
                    <Tactile3DButton
                      variant="primary"
                      size="sm"
                      onClick={onExportPdf}
                      className="w-full"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Quick Story PDF
                    </Tactile3DButton>
                    {onOpenReportStudio && (
                      <Tactile3DButton
                        variant="violet"
                        size="sm"
                        onClick={onOpenReportStudio}
                        className="w-full"
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Customize Full Report (with Charts)
                      </Tactile3DButton>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-[#D8C9FF]/12 pt-4 text-[11px] leading-relaxed text-[#D8C9FF]/60">
              All calculations execute locally in the browser using deterministic JavaScript logic
              with zero external API calls or fabricated values.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
