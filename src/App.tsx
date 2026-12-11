import { useCallback, useRef, useState } from 'react';
import {
  BarChart3,
  Layers,
  Target,
  FlaskConical,
  TrendingUp,
  RefreshCw,
  Upload,
  Download,
  Menu,
  X,
} from 'lucide-react';
import type { AIAdvisoryReport, DatasetProfile } from '../shared/types';
import { parseAndProfileFile, profileTabularRows } from './utils/profiler';
import { SAMPLE_DATASETS, type SampleDatasetSpec } from './data/sampleDatasets';
import { UploadWorkspace } from './components/UploadWorkspace';
import { DataProfilingView } from './components/DataProfilingView';
import {
  AdvisoryErrorCard,
  AdvisoryLoadingCard,
  BusinessImpactView,
  ExecutiveOverviewStrip,
  ObjectivesAndMLView,
  PreprocessingView,
  StatisticalTechniquesView,
} from './components/AdvisorySections';
import { ExportModal } from './components/ExportModal';

type DashboardSection =
  | 'profile'
  | 'preprocessing'
  | 'objectives'
  | 'statistics'
  | 'business';

const NAV_ITEMS: Array<{
  id: DashboardSection;
  label: string;
  shortLabel: string;
  icon: typeof BarChart3;
}> = [
  { id: 'profile', label: 'Data Profile & Quality', shortLabel: 'Profile', icon: BarChart3 },
  { id: 'preprocessing', label: 'Preprocessing Plan', shortLabel: 'Preprocessing', icon: Layers },
  { id: 'objectives', label: 'Objectives & ML Rankings', shortLabel: 'ML Rankings', icon: Target },
  { id: 'statistics', label: 'Statistical Diagnostics', shortLabel: 'Statistics', icon: FlaskConical },
  { id: 'business', label: 'Business Impact & Risks', shortLabel: 'Business', icon: TrendingUp },
];

