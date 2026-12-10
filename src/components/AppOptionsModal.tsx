import React from 'react';
import { Download, FileSpreadsheet, LogOut, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { AppViewId, UserSession } from '../types/auth';
import { REPORTING_PERIOD } from '../utils/csvLoader';
import { Tactile3DButton } from './Tactile3DButton';

interface AppOptionsModalProps {
  open: boolean;
  session: UserSession;
  datasetName: string;
  isCustomDataset: boolean;
  filteredCount: number;
  onClose: () => void;
  onUpdateSession: (
    patch: Partial<Pick<UserSession, 'role' | 'defaultView' | 'enable3DButtons'>>
  ) => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onRestoreOriginal: () => void;
  onSignOut: () => void;
}

export const AppOptionsModal: React.FC<AppOptionsModalProps> = ({
  open,
  session,
  datasetName,
  isCustomDataset,
  filteredCount,
  onClose,
  onUpdateSession,
  onExportCsv,
  onExportPdf,
  onRestoreOriginal,
  onSignOut,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090916]/80 p-4"
    >
      <div className="w-full max-w-lg rounded-3xl border border-[#D8C9FF]/20 bg-[#14132D] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.75)] sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#D8C9FF]/12 pb-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-5 w-5 text-[#9B70FF]" aria-hidden="true" />
            <div>
              <h2 id="options-modal-title" className="font-serif text-xl font-semibold text-[#F5F0E8]">
                App Options &amp; Workspace Preferences
              </h2>
              <p className="text-xs text-[#D8C9FF]/65">
                {session.name} ({session.email}) · {session.role}
              </p>
            </div>
          </div>

          <Tactile3DButton variant="ghost" size="xs" onClick={onClose} aria-label="Close options">
            <X className="h-4 w-4" />
          </Tactile3DButton>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          {/* Role Switcher */}
          <div>
            <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/65">
              Active Role Perspective
            </div>
            <div className="flex flex-wrap gap-2">
              {(['HR Head', 'People Analytics Lead', 'Department Partner'] as const).map(
                (r) => (
                  <Tactile3DButton
                    key={r}
                    variant={session.role === r ? 'violet' : 'surface'}
                    size="xs"
                    active={session.role === r}
                    onClick={() => onUpdateSession({ role: r })}
                  >
                    {r}
                  </Tactile3DButton>
                )
              )}
            </div>
          </div>

          {/* Startup View & 3D Button Toggle */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="opt-default-view"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/65"
              >
                Default Launch View
              </label>
              <select
                id="opt-default-view"
                value={session.defaultView}
                onChange={(e) =>
                  onUpdateSession({ defaultView: e.target.value as AppViewId })
                }
                className="w-full rounded-xl border border-[#D8C9FF]/18 bg-[#101024] px-3 py-2 text-xs text-[#F5F0E8] focus:border-[#9B70FF] focus:outline-none"
              >
                <option value="constellation">3D Human Constellation</option>
                <option value="overview">Workforce Overview</option>
                <option value="patterns">Patterns &amp; 4 Charts</option>
                <option value="deep-dive">8-Factor Deep Dive</option>
                <option value="high-performers">High-Performer Exits</option>
                <option value="hr-story">HR Story Brief</option>
                <option value="report-generator">Executive Report Generator</option>
                <option value="data-lab">Data Lab</option>
              </select>
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center justify-between gap-3 rounded-xl border border-[#D8C9FF]/15 bg-[#101024]/70 px-3.5 py-2.5 text-xs text-[#F5F0E8] cursor-pointer">
                <span>3D Button Tilt &amp; Clicks</span>
                <input
                  type="checkbox"
                  checked={session.enable3DButtons}
                  onChange={(e) =>
                    onUpdateSession({ enable3DButtons: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[#9B70FF]"
                />
              </label>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="border-t border-[#D8C9FF]/12 pt-4">
            <div className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-[#D8C9FF]/65">
              Quick Data &amp; Report Actions ({REPORTING_PERIOD})
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Tactile3DButton variant="turquoise" size="xs" onClick={onExportCsv}>
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV ({filteredCount})
              </Tactile3DButton>

              <Tactile3DButton variant="primary" size="xs" onClick={onExportPdf}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download Story PDF
              </Tactile3DButton>

              {isCustomDataset && (
                <Tactile3DButton variant="tangerine" size="xs" onClick={onRestoreOriginal}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore Original CSV
                </Tactile3DButton>
              )}
            </div>
            <p className="mt-2 text-[11px] text-[#D8C9FF]/60">
              Active dataset: {datasetName}
            </p>
          </div>
        </div>

        {/* Footer with Sign Out */}
        <div className="mt-6 flex items-center justify-between border-t border-[#D8C9FF]/12 pt-4">
          <Tactile3DButton variant="coral" size="sm" onClick={onSignOut}>
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </Tactile3DButton>

          <Tactile3DButton variant="violet" size="sm" onClick={onClose}>
            Done
          </Tactile3DButton>
        </div>
      </div>
    </div>
  );
};
