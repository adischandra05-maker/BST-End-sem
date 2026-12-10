/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { EmployeeRecord, FilterState } from './types/hr';
import {
  exportFilteredCsv,
  exportStoryPdf,
  loadEmbeddedDataset,
  REPORTING_PERIOD,
} from './utils/csvLoader';
import {
  applyFilters,
  computeDeepDiveFactors,
  computeDepartmentMetrics,
  computeExitReasons,
  computeHighPerformerStats,
  computeKpis,
  computeLevelLocationMatrix,
  computeOvertimeComparison,
  generateHrStory,
  getFilterOptions,
} from './utils/hrAnalytics';
import { Ui3DProvider } from './context/Ui3DContext';
import { AppViewId, LoginPage, UserSession } from './components/LoginPage';
import { ObservatoryNav } from './components/ObservatoryNav';
import { AppSidebar } from './components/AppSidebar';
import { AppOptionsModal } from './components/AppOptionsModal';
import { ConstellationHero } from './components/ConstellationHero';
import { FilterBar } from './components/FilterBar';
import { WorkforceOverview } from './components/WorkforceOverview';
import { WorkforcePatterns } from './components/WorkforcePatterns';
import { DeparturePatterns } from './components/DeparturePatterns';
import { HighPerformerAnalysis } from './components/HighPerformerAnalysis';
import { HrStorySection } from './components/HrStorySection';
import { DataLabSection } from './components/DataLabSection';

const INITIAL_FILTERS: FilterState = {
  departments: [],
  jobLevels: [],
  locations: [],
};

