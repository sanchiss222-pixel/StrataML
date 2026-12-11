import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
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
      .map(([type, count]) => ({ type, count }));
  }, [profile.columns]);

  const hasAnyMissing = profile.columns.some((c) => c.missingCount > 0);
  const previewHeaders = profile.columns.map((c) => c.name);

  return (
    <div className="space-y-8">
      {/* 4-Column Structural KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Rows</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 tabular-nums">
            {profile.rowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {profile.completeRowCount.toLocaleString()} complete rows
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Total Columns</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 tabular-nums">
            {profile.columnCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {typeDistributionData.length} inferred data types
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Duplicate Rows</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 tabular-nums">
            {profile.duplicateRowCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs flex items-center gap-1.5">
            {profile.duplicateRowCount > 0 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="text-amber-700">Deduplication advised</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-emerald-700">No exact duplicates</span>
              </>
            )}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Data Completeness</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono text-slate-900 tabular-nums">
            {profile.overallCompletenessPct}%
          </p>
          <p className="mt-1 text-xs flex items-center gap-1.5">
            {profile.overallCompletenessPct >= 98 ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-emerald-700">High cell coverage</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="text-amber-700">Imputation required</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Visual Profiling Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Missing Values by Column</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasAnyMissing
                  ? 'Percentage of missing or null cells across affected columns'
                  : 'All inspected columns have 0.0% missing values'}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">% Missing</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={missingChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, (dataMax: number) => (dataMax > 0 ? Math.min(100, Math.ceil(dataMax * 1.2)) : 10)]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={(v) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={125}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  formatter={(value: unknown, _name: unknown, props: { payload?: { fullName?: string; missingCount?: number } }) => [
                    `${Number(value)}% (${props?.payload?.missingCount ?? 0} rows)`,
                    props?.payload?.fullName ?? 'Missing',
                  ]}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="missingPct" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {missingChartData.map((entry, idx) => (
                    <Cell
                      key={`missing-${idx}`}
                      fill={entry.missingPct > 15 ? '#dc2626' : entry.missingPct > 0 ? '#d97706' : '#cbd5e1'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Schema Type Distribution</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Breakdown of inferred feature types across {profile.columnCount} columns
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">Columns</span>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={typeDistributionData}
                margin={{ top: 8, right: 16, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#334155' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(value: unknown) => [`${Number(value)} columns`, 'Count']}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#1d4ed8" radius={[4, 4, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Data Quality & Schema Audit Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Data Quality & Column Schema</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Exact missingness, cardinality, and statistical summaries computed across all{' '}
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
                className="pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 w-48"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {TYPE_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Column Name</th>
                <th className="py-3 px-4">Inferred Type</th>
                <th className="py-3 px-4 text-right">Missing</th>
                <th className="py-3 px-4 text-right">Unique</th>
                <th className="py-3 px-4">Summary Statistics & Top Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredColumns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500 text-sm">
                    No columns match the current filter.
                  </td>
                </tr>
              ) : (
                filteredColumns.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                      {col.name}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {col.inferredType}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {col.missingCount > 0 ? (
                        <span className={col.missingPct > 15 ? 'text-red-700 font-medium' : 'text-amber-700 font-medium'}>
                          {col.missingCount.toLocaleString()} ({col.missingPct}%)
                        </span>
                      ) : (
                        <span className="text-slate-500">0 (0.0%)</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {col.uniqueCount.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 font-mono tabular-nums min-w-[260px]">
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
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex items-baseline justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Data Preview</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              First {profile.previewRows.length} rows parsed from {profile.fileName}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
            Showing {profile.previewRows.length} of {profile.rowCount.toLocaleString()} rows
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-mono font-medium text-slate-600">
                <th className="py-2.5 px-3 text-right text-slate-400 w-10">#</th>
                {previewHeaders.map((header) => (
                  <th key={header} className="py-2.5 px-3 whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs font-mono tabular-nums">
              {profile.previewRows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2 px-3 text-right text-slate-400 select-none">{rowIdx + 1}</td>
                  {previewHeaders.map((header) => {
                    const val = row[header];
                    return (
                      <td key={header} className="py-2 px-3 whitespace-nowrap max-w-[220px] truncate">
                        {val === null ? (
                          <span className="text-amber-700 italic">null</span>
                        ) : (
                          <span className="text-slate-800">{String(val)}</span>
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