export default function App() {
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [advisory, setAdvisory] = useState<AIAdvisoryReport | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>('profile');
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeRequestIdRef = useRef(0);

  const runGeminiAnalysis = useCallback(async (datasetProfile: DatasetProfile) => {
    const requestId = ++activeRequestIdRef.current;
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAdvisory(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: datasetProfile.fileName,
          rowCount: datasetProfile.rowCount,
          columnCount: datasetProfile.columnCount,
          duplicateRowCount: datasetProfile.duplicateRowCount,
          overallCompletenessPct: datasetProfile.overallCompletenessPct,
          columns: datasetProfile.columns,
          sampleRows: datasetProfile.sampleRowsForAI,
        }),
      });

      const data = await response.json();
      if (requestId !== activeRequestIdRef.current) return;

      if (!response.ok) {
        throw new Error(data?.error || `Server error (${response.status})`);
      }

      setAdvisory(data.advisory as AIAdvisoryReport);
    } catch (err: unknown) {
      if (requestId !== activeRequestIdRef.current) return;
      const msg = err instanceof Error ? err.message : 'Unable to reach analysis service.';
      setAnalysisError(msg);
    } finally {
      if (requestId === activeRequestIdRef.current) {
        setIsAnalyzing(false);
      }
    }
  }, []);

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const computedProfile = await parseAndProfileFile(file);
      setProfile(computedProfile);
      setActiveSection('profile');
      void runGeminiAnalysis(computedProfile);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to parse file.';
      setParseError(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const handleSampleSelected = (sample: SampleDatasetSpec) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const rows = sample.buildRows();
      const computedProfile = profileTabularRows(rows, {
        fileName: sample.fileName,
        sourceLabel: `Built-in Sample (${sample.title})`,
      });
      setProfile(computedProfile);
      setActiveSection('profile');
      void runGeminiAnalysis(computedProfile);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to load sample dataset.';
      setParseError(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const handleResetToUpload = () => {
    activeRequestIdRef.current++;
    setProfile(null);
    setAdvisory(null);
    setIsAnalyzing(false);
    setAnalysisError(null);
    setParseError(null);
    setActiveSection('profile');
    setMobileMenuOpen(false);
  };

  const handleSectionSelect = (section: DashboardSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Header Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={handleResetToUpload}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            StrataML Advisor
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          {profile ? (
            <nav
              aria-label="Analysis sections"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSectionSelect(item.id)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-blue-700 text-slate-900'
                        : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </nav>
          ) : (
            <nav
              aria-label="Page sections"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <a
                href="#upload"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Upload
              </a>
              <a
                href="#samples"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Samples
              </a>
              <a
                href="#methodology"
                className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                Methodology
              </a>
            </nav>
          )}

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            {profile ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsExportOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export Report
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-label="Toggle workspace navigation"
                  className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleSampleSelected(SAMPLE_DATASETS[0])}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Try Sample Dataset
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!profile ? (
        <main className="flex-1">
          <UploadWorkspace
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            isParsing={isParsing}
            parseError={parseError}
          />
        </main>
      ) : (
        <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
          {/* Left Sidebar (260px on desktop) */}
          <aside
            className={`${
              mobileMenuOpen
                ? 'fixed inset-y-16 left-0 z-20 block bg-white shadow-xl'
                : 'hidden lg:block'
            } w-64 shrink-0 border-r border-slate-200 bg-white`}
          >
            <div className="sticky top-16 p-5 space-y-6">
              {/* Active Dataset Context */}
              <div className="space-y-1.5 pb-5 border-b border-slate-200">
                <p className="text-xs text-slate-500">Active Dataset</p>
                <p
                  className="text-sm font-mono font-semibold text-slate-900 truncate"
                  title={profile.fileName}
                >
                  {profile.fileName}
                </p>
                <p className="text-xs font-mono text-slate-500 tabular-nums">
                  {profile.rowCount.toLocaleString()} rows · {profile.columnCount} cols ·{' '}
                  {profile.overallCompletenessPct}% complete
                </p>
                {advisory && (
                  <p className="text-xs text-blue-700 pt-1">
                    {advisory.datasetOverview.inferredDomain}
                  </p>
                )}
              </div>

              {/* Section Navigation */}
              <nav aria-label="Workspace navigation" className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSectionSelect(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 text-blue-800'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-blue-700' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Workspace Actions */}
              <div className="pt-5 border-t border-slate-200 space-y-2">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => runGeminiAnalysis(profile)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  {isAnalyzing ? 'Analyzing Dataset…' : 'Regenerate Analysis'}
                </button>

                <button
                  type="button"
                  onClick={handleResetToUpload}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Load New Dataset
                </button>
              </div>
            </div>
          </aside>

          {/* Main Dashboard Viewport */}
          <main className="flex-1 min-w-0 p-6 lg:p-8 space-y-8">
            {/* Contextual Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">
                  {profile.sourceLabel} <span aria-hidden="true">·</span>{' '}
                  <span className="font-mono">{profile.fileName}</span>
                </p>
                <h1 className="text-2xl font-bold text-slate-900 mt-1">
                  {NAV_ITEMS.find((n) => n.id === activeSection)?.label}
                </h1>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleResetToUpload()}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  New File
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => runGeminiAnalysis(profile)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  Regenerate
                </button>
              </div>
            </div>

            {activeSection === 'profile' && (
              <div className="space-y-8">
                <ExecutiveOverviewStrip
                  isLoading={isAnalyzing}
                  error={analysisError}
                  advisory={advisory}
                  onRegenerate={() => runGeminiAnalysis(profile)}
                />
                <DataProfilingView profile={profile} />
              </div>
            )}

            {activeSection !== 'profile' && isAnalyzing && (
              <AdvisoryLoadingCard fileName={profile.fileName} />
            )}

            {activeSection !== 'profile' && !isAnalyzing && analysisError && (
              <AdvisoryErrorCard
                error={analysisError}
                onRegenerate={() => runGeminiAnalysis(profile)}
              />
            )}

            {activeSection === 'preprocessing' && !isAnalyzing && advisory && (
              <PreprocessingView
                advisory={advisory}
                onRegenerate={() => runGeminiAnalysis(profile)}
              />
            )}

            {activeSection === 'objectives' && !isAnalyzing && advisory && (
              <ObjectivesAndMLView advisory={advisory} />
            )}

            {activeSection === 'statistics' && !isAnalyzing && advisory && (
              <StatisticalTechniquesView advisory={advisory} />
            )}

            {activeSection === 'business' && !isAnalyzing && advisory && (
              <BusinessImpactView advisory={advisory} />
            )}
          </main>
        </div>
      )}

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>StrataML Advisor · Client-side data profiling & Gemini AI analytics</span>
          <span>Schema metadata & 15 sample rows processed on analysis</span>
        </div>
      </footer>

      {profile && (
        <ExportModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          profile={profile}
          advisory={advisory}
        />
      )}
    </div>
  );
}
