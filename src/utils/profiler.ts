import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type {
  ColumnProfile,
  DatasetProfile,
  InferredColumnType,
  NumericStats,
  DateStats,
  TopValueItem,
} from '../../shared/types';

type RawRow = Record<string, unknown>;
type NormalizedValue = string | number | boolean | null;

const MISSING_MARKERS = new Set(['', 'na', 'n/a', 'null', 'nan', 'none', 'undefined', '-']);

function isMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  if (val instanceof Date) return Number.isNaN(val.getTime());
  if (typeof val === 'string') {
    return MISSING_MARKERS.has(val.trim().toLowerCase());
  }
  return false;
}

function normalizeCellValue(val: unknown): NormalizedValue {
  if (isMissing(val)) return null;
  if (val instanceof Date) {
    return val.toISOString().split('T')[0];
  }
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    return val.trim();
  }
  return String(val);
}

function tryParseNumber(val: NormalizedValue): number | null {
  if (val === null || typeof val === 'boolean') return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const trimmed = val.trim();
  if (!trimmed) return null;
  // Strip common currency symbols, commas, and trailing percent
  const cleaned = trimmed.replace(/^[$€£¥]/, '').replace(/,/g, '').replace(/%$/, '');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function tryParseDate(val: NormalizedValue): number | null {
  if (val === null || typeof val === 'boolean' || typeof val === 'number') return null;
  const trimmed = val.trim();
  // Avoid matching plain integers or short numeric strings as dates
  if (/^[+-]?\d+(\.\d+)?$/.test(trimmed)) return null;
  if (trimmed.length < 6) return null;

  // Check common date patterns
  const hasDateSeparators =
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(trimmed) ||
    /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/.test(trimmed) ||
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed);

  if (!hasDateSeparators) return null;
  const timestamp = Date.parse(trimmed);
  return Number.isNaN(timestamp) ? null : timestamp;
}

function isBooleanToken(val: NormalizedValue): boolean {
  if (typeof val === 'boolean') return true;
  if (typeof val === 'number') return val === 0 || val === 1;
  if (typeof val === 'string') {
    const lower = val.trim().toLowerCase();
    return ['true', 'false', 'yes', 'no', 'y', 'n', '0', '1'].includes(lower);
  }
  return false;
}

function inferColumnType(
  colName: string,
  nonMissingValues: NormalizedValue[],
): {
  inferredType: InferredColumnType;
  numericValues: number[];
  dateTimestamps: number[];
} {
  if (nonMissingValues.length === 0) {
    return { inferredType: 'Categorical', numericValues: [], dateTimestamps: [] };
  }

  const total = nonMissingValues.length;
  const uniqueStrings = new Set(nonMissingValues.map((v) => String(v).toLowerCase()));

  // 1. Check Boolean
  const allBoolTokens = nonMissingValues.every(isBooleanToken);
  const hasExplicitBoolWords = nonMissingValues.some(
    (v) =>
      typeof v === 'boolean' ||
      (typeof v === 'string' && ['true', 'false', 'yes', 'no'].includes(v.trim().toLowerCase())),
  );
  if (
    allBoolTokens &&
    uniqueStrings.size <= 2 &&
    (hasExplicitBoolWords ||
      (total >= 10 && uniqueStrings.size === 2))
  ) {
    return { inferredType: 'Boolean', numericValues: [], dateTimestamps: [] };
  }

  // 2. Check Date/Time
  const dateTimestamps: number[] = [];
  for (const v of nonMissingValues) {
    const ts = tryParseDate(v);
    if (ts !== null) dateTimestamps.push(ts);
  }
  if (dateTimestamps.length / total >= 0.85) {
    return { inferredType: 'Date/Time', numericValues: [], dateTimestamps };
  }

  // 3. Check Numeric
  const numericValues: number[] = [];
  for (const v of nonMissingValues) {
    const num = tryParseNumber(v);
    if (num !== null) numericValues.push(num);
  }
  // Avoid treating pure ID strings with leading zeros (like "00123") as numeric unless column isn't an ID
  const hasLeadingZeros = nonMissingValues.some(
    (v) => typeof v === 'string' && /^0\d+/.test(v.trim()),
  );
  const lowerName = colName.toLowerCase();
  const isLikelyIdName =
    lowerName === 'id' ||
    lowerName.endsWith('_id') ||
    lowerName.endsWith('id') && lowerName.length <= 12 ||
    lowerName.includes('zip') ||
    lowerName.includes('postal');

  if (numericValues.length / total >= 0.85 && !(hasLeadingZeros && isLikelyIdName)) {
    return { inferredType: 'Numeric', numericValues, dateTimestamps: [] };
  }

  // 4. Categorical vs Text/ID
  const distinctCount = new Set(nonMissingValues.map((v) => String(v))).size;
  const uniquenessRatio = distinctCount / total;
  const avgLength =
    nonMissingValues.reduce<number>((acc, v) => acc + String(v).length, 0) / total;

  if (
    (uniquenessRatio >= 0.85 && distinctCount > 15) ||
    avgLength > 42 ||
    (isLikelyIdName && uniquenessRatio > 0.5)
  ) {
    return { inferredType: 'Text/ID', numericValues: [], dateTimestamps: [] };
  }

  return { inferredType: 'Categorical', numericValues: [], dateTimestamps: [] };
}

