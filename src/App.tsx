/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  persistUserPreferences,
  signOutGoogleAccount,
  syncGoogleUserProfile,
} from './firebase';
import type { AppViewId, UserSession } from './types/auth';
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
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginLaunchPreferences, LoginPage } from './components/LoginPage';
import { BrandLogo } from './components/BrandLogo';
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
import { ExecutiveReportGenerator } from './components/ExecutiveReportGenerator';
import { DataLabSection } from './components/DataLabSection';

const INITIAL_FILTERS: FilterState = {
  departments: [],
  jobLevels: [],
  locations: [],
};

const DEFAULT_LOGIN_PREFS: LoginLaunchPreferences = {
  role: 'HR Head',
  defaultView: 'constellation',
  enable3DButtons: true,
  applyChoicesToExisting: false,
};

function ObservatoryApp() {
  const initialRecords = useMemo(() => loadEmbeddedDataset(), []);
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);
  const [activeView, setActiveView] = useState<AppViewId>('constellation');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [authSyncError, setAuthSyncError] = useState<string | null>(null);
  const pendingPrefsRef = useRef<LoginLaunchPreferences>(DEFAULT_LOGIN_PREFS);

  const [allRecords, setAllRecords] = useState<EmployeeRecord[]>(initialRecords);
  const [datasetName, setDatasetName] = useState<string>(
    'Embedded Original (HR_Attrition_Employee_Data.csv)'
  );
  const [isCustomDataset, setIsCustomDataset] = useState<boolean>(false);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;

      if (!user) {
        setSession(null);
        setAuthSyncError(null);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      setAuthSyncError(null);

      try {
        const syncedSession = await syncGoogleUserProfile(user, pendingPrefsRef.current);
        pendingPrefsRef.current = DEFAULT_LOGIN_PREFS;
        if (!active) return;
        setSession(syncedSession);
        setActiveView(syncedSession.defaultView);
      } catch (err) {
        if (!active) return;
        setAuthSyncError(
          err instanceof Error
            ? err.message
            : 'Failed to load your Google observatory profile.'
        );
      } finally {
        if (active) {
          setAuthReady(true);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (authSyncError) {
    throw new Error(authSyncError);
  }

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

  const handleUpdateSession = (
    patch: Partial<Pick<UserSession, 'role' | 'defaultView' | 'enable3DButtons'>>
  ) => {
    if (!session) return;
    setSession((prev) => (prev ? { ...prev, ...patch } : prev));
    void persistUserPreferences(session.uid, patch).catch((err) => {
      setAuthSyncError(
        err instanceof Error ? err.message : 'Unable to save workspace preferences.'
      );
    });
  };

  const handleSignOut = async () => {
    setOptionsOpen(false);
    await signOutGoogleAccount();
  };

  const handleSelectView = (view: AppViewId) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#101024] px-6 text-[#F5F0E8]">
        <div className="flex flex-col items-center gap-4 rounded-3xl border border-[#D8C9FF]/16 bg-[#14132D]/90 px-10 py-9 text-center shadow-[0_24px_70px_rgba(6,6,20,0.85)]">
          <BrandLogo size="lg" />
          <div className="space-y-1">
            <h1 className="font-serif text-2xl font-semibold text-[#F5F0E8]">
              AttritionLens
            </h1>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#53DCCB]">
              Verifying Google Session
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <Ui3DProvider enable3DButtons={true}>
        <LoginPage
          totalRecords={allRecords.length}
          onBeforeGoogleSignIn={(prefs) => {
            pendingPrefsRef.current = prefs;
          }}
        />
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
                  onOpenReportStudio={() => handleSelectView('report-generator')}
                />
              )}

              {activeView === 'report-generator' && (
                <ExecutiveReportGenerator
                  session={session}
                  datasetName={datasetName}
                  filters={filters}
                  kpis={kpis}
                  departmentMetrics={departmentMetrics}
                  overtimeMetrics={overtimeMetrics}
                  exitReasonsData={exitReasonsData}
                  matrix={matrix}
                  highPerformerStats={highPerformerStats}
                  story={story}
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
                  onOpenReportStudio={() => handleSelectView('report-generator')}
                />
              )}
            </main>

            <footer className="border-t border-[#D8C9FF]/12 bg-[#0B0B1A] py-5 print:hidden">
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

export default function App() {
  return (
    <ErrorBoundary>
      <ObservatoryApp />
    </ErrorBoundary>
  );
}
