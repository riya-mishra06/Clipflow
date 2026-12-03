/**
 * Pure, strictly typed metric calculation & CSV/JSON import/export utilities.
 * Returns null ("Not Available") for zero denominators, missing values,
 * non-finite numbers, or incompatible currencies — never NaN or Infinity.
 * Legitimate negative financial/growth results (e.g. -500, -50%, -33.33%, -20%)
 * are preserved accurately.
 */

export function isValidFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

export function engagementRateByViews(
  likes: number | null | undefined,
  comments: number | null | undefined,
  shares: number | null | undefined,
  views: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(views) || views <= 0) return null;
  const l = isValidFiniteNumber(likes) && likes >= 0 ? likes : 0;
  const c = isValidFiniteNumber(comments) && comments >= 0 ? comments : 0;
  const s = isValidFiniteNumber(shares) && shares >= 0 ? shares : 0;
  if (likes == null && comments == null && shares == null) return null;
  return ((l + c + s) / views) * 100;
}

export function engagementRateByFollowers(
  totalInteractions: number | null | undefined,
  followers: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(followers) || followers <= 0) return null;
  if (!isValidFiniteNumber(totalInteractions) || totalInteractions < 0) return null;
  return (totalInteractions / followers) * 100;
}

export function conversionRate(
  conversions: number | null | undefined,
  clicks: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(clicks) || clicks <= 0) return null;
  if (!isValidFiniteNumber(conversions) || conversions < 0) return null;
  return (conversions / clicks) * 100;
}

export function clickThroughRate(
  clicks: number | null | undefined,
  impressions: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(impressions) || impressions <= 0) return null;
  if (!isValidFiniteNumber(clicks) || clicks < 0) return null;
  return (clicks / impressions) * 100;
}

export function netProfit(
  revenue: number | null | undefined,
  expenses: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(revenue) || !isValidFiniteNumber(expenses)) return null;
  return revenue - expenses;
}

export function profitMargin(
  revenue: number | null | undefined,
  expenses: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(revenue) || revenue <= 0 || !isValidFiniteNumber(expenses)) return null;
  return ((revenue - expenses) / revenue) * 100;
}

export function roiPercent(
  revenue: number | null | undefined,
  expenses: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(expenses) || expenses <= 0 || !isValidFiniteNumber(revenue)) return null;
  return ((revenue - expenses) / expenses) * 100;
}

export function revenuePer1kViews(
  revenue: number | null | undefined,
  views: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(views) || views <= 0 || !isValidFiniteNumber(revenue)) return null;
  return (revenue / views) * 1000;
}

export function costPerContentItem(
  expenses: number | null | undefined,
  completedCount: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(completedCount) || completedCount <= 0 || !isValidFiniteNumber(expenses)) {
    return null;
  }
  return expenses / completedCount;
}

export function growthRate(
  currentVal: number | null | undefined,
  previousVal: number | null | undefined,
): number | null {
  if (!isValidFiniteNumber(previousVal) || previousVal <= 0 || !isValidFiniteNumber(currentVal)) {
    return null;
  }
  return ((currentVal - previousVal) / previousVal) * 100;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, embedded commas,
 * escaped quotes (""), and CRLF/LF line breaks.
 */
export function parseCsvText(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

/**
 * Protects untrusted text cells from spreadsheet formula injection
 * (including leading whitespace/control characters before =, +, -, @, tab, CR)
 * while preserving legitimate finite numeric values (including negative numbers).
 */
export function sanitizeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  const str = String(value);
  // Check after stripping leading ASCII control chars & whitespace
  const trimmedLeading = str.replace(/^[\s\u0000-\u001F]+/, '');
  const isFormulaStart = /^[=+\-@\t\r]/.test(trimmedLeading);
  const safe = isFormulaStart ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
