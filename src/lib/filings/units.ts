import type { MonetaryUnit } from "./schema";

const UNIT_MULTIPLIERS: Record<MonetaryUnit, number> = {
  rupees: 1,
  lakhs: 100_000,
  crores: 10_000_000,
};

/**
 * Converts a reported monetary figure and unit into exact integer INR (rupees).
 */
export function toRupees(value: number, unit: MonetaryUnit): number {
  return Math.round(value * UNIT_MULTIPLIERS[unit]);
}

/**
 * Parses either ISO (YYYY-MM-DD) or DD/MM/YYYY into a validated ISO YYYY-MM-DD string.
 */
export function parseFilingDate(raw: string): {
  iso: string;
  originalFormat: "iso" | "dmy";
  wasNormalized: boolean;
} {
  const trimmed = raw.trim();

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    assertValidCalendarDate(Number(y), Number(m), Number(d), raw);
    return { iso: trimmed, originalFormat: "iso", wasNormalized: false };
  }

  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    assertValidCalendarDate(Number(y), Number(m), Number(d), raw);
    return {
      iso: `${y}-${m}-${d}`,
      originalFormat: "dmy",
      wasNormalized: true,
    };
  }

  throw new Error(`Unsupported filing date format: "${raw}"`);
}

function assertValidCalendarDate(
  year: number,
  month: number,
  day: number,
  raw: string
): void {
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`Invalid calendar date: "${raw}"`);
  }
}

/**
 * Formats an exact INR amount using Indian numbering (₹1,12,46,000) or compact
 * Indian units (₹11.25 Cr, ₹96.40 L). Returns "—" for null/missing values.
 */
export function formatINR(
  amountInr: number | null | undefined,
  options: { compact?: boolean; decimals?: number; showSign?: boolean } = {}
): string {
  if (amountInr === null || amountInr === undefined || Number.isNaN(amountInr)) {
    return "—";
  }

  const { compact = false, decimals = 2, showSign = false } = options;
  const isNegative = amountInr < 0;
  const abs = Math.abs(amountInr);
  const sign = isNegative ? "-" : showSign && amountInr > 0 ? "+" : "";

  if (compact) {
    if (abs >= 10_000_000) {
      return `${sign}₹${(abs / 10_000_000).toFixed(decimals)} Cr`;
    }
    if (abs >= 100_000) {
      return `${sign}₹${(abs / 100_000).toFixed(decimals)} L`;
    }
    if (abs >= 1_000) {
      return `${sign}₹${(abs / 1_000).toFixed(decimals === 0 ? 0 : 1)} K`;
    }
  }

  const formatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.round(abs));

  return `${sign}₹${formatted}`;
}

export function formatPercent(
  value: number | null | undefined,
  options: { decimals?: number; showSign?: boolean } = {}
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "—";
  }
  const { decimals = 1, showSign = false } = options;
  const sign = showSign && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(decimals)}%`;
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatDisplayDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const [, y, m, d] = match;
  const monthIdx = Number(m) - 1;
  return `${Number(d)} ${MONTH_NAMES[monthIdx] ?? m} ${y}`;
}
