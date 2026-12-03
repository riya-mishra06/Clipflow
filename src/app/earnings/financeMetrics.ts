/**
 * Pure monetary & financial calculation utilities using integer minor units
 * to avoid floating-point drift (e.g. 0.10 + 0.20 === 0.30).
 * Never emits NaN or Infinity; preserves valid negative results.
 */

import {
  getCurrencyDecimals,
  type SubscriptionCycle,
  type ManualPaymentRecord,
} from './financeConstants';

export function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

export function toMinorUnits(amount: number, currency = 'USD'): number {
  const factor = 10 ** getCurrencyDecimals(currency);
  return Math.round(amount * factor);
}

export function fromMinorUnits(minor: number, currency = 'USD'): number {
  const factor = 10 ** getCurrencyDecimals(currency);
  return minor / factor;
}

export function addMoney(a: number, b: number, currency = 'USD'): number {
  return fromMinorUnits(toMinorUnits(a, currency) + toMinorUnits(b, currency), currency);
}

export function subtractMoney(a: number, b: number, currency = 'USD'): number {
  return fromMinorUnits(toMinorUnits(a, currency) - toMinorUnits(b, currency), currency);
}

export function sumMoney(values: number[], currency = 'USD'): number {
  const totalMinor = values.reduce((acc, v) => acc + (isFiniteNum(v) ? toMinorUnits(v, currency) : 0), 0);
  return fromMinorUnits(totalMinor, currency);
}

/**
 * Net Income = Gross Income - Fees.
 * Missing fees returns null unless feesConfirmedZero is true.
 */
export function calcNetIncome(
  gross: number | null | undefined,
  fees: number | null | undefined,
  feesConfirmedZero = false,
  currency = 'USD',
): number | null {
  if (!isFiniteNum(gross)) return null;
  if (fees == null) {
    return feesConfirmedZero ? gross : null;
  }
  if (!isFiniteNum(fees) || fees < 0) return null;
  return subtractMoney(gross, fees, currency);
}

/**
 * Net Profit = Recorded Net Income - Recorded Expenses.
 * Missing expenses or missing income returns null (never treats missing as 0).
 */
export function calcNetProfit(
  netIncome: number | null | undefined,
  expenses: number | null | undefined,
  currency = 'USD',
): number | null {
  if (!isFiniteNum(netIncome) || !isFiniteNum(expenses)) return null;
  return subtractMoney(netIncome, expenses, currency);
}

export function calcProfitMargin(
  profit: number | null | undefined,
  netIncome: number | null | undefined,
): number | null {
  if (!isFiniteNum(profit) || !isFiniteNum(netIncome) || netIncome === 0) return null;
  return (profit / netIncome) * 100;
}

export function calcRoiPercent(
  profit: number | null | undefined,
  expenses: number | null | undefined,
): number | null {
  if (!isFiniteNum(profit) || !isFiniteNum(expenses) || expenses <= 0) return null;
  return (profit / expenses) * 100;
}

export function calcBudgetUtilization(
  spent: number | null | undefined,
  allocated: number | null | undefined,
): number | null {
  if (!isFiniteNum(spent) || !isFiniteNum(allocated) || allocated <= 0) return null;
  return (spent / allocated) * 100;
}

export function calcRemainingBudget(
  allocated: number | null | undefined,
  spent: number | null | undefined,
  currency = 'USD',
): number | null {
  if (!isFiniteNum(allocated) || !isFiniteNum(spent)) return null;
  return subtractMoney(allocated, spent, currency);
}

export function calcGoalProgress(
  recorded: number | null | undefined,
  target: number | null | undefined,
): number | null {
  if (!isFiniteNum(recorded) || !isFiniteNum(target) || target <= 0) return null;
  return (recorded / target) * 100;
}

/**
 * Outstanding = Expected - Net Settled Payments.
 * Refunds reduce settled amount; corrections adjust by signed delta.
 */
