import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import { Search, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { ColumnProfile, DatasetProfile, InferredColumnType } from '../../shared/types';

interface DataProfilingViewProps {
  profile: DatasetProfile;
}

const TYPE_OPTIONS: Array<'All' | InferredColumnType> = [
  'All',
  'Numeric',
  'Categorical',
  'Boolean',
  'Date/Time',
  'Text/ID',
];

const DONUT_COLORS: Record<InferredColumnType, string> = {
  Numeric: '#6366f1', // indigo-500
  Categorical: '#06b6d4', // cyan-500
  Boolean: '#10b981', // emerald-500
  'Date/Time': '#f59e0b', // amber-500
  'Text/ID': '#64748b', // slate-500
};

function useAnimatedNumber(target: number, durationMs = 450): number {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const from = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Number((from + (target - from) * eased).toFixed(1)));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(target);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

function formatSummaryStat(col: ColumnProfile): string {
  if (col.numericStats) {
    const { min, max, mean } = col.numericStats;
    return `Min ${min.toLocaleString()} · Max ${max.toLocaleString()} · Mean ${mean.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }
  if (col.dateStats) {
    return `${col.dateStats.minDate} to ${col.dateStats.maxDate} (${col.dateStats.spanDays}d span)`;
  }
  if (col.topValues && col.topValues.length > 0) {
    return col.topValues.map((t) => `${t.value} (${t.pct}%)`).join(' · ');
  }
  return 'No non-missing values';
}

export const DataProfilingView: React.FC<DataProfilingViewProps> = ({ profile }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | InferredColumnType>('All');

  const duplicatePenalty = Math.min(
    20,
    (profile.duplicateRowCount / Math.max(1, profile.rowCount)) * 100,
  );
  const healthScore = Math.max(
    0,
    Math.min(100, Math.round(profile.overallCompletenessPct - duplicatePenalty)),
  );

  const animatedRows = Math.round(useAnimatedNumber(profile.rowCount));
  const animatedCols = Math.round(useAnimatedNumber(profile.columnCount));
  const animatedDupes = Math.round(useAnimatedNumber(profile.duplicateRowCount));
  const animatedHealth = Math.round(useAnimatedNumber(healthScore));

  const healthColor =
    healthScore >= 90 ? '#10b981' : healthScore >= 70 ? '#f59e0b' : '#ef4444';
  const healthLabel =
    healthScore >= 90 ? 'Healthy' : healthScore >= 70 ? 'Needs Cleaning' : 'Critical';

  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - animatedHealth / 100);

  const filteredColumns = useMemo(() => {
    return profile.columns.filter((col) => {
      const matchesSearch = col.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      const matchesType = typeFilter === 'All' || col.inferredType === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [profile.columns, searchQuery, typeFilter]);

  const missingChartData = useMemo(() => {
    const withMissing = profile.columns
      .filter((c) => c.missingCount > 0)
      .sort((a, b) => b.missingPct - a.missingPct);

    const source = withMissing.length > 0 ? withMissing.slice(0, 10) : profile.columns.slice(0, 8);
    return source.map((c) => ({
      name: c.name.length > 18 ? `${c.name.slice(0, 16)}…` : c.name,
      fullName: c.name,
      missingPct: c.missingPct,
      missingCount: c.missingCount,
    }));
  }, [profile.columns]);

  const typeDistributionData = useMemo(() => {
    const counts: Record<InferredColumnType, number> = {
      Numeric: 0,
      Categorical: 0,
      Boolean: 0,
      'Date/Time': 0,
      'Text/ID': 0,
    };
    for (const col of profile.columns) {
      counts[col.inferredType]++;
    }
    return (Object.entries(counts) as Array<[InferredColumnType, number]>)
      .filter(([, count]) => count > 0)
      .map(([type, count]) => ({
        type,
        count,
        color: DONUT_COLORS[type],
        pct: Math.round((count / Math.max(1, profile.columnCount)) * 100),
      }));
  }, [profile.columns, profile.columnCount]);

  const hasAnyMissing = profile.columns.some((c) => c.missingCount > 0);
  const previewHeaders = profile.columns.map((c) => c.name);

  return (
    <div className="space-y-8">
      {/* 4-Column Structural KPI Strip + Data Health Score Gauge */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Rows</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 dark:text-white tabular-nums">
            {animatedRows.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {profile.completeRowCount.toLocaleString()} complete rows
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Columns</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 dark:text-white tabular-nums">
            {animatedCols}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {typeDistributionData.length} inferred feature types
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Duplicate Rows</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 dark:text-white tabular-nums">
            {animatedDupes.toLocaleString()}
          </p>
          <p className="mt-1 text-xs flex items-center gap-1.5">
            {profile.duplicateRowCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="text-amber-700 dark:text-amber-300">Deduplication advised</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="text-emerald-700 dark:text-emerald-300">No exact duplicates</span>
              </>
            )}
          </p>
        </div>

        {/* Color-Coded Data Health Score Gauge */}
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Data Health Score
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {healthLabel}
            </p>
            <p className="mt-0.5 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {profile.overallCompletenessPct}% cells filled
            </p>
          </div>

          <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="6"
              />
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke={healthColor}
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute font-mono text-xs font-semibold text-slate-900 dark:text-white tabular-nums">
              {animatedHealth}%
            </span>
          </div>
        </div>
      </div>

      {/* Visual Profiling Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Horizontal Bar Chart of Missing Values % by Column */}
        <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Missing Values % by Column
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {hasAnyMissing
                  ? 'Percentage of null or blank cells across affected columns'
                  : 'All inspected columns have 0.0% missing values'}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              % Missing
            </span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={missingChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, (dataMax: number) => (dataMax > 0 ? Math.min(100, Math.ceil(dataMax * 1.2)) : 10)]}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={125}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, props: { payload?: { fullName?: string; missingCount?: number } }) => [
                    `${Number(value)}% (${props?.payload?.missingCount ?? 0} rows)`,
                    props?.payload?.fullName ?? 'Missing',
                  ]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    color: '#f8fafc',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="missingPct" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {missingChartData.map((entry, idx) => (
                    <Cell
                      key={`missing-${idx}`}
                      fill={entry.missingPct > 15 ? '#ef4444' : entry.missingPct > 0 ? '#f59e0b' : '#475569'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart of Feature Type Breakdown */}
        <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Feature Type Breakdown
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Distribution across {profile.columnCount} detected schema columns
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              {profile.columnCount} cols
            </span>
          </div>

          <div className="h-60 w-full grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
            <div className="sm:col-span-7 h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={typeDistributionData}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={82}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {typeDistributionData.map((entry) => (
                      <Cell key={entry.type} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      `${Number(value)} columns`,
                      String(name),
                    ]}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      color: '#f8fafc',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="sm:col-span-5 space-y-2.5">
              {typeDistributionData.map((item) => (
                <div key={item.type} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 dark:text-slate-200 truncate">{item.type}</span>
                  </div>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {item.count} ({item.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Data Quality & Schema Audit Table */}
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Data Quality & Column Schema
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Exact missingness, cardinality, and statistical summaries across{' '}
              <span className="font-mono tabular-nums">{profile.rowCount.toLocaleString()}</span> rows
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter columns…"
                aria-label="Filter columns by name"
                className="pl-9 pr-3 py-1.5 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:border-indigo-500 w-48"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
              {TYPE_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Column Name</th>
                <th className="py-3 px-4">Inferred Type</th>
                <th className="py-3 px-4 text-right">Missing</th>
                <th className="py-3 px-4 text-right">Unique</th>
                <th className="py-3 px-4">Summary Statistics & Top Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-sm">
              {filteredColumns.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-slate-500 dark:text-slate-400 text-sm"
                  >
                    No columns match the current filter.
                  </td>
                </tr>
              ) : (
                filteredColumns.map((col) => (
                  <tr
                    key={col.name}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {col.name}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {col.inferredType}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {col.missingCount > 0 ? (
                        <span
                          className={
                            col.missingPct > 15
                              ? 'text-red-700 dark:text-red-400 font-medium'
                              : 'text-amber-700 dark:text-amber-400 font-medium'
                          }
                        >
                          {col.missingCount.toLocaleString()} ({col.missingPct}%)
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">0 (0.0%)</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {col.uniqueCount.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums min-w-[260px]">
                      {formatSummaryStat(col)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Data Preview (First 10 Rows) */}
      <div className="bg-white dark:bg-slate-900/75 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-baseline justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Data Preview</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              First {profile.previewRows.length} rows parsed from {profile.fileName}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            Showing {profile.previewRows.length} of {profile.rowCount.toLocaleString()} rows
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 text-xs font-mono font-medium text-slate-600 dark:text-slate-400">
                <th className="py-2.5 px-3 text-right text-slate-400 dark:text-slate-600 w-10">
                  #
                </th>
                {previewHeaders.map((header) => (
                  <th key={header} className="py-2.5 px-3 whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs font-mono tabular-nums">
              {profile.previewRows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-2 px-3 text-right text-slate-400 dark:text-slate-600 select-none">
                    {rowIdx + 1}
                  </td>
                  {previewHeaders.map((header) => {
                    const val = row[header];
                    return (
                      <td key={header} className="py-2 px-3 whitespace-nowrap max-w-[220px] truncate">
                        {val === null ? (
                          <span className="text-amber-700 dark:text-amber-400 italic">null</span>
                        ) : (
                          <span className="text-slate-800 dark:text-slate-200">{String(val)}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