function readSavedSession(): UserSession | null {
  try {
    const raw = localStorage.getItem('attritionlens_session');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserSession;
    if (parsed && parsed.email && parsed.role) return parsed;
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const initialRecords = useMemo(() => loadEmbeddedDataset(), []);
  const [session, setSession] = useState<UserSession | null>(() => readSavedSession());
  const [activeView, setActiveView] = useState<AppViewId>(
    () => readSavedSession()?.defaultView ?? 'constellation'
  );
  const [optionsOpen, setOptionsOpen] = useState(false);

  const [allRecords, setAllRecords] = useState<EmployeeRecord[]>(initialRecords);
  const [datasetName, setDatasetName] = useState<string>(
    'Embedded Original (HR_Attrition_Employee_Data.csv)'
  );
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(false);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const filterOptions = useMemo(() => getFilterOptions(allRecords), [allRecords]);
  const filteredRecords = useMemo(
    () => applyFilters(allRecords, filters),
    [allRecords, filters]
  );

  // Unified downstream analytics computed strictly from filteredRecords
  const kpis = useMemo(() => computeKpis(filteredRecords), [filteredRecords]);
  const departmentMetrics = useMemo(
    () => computeDepartmentMetrics(filteredRecords),
    [filteredRecords]
  );
  const matrix = useMemo(
    () => computeLevelLocationMatrix(filteredRecords),
    [filteredRecords]
  );
  const exitReasonsData = useMemo(
    () => computeExitReasons(filteredRecords),
    [filteredRecords]
  );
  const overtimeMetrics = useMemo(
    () => computeOvertimeComparison(filteredRecords),
    [filteredRecords]
  );
  const deepDive = useMemo(
    () => computeDeepDiveFactors(filteredRecords),
    [filteredRecords]
  );
  const highPerformerStats = useMemo(
    () => computeHighPerformerStats(filteredRecords),
    [filteredRecords]
  );
  const story = useMemo(
    () => generateHrStory(filteredRecords, filters),
    [filteredRecords, filters]
  );

  const toggleValue = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const handleToggleDepartment = (dept: string) => {
    setFilters((prev) => ({
      ...prev,
      departments: toggleValue(prev.departments, dept),
    }));
  };

  const handleToggleJobLevel = (level: string) => {
    setFilters((prev) => ({
      ...prev,
      jobLevels: toggleValue(prev.jobLevels, level),
    }));
  };

  const handleToggleLocation = (loc: string) => {
    setFilters((prev) => ({
      ...prev,
      locations: toggleValue(prev.locations, loc),
    }));
  };

  const handleSelectClusterDepartment = (dept: string) => {
    setFilters((prev) => ({
      ...prev,
      departments:
        prev.departments.length === 1 && prev.departments[0] === dept ? [] : [dept],
    }));
  };

  const handleClearDimension = (dim: keyof FilterState) => {
    setFilters((prev) => ({ ...prev, [dim]: [] }));
  };

  const handleResetAll = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleDatasetReplaced = (records: EmployeeRecord[], fileName: string) => {
    setAllRecords(records);
    setDatasetName(fileName);
    setIsCustomDataset(true);
    setFilters(INITIAL_FILTERS);
  };

  const handleRestoreOriginal = () => {
    setAllRecords(initialRecords);
    setDatasetName('Embedded Original (HR_Attrition_Employee_Data.csv)');
    setIsCustomDataset(false);
    setFilters(INITIAL_FILTERS);
  };

  const handleExportCsv = () => {
    exportFilteredCsv(filteredRecords);
  };

  const handleExportPdf = () => {
    exportStoryPdf({
      datasetName,
      filters,
      kpis,
      highPerformer: highPerformerStats,
      story,
    });
  };

  const handleLogin = (newSession: UserSession) => {
    setSession(newSession);
    setActiveView(newSession.defaultView);
  };

  const handleUpdateSession = (patch: Partial<UserSession>) => {
    setSession((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      try {
        localStorage.setItem('attritionlens_session', JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  };

  const handleSignOut = () => {
    setOptionsOpen(false);
    try {
      localStorage.removeItem('attritionlens_session');
    } catch {
      // Ignore storage errors
    }
    setSession(null);
  };

  const handleSelectView = (view: AppViewId) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!session) {
    return (
      <Ui3DProvider enable3DButtons={true}>
        <LoginPage totalRecords={allRecords.length} onLogin={handleLogin} />
      </Ui3DProvider>
    );
  }

  return (
    <Ui3DProvider enable3DButtons={session.enable3DButtons}>
      <div className="flex min-h-screen flex-col bg-[#101024] text-[#F5F0E8]">
        <ObservatoryNav
          activeView={activeView}
          onSelectView={handleSelectView}
          onOpenOptions={() => setOptionsOpen(true)}
        />

        <div className="flex flex-1 flex-col lg:flex-row">
          <AppSidebar
            activeView={activeView}
            session={session}
            kpis={kpis}
            onSelectView={handleSelectView}
            onOpenOptions={() => setOptionsOpen(true)}
            onSignOut={handleSignOut}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <FilterBar
              options={filterOptions}
              filters={filters}
              totalRecords={allRecords.length}
              filteredCount={filteredRecords.length}
              onToggleDepartment={handleToggleDepartment}
              onToggleJobLevel={handleToggleJobLevel}
              onToggleLocation={handleToggleLocation}
              onClearDimension={handleClearDimension}
              onResetAll={handleResetAll}
            />

            <main key={activeView} className="animate-view-enter-3d flex-1">
              {activeView === 'constellation' && (
                <ConstellationHero
                  allRecords={allRecords}
                  filteredRecords={filteredRecords}
                  kpis={kpis}
                  departmentMetrics={departmentMetrics}
                  filters={filters}
                  datasetName={datasetName}
                  onExploreClick={() => handleSelectView('overview')}
                  onOpenStoryClick={() => handleSelectView('hr-story')}
                  onSelectDepartment={handleSelectClusterDepartment}
                />
              )}

              {activeView === 'overview' && (
                <WorkforceOverview kpis={kpis} onNavigate={handleSelectView} />
              )}

              {activeView === 'patterns' && (
                <WorkforcePatterns
                  departmentMetrics={departmentMetrics}
                  matrix={matrix}
                  exitReasonsData={exitReasonsData}
                  overtimeMetrics={overtimeMetrics}
                />
              )}

              {activeView === 'deep-dive' && (
                <DeparturePatterns
                  summaries={deepDive.summaries}
                  discreteRates={deepDive.discreteRates}
                  continuousBins={deepDive.continuousBins}
                  overtimeMetrics={overtimeMetrics}
                />
              )}

              {activeView === 'high-performers' && (
                <HighPerformerAnalysis stats={highPerformerStats} />
              )}

              {activeView === 'hr-story' && (
                <HrStorySection
                  story={story}
                  filters={filters}
                  onDownloadPdf={handleExportPdf}
                />
              )}

              {activeView === 'data-lab' && (
                <DataLabSection
                  allRecords={allRecords}
                  filteredRecords={filteredRecords}
                  datasetName={datasetName}
                  isCustomDataset={isCustomDataset}
                  filters={filters}
                  onDatasetReplaced={handleDatasetReplaced}
                  onRestoreOriginal={handleRestoreOriginal}
                  onExportCsv={handleExportCsv}
                  onExportPdf={handleExportPdf}
                />
              )}
            </main>

            <footer className="border-t border-[#D8C9FF]/12 bg-[#0B0B1A] py-5">
              <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-2 px-4 text-xs text-[#D8C9FF]/65 sm:flex-row sm:items-center sm:px-8">
                <div>
                  <span className="font-serif font-medium text-[#F5F0E8]">
                    AttritionLens — The Human Constellation
                  </span>
                  <span className="mx-2">·</span>
                  <span>MBBA 3070L, Bennett University</span>
                </div>
                <div className="font-mono text-[11px]">
                  Synthetic HR Dataset · {REPORTING_PERIOD}
                </div>
              </div>
            </footer>
          </div>
        </div>

        <AppOptionsModal
          open={optionsOpen}
          session={session}
          datasetName={datasetName}
          isCustomDataset={isCustomDataset}
          filteredCount={filteredRecords.length}
          onClose={() => setOptionsOpen(false)}
          onUpdateSession={handleUpdateSession}
          onExportCsv={handleExportCsv}
          onExportPdf={handleExportPdf}
          onRestoreOriginal={handleRestoreOriginal}
          onSignOut={handleSignOut}
        />
      </div>
    </Ui3DProvider>
  );
}