export function calcNetSettledPayments(
  payments: ManualPaymentRecord[],
  currency = 'USD',
): number {
  let minor = 0;
  for (const p of payments) {
    if (!isFiniteNum(p.amount)) continue;
    const m = toMinorUnits(p.amount, currency);
    if (p.settlementType === 'refund') {
      minor -= Math.abs(m);
    } else {
      minor += m;
    }
  }
  return fromMinorUnits(minor, currency);
}

export function calcOutstandingPayment(
  expected: number | null | undefined,
  payments: ManualPaymentRecord[],
  currency = 'USD',
): number | null {
  if (!isFiniteNum(expected)) return null;
  const settled = calcNetSettledPayments(payments, currency);
  return subtractMoney(expected, settled, currency);
}

export function normalizeSubscriptionMonthly(
  amount: number,
  cycle: SubscriptionCycle,
  customDays = 30,
  currency = 'USD',
): number | null {
  if (!isFiniteNum(amount) || amount < 0) return null;
  switch (cycle) {
    case 'Weekly':
      return fromMinorUnits(Math.round((toMinorUnits(amount, currency) * 52) / 12), currency);
    case 'Monthly':
      return amount;
    case 'Quarterly':
      return fromMinorUnits(Math.round(toMinorUnits(amount, currency) / 3), currency);
    case 'Annual':
      return fromMinorUnits(Math.round(toMinorUnits(amount, currency) / 12), currency);
    case 'Custom': {
      const days = customDays > 0 ? customDays : 30;
      return fromMinorUnits(Math.round((toMinorUnits(amount, currency) * 30.4375) / days), currency);
    }
  }
}

export function normalizeSubscriptionAnnual(
  amount: number,
  cycle: SubscriptionCycle,
  customDays = 30,
  currency = 'USD',
): number | null {
  if (!isFiniteNum(amount) || amount < 0) return null;
  switch (cycle) {
    case 'Weekly':
      return fromMinorUnits(toMinorUnits(amount, currency) * 52, currency);
    case 'Monthly':
      return fromMinorUnits(toMinorUnits(amount, currency) * 12, currency);
    case 'Quarterly':
      return fromMinorUnits(toMinorUnits(amount, currency) * 4, currency);
    case 'Annual':
      return amount;
    case 'Custom': {
      const days = customDays > 0 ? customDays : 30;
      return fromMinorUnits(Math.round((toMinorUnits(amount, currency) * 365.25) / days), currency);
    }
  }
}

/**
 * Advances YYYY-MM-DD by billing cycle, clamping month-end & leap-year dates safely.
 */
export function advanceRenewalDate(
  dateStr: string,
  cycle: SubscriptionCycle,
  customDays = 30,
): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const y = Number(match[1]);
  const m = Number(match[2]) - 1;
  const d = Number(match[3]);

  if (cycle === 'Weekly') {
    const next = new Date(Date.UTC(y, m, d + 7));
    return next.toISOString().slice(0, 10);
  }
  if (cycle === 'Custom') {
    const next = new Date(Date.UTC(y, m, d + (customDays > 0 ? customDays : 30)));
    return next.toISOString().slice(0, 10);
  }

  const addMonths = cycle === 'Monthly' ? 1 : cycle === 'Quarterly' ? 3 : 12;
  const targetYear = y + Math.floor((m + addMonths) / 12);
  const targetMonth = (m + addMonths) % 12;
  const lastDayOfTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, lastDayOfTargetMonth);
  return new Date(Date.UTC(targetYear, targetMonth, clampedDay)).toISOString().slice(0, 10);
}

/**
 * RFC-4180 CSV parser supporting quoted fields, embedded commas, escaped quotes (""),
 * and embedded newlines inside quotes.
 */
export function parseCsvRfc4180(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, \t, \r), including leading whitespace/control chars.
 */
export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  if (raw == null) return '';
  const str = String(raw);
  const strippedLeading = str.replace(/^[\s\u0000-\u001F]+/, '');
  const dangerous = /^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(strippedLeading);
  const safe = dangerous ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
