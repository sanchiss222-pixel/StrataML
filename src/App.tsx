import { useCallback, useEffect, useRef, useState } from 'react';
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
  CheckCircle2,
  Code2,
  Sun,
  Moon,
} from 'lucide-react';
import type {
  AIAdvisoryReport,
  AnalyzeRequestPayload,
  DatasetProfile,
  GeminiExecutionTrace,
} from '../shared/types';
import { parseAndProfileFile, profileTabularRows } from './utils/profiler';
import { analyzeDatasetWithGemini } from './utils/geminiAnalyzer';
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
import { AIPayloadDrawer } from './components/AIPayloadDrawer';
import { DatasetChatDrawer } from './components/DatasetChatDrawer';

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
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('strataml_theme');
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // Ignore storage access errors
    }
    return true;
  });

  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [advisory, setAdvisory] = useState<AIAdvisoryReport | null>(null);
  const [trace, setTrace] = useState<GeminiExecutionTrace | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>('profile');
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isPayloadOpen, setIsPayloadOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeRequestIdRef = useRef(0);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('strataml_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  const runGeminiAnalysis = useCallback(
    async (datasetProfile: DatasetProfile, skipCache = false) => {
      const requestId = ++activeRequestIdRef.current;
      setIsAnalyzing(true);
      setAnalysisError(null);
      setAdvisory(null);
      setTrace(null);

      try {
        const result = await analyzeDatasetWithGemini(
          {
            fileName: datasetProfile.fileName,
            rowCount: datasetProfile.rowCount,
            columnCount: datasetProfile.columnCount,
            duplicateRowCount: datasetProfile.duplicateRowCount,
            overallCompletenessPct: datasetProfile.overallCompletenessPct,
            columns: datasetProfile.columns,
            sampleRows: datasetProfile.sampleRowsForAI,
          },
          { skipCache },
        );

        if (requestId !== activeRequestIdRef.current) return;
        setAdvisory(result.advisory);
        setTrace(result.trace);
      } catch (err: unknown) {
        if (requestId !== activeRequestIdRef.current) return;
        const msg = err instanceof Error ? err.message : 'Unable to complete Gemini analysis.';
        setAnalysisError(msg);
      } finally {
        if (requestId === activeRequestIdRef.current) {
          setIsAnalyzing(false);
        }
      }
    },
    [],
  );

  const handleFileSelected = async (file: File) => {
    setIsParsing(true);
    setParseError(null);
    try {
      const computedProfile = await parseAndProfileFile(file);
      setProfile(computedProfile);
      setActiveSection('profile');
      void runGeminiAnalysis(computedProfile, false);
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
      void runGeminiAnalysis(computedProfile, false);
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
    setTrace(null);
    setIsAnalyzing(false);
    setAnalysisError(null);
    setParseError(null);
    setActiveSection('profile');
    setIsPayloadOpen(false);
    setMobileMenuOpen(false);
  };

  const handleSectionSelect = (section: DashboardSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const analysisPayload: AnalyzeRequestPayload | null = profile
    ? {
        fileName: profile.fileName,
        rowCount: profile.rowCount,
        columnCount: profile.columnCount,
        duplicateRowCount: profile.duplicateRowCount,
        overallCompletenessPct: profile.overallCompletenessPct,
        columns: profile.columns,
        sampleRows: profile.sampleRowsForAI,
      }
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Subtle top atmospheric glow in dark mode */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-indigo-500/5 via-cyan-500/5 to-transparent dark:from-indigo-600/10 dark:via-cyan-500/5 dark:to-transparent"
      />

      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={handleResetToUpload}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer text-left"
          >
            StrataML Advisor
          </button>

          {/* Navigation Links */}
          {profile ? (
            <nav
              aria-label="Analysis sections"
              className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600 dark:text-slate-400"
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
                        ? 'border-indigo-600 dark:border-cyan-400 text-slate-900 dark:text-white'
                        : 'border-transparent hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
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
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400"
            >
              <a
                href="#upload"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Upload
              </a>
              <a
                href="#samples"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Samples
              </a>
              <a
                href="#methodology"
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Methodology
              </a>
            </nav>
          )}

          {/* Header Actions + Status Badge + Theme Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            {profile && trace && !isAnalyzing && (
              <button
                type="button"
                onClick={() => setIsPayloadOpen(true)}
                title="Inspect live Gemini payload and JSON response"
                className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 text-xs font-medium whitespace-nowrap shrink-0 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Gemini API: Connected ({trace.modelUsed})</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {trace.fromCache
                    ? 'Cached (0ms)'
                    : `Generated in ${(trace.latencyMs / 1000).toFixed(1)}s`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {profile ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsExportOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export Report
                </button>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-label="Toggle workspace navigation"
                  className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleSampleSelected(SAMPLE_DATASETS[0])}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                Try Sample Dataset
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!profile ? (
        <main className="relative flex-1">
          <UploadWorkspace
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            isParsing={isParsing}
            parseError={parseError}
          />
        </main>
      ) : (
        <div className="relative flex-1 max-w-[1440px] w-full mx-auto flex">
          {/* Left Sidebar (256px on desktop) */}
          <aside
            className={`${
              mobileMenuOpen
                ? 'fixed inset-y-16 left-0 z-20 block bg-white dark:bg-slate-900 shadow-2xl'
                : 'hidden lg:block'
            } w-64 shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/60 backdrop-blur-md`}
          >
            <div className="sticky top-16 p-5 space-y-6">
              {/* Active Dataset Context */}
              <div className="space-y-1.5 pb-5 border-b border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-500 dark:text-slate-400">Active Dataset</p>
                <p
                  className="text-sm font-mono font-semibold text-slate-900 dark:text-white truncate"
                  title={profile.fileName}
                >
                  {profile.fileName}
                </p>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {profile.rowCount.toLocaleString()} rows · {profile.columnCount} cols ·{' '}
                  {profile.overallCompletenessPct}% complete
                </p>
                {advisory && (
                  <p className="text-xs text-indigo-600 dark:text-cyan-400 pt-1">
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
                          ? 'bg-indigo-50 dark:bg-cyan-950/50 text-indigo-700 dark:text-cyan-300 border border-indigo-200/70 dark:border-cyan-500/30'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-indigo-600 dark:text-cyan-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Workspace Actions */}
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => runGeminiAnalysis(profile, true)}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  {isAnalyzing ? 'Analyzing Dataset…' : 'Regenerate Analysis'}
                </button>

                {trace && (
                  <button
                    type="button"
                    onClick={() => setIsPayloadOpen(true)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-indigo-600 dark:text-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Code2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">View AI Payload & Prompt</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetToUpload}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Load New Dataset
                </button>
              </div>
            </div>
          </aside>

          {/* Main Dashboard Viewport */}
          <main className="flex-1 min-w-0 p-6 lg:p-8 space-y-8 pb-24">
            {/* Contextual Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {profile.sourceLabel} <span aria-hidden="true">·</span>{' '}
                  <span className="font-mono">{profile.fileName}</span>
                </p>
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {NAV_ITEMS.find((n) => n.id === activeSection)?.label}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {trace && !isAnalyzing && (
                  <>
                    <span className="xl:hidden inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-300 text-xs font-medium whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>Connected ({trace.modelUsed})</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {trace.fromCache ? 'Cached' : `${(trace.latencyMs / 1000).toFixed(1)}s`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPayloadOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-indigo-600 dark:text-cyan-400 cursor-pointer whitespace-nowrap"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      View AI Payload & Prompt Metadata
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => handleResetToUpload()}
                  className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  New File
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => runGeminiAnalysis(profile, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50 whitespace-nowrap"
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
                  onRegenerate={() => runGeminiAnalysis(profile, true)}
                  onOpenInspector={trace ? () => setIsPayloadOpen(true) : undefined}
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
                onRegenerate={() => runGeminiAnalysis(profile, true)}
              />
            )}

            {activeSection === 'preprocessing' && !isAnalyzing && advisory && (
              <PreprocessingView
                advisory={advisory}
                onRegenerate={() => runGeminiAnalysis(profile, true)}
                onOpenInspector={trace ? () => setIsPayloadOpen(true) : undefined}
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
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/80 py-4 px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>StrataML Advisor · Client-side data profiling & Gemini AI analytics</span>
          <span>Compact schema summary & 5 truncated rows processed on analysis</span>
        </div>
      </footer>

      {profile && analysisPayload && (
        <>
          <ExportModal
            isOpen={isExportOpen}
            onClose={() => setIsExportOpen(false)}
            profile={profile}
            advisory={advisory}
          />
          <AIPayloadDrawer
            isOpen={isPayloadOpen}
            onClose={() => setIsPayloadOpen(false)}
            trace={trace}
            fileName={profile.fileName}
          />
          <DatasetChatDrawer payload={analysisPayload} advisory={advisory} />
        </>
      )}
    </div>
  );
}