function computeNumericStats(values: number[]): NumericStats | undefined {
  if (values.length === 0) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const min = sorted[0];
  const max = sorted[n - 1];
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const mid = Math.floor(n / 2);
  const median = n % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  const variance = sorted.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  return {
    min: Number(min.toFixed(4)),
    max: Number(max.toFixed(4)),
    mean: Number(mean.toFixed(4)),
    median: Number(median.toFixed(4)),
    stdDev: Number(stdDev.toFixed(4)),
  };
}

function computeDateStats(timestamps: number[]): DateStats | undefined {
  if (timestamps.length === 0) return undefined;
  const minTs = Math.min(...timestamps);
  const maxTs = Math.max(...timestamps);
  const minDate = new Date(minTs).toISOString().split('T')[0];
  const maxDate = new Date(maxTs).toISOString().split('T')[0];
  const spanDays = Math.round((maxTs - minTs) / (1000 * 60 * 60 * 24));
  return { minDate, maxDate, spanDays };
}

function computeTopValues(nonMissingValues: NormalizedValue[]): TopValueItem[] {
  const counts = new Map<string, number>();
  for (const v of nonMissingValues) {
    const key = String(v);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const total = nonMissingValues.length || 1;
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([value, count]) => ({
      value,
      count,
      pct: Number(((count / total) * 100).toFixed(1)),
    }));
}

export function profileTabularRows(
  rawRows: RawRow[],
  options: { fileName: string; fileSizeBytes?: number; sourceLabel: string },
): DatasetProfile {
  if (!rawRows || rawRows.length === 0) {
    throw new Error('The selected file contains no data rows.');
  }

  // Collect ordered union of headers
  const headerSet = new Set<string>();
  for (const row of rawRows) {
    for (const key of Object.keys(row)) {
      const cleanKey = key.trim();
      if (cleanKey) headerSet.add(cleanKey);
    }
  }

  const headers = Array.from(headerSet);
  if (headers.length === 0) {
    throw new Error('Could not detect any valid column headers in the dataset.');
  }

  // Normalize rows and count duplicates + complete rows
  const normalizedRows: Record<string, NormalizedValue>[] = [];
  const seenRowHashes = new Set<string>();
  let duplicateRowCount = 0;
  let completeRowCount = 0;
  let totalMissingCells = 0;

  for (const rawRow of rawRows) {
    const normalizedRow: Record<string, NormalizedValue> = {};
    let rowHasMissing = false;

    for (const h of headers) {
      // Find matching key (trimmed or exact)
      const val = h in rawRow ? rawRow[h] : rawRow[Object.keys(rawRow).find((k) => k.trim() === h) ?? ''];
      const norm = normalizeCellValue(val);
      normalizedRow[h] = norm;
      if (norm === null) {
        rowHasMissing = true;
        totalMissingCells++;
      }
    }

    if (!rowHasMissing) {
      completeRowCount++;
    }

    const hash = JSON.stringify(headers.map((h) => normalizedRow[h]));
    if (seenRowHashes.has(hash)) {
      duplicateRowCount++;
    } else {
      seenRowHashes.add(hash);
    }

    normalizedRows.push(normalizedRow);
  }

  const rowCount = normalizedRows.length;
  const columnCount = headers.length;
  const totalCells = rowCount * columnCount;
  const overallCompletenessPct =
    totalCells > 0 ? Number((((totalCells - totalMissingCells) / totalCells) * 100).toFixed(1)) : 100;

  const columns: ColumnProfile[] = headers.map((colName) => {
    const nonMissingValues: NormalizedValue[] = [];
    let missingCount = 0;

    for (const row of normalizedRows) {
      const val = row[colName];
      if (val === null) {
        missingCount++;
      } else {
        nonMissingValues.push(val);
      }
    }

    const missingPct = Number(((missingCount / rowCount) * 100).toFixed(1));
    const uniqueCount = new Set(nonMissingValues.map((v) => String(v))).size;
    const { inferredType, numericValues, dateTimestamps } = inferColumnType(
      colName,
      nonMissingValues,
    );

    const sampleValues = Array.from(
      new Set(nonMissingValues.slice(0, 20).map((v) => String(v))),
    ).slice(0, 3);

    const profile: ColumnProfile = {
      name: colName,
      inferredType,
      missingCount,
      missingPct,
      uniqueCount,
      nonMissingCount: nonMissingValues.length,
      sampleValues,
    };

    if (inferredType === 'Numeric') {
      profile.numericStats = computeNumericStats(numericValues);
    } else if (inferredType === 'Date/Time') {
      profile.dateStats = computeDateStats(dateTimestamps);
    } else {
      profile.topValues = computeTopValues(nonMissingValues);
    }

    return profile;
  });

  return {
    fileName: options.fileName,
    fileSizeBytes: options.fileSizeBytes,
    sourceLabel: options.sourceLabel,
    rowCount,
    columnCount,
    duplicateRowCount,
    completeRowCount,
    overallCompletenessPct,
    columns,
    previewRows: normalizedRows.slice(0, 10),
    sampleRowsForAI: normalizedRows.slice(0, 15),
  };
}

export async function parseAndProfileFile(file: File): Promise<DatasetProfile> {
  const lowerName = file.name.toLowerCase();

  if (lowerName.endsWith('.csv')) {
    return new Promise((resolve, reject) => {
      Papa.parse<RawRow>(file, {
        header: true,
        skipEmptyLines: 'greedy',
        dynamicTyping: false,
        complete: (results) => {
          if (results.errors && results.errors.length > 0 && results.data.length === 0) {
            reject(new Error(`CSV parsing failed: ${results.errors[0].message}`));
            return;
          }
          try {
            const profile = profileTabularRows(results.data, {
              fileName: file.name,
              fileSizeBytes: file.size,
              sourceLabel: 'Uploaded CSV',
            });
            resolve(profile);
          } catch (err) {
            reject(err);
          }
        },
        error: (err) => {
          reject(new Error(`Could not read CSV file: ${err.message}`));
        },
      });
    });
  }

  if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
    const firstSheetName = workbook.SheetNames.find((name) => {
      const sheet = workbook.Sheets[name];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      return Array.isArray(rows) && rows.length > 1;
    }) ?? workbook.SheetNames[0];

    if (!firstSheetName) {
      throw new Error('The Excel workbook does not contain any readable sheets.');
    }

    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<RawRow>(sheet, { defval: null });

    return profileTabularRows(rows, {
      fileName: file.name,
      fileSizeBytes: file.size,
      sourceLabel: `Uploaded Excel (${firstSheetName})`,
    });
  }

  throw new Error('Unsupported file format. Please upload a .csv, .xlsx, or .xls file.');
}
