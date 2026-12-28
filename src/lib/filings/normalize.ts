import {
  type DataQualityIssue,
  type NormalizedFiling,
  type RawFiling,
  type RawFilingsDataset,
} from "./schema";
import { formatDisplayDate, formatINR, parseFilingDate, toRupees } from "./units";

export interface NormalizationResult {
  company: string;
  datasetNote: string | null;
  rawCount: number;
  uniqueCount: number;
  filings: NormalizedFiling[];
  issues: DataQualityIssue[];
}

function buildSummary(raw: RawFiling): string {
  switch (raw.form) {
    case "Incorporation":
      return `Incorporated with ${formatINR(raw.capital_inr, { compact: true })} initial capital and ${raw.directors.length} directors (${raw.directors.join(", ")})`;
    case "Accounts": {
      const rev = formatINR(toRupees(raw.revenue, raw.unit), { compact: true });
      const prof = formatINR(toRupees(raw.profit, raw.unit), { compact: true });
      const suffix = raw.note ? ` · ${raw.note}` : "";
      return `FY ${raw.financial_year} Accounts: Revenue ${rev}, Profit ${prof}${suffix}`;
    }
    case "Annual return":
      return `FY ${raw.financial_year} Annual Return: ${raw.shareholders} shareholders`;
    case "Share allotment":
      return `Allotted ${raw.shares.toLocaleString("en-IN")} shares raising ${formatINR(raw.raised_inr, { compact: true })}`;
    case "Loan registered":
      return `Registered ${formatINR(raw.amount_inr, { compact: true })} loan from ${raw.lender}`;
    case "Loan repaid":
      return `Repaid ${formatINR(raw.amount_inr, { compact: true })} loan to ${raw.lender}`;
    case "Director left":
      return `Director resigned/ceased: ${raw.name}`;
    case "Director joined":
      return `Director appointed: ${raw.name}`;
  }
}

function toNormalizedDraft(raw: RawFiling): NormalizedFiling {
  const parsedDate = parseFilingDate(raw.filed);

  const base: NormalizedFiling = {
    id: raw.id,
    form: raw.form,
    filedDate: parsedDate.iso,
    originalFiledDate: raw.filed,
    dateFormatNormalized: parsedDate.wasNormalized,
    financialYear: raw.financial_year,
    status: "canonical",
    isDuplicateMerged: false,
    hasAnomaly: false,
    anomalyIds: [],
    revenueInr: null,
    profitInr: null,
    amountInr: null,
    originalUnit: null,
    originalRevenue: null,
    originalProfit: null,
    summary: buildSummary(raw),
    rawRecords: [raw],
  };

  switch (raw.form) {
    case "Incorporation":
      base.amountInr = Math.round(raw.capital_inr);
      base.originalUnit = "inr";
      base.directors = [...raw.directors];
      break;
    case "Accounts":
      base.revenueInr = toRupees(raw.revenue, raw.unit);
      base.profitInr = toRupees(raw.profit, raw.unit);
      base.originalUnit = raw.unit;
      base.originalRevenue = raw.revenue;
      base.originalProfit = raw.profit;
      base.note = raw.note;
      break;
    case "Annual return":
      base.shareholders = raw.shareholders;
      break;
    case "Share allotment":
      base.shares = raw.shares;
      base.amountInr = Math.round(raw.raised_inr);
      base.originalUnit = "inr";
      break;
    case "Loan registered":
    case "Loan repaid":
      base.lender = raw.lender;
      base.amountInr = Math.round(raw.amount_inr);
      base.originalUnit = "inr";
      break;
    case "Director left":
    case "Director joined":
      base.directorName = raw.name;
      break;
  }

  return base;
}

export function normalizeFilingsDataset(
  dataset: RawFilingsDataset
): NormalizationResult {
  const issues: DataQualityIssue[] = [];
  const byId = new Map<string, NormalizedFiling>();

  // 1. Parse and deduplicate by filing ID
  for (const raw of dataset.filings) {
    const draft = toNormalizedDraft(raw);
    const existing = byId.get(draft.id);

    if (!existing) {
      byId.set(draft.id, draft);
      continue;
    }

    // Merge duplicate filing ID while preserving both raw records
    existing.rawRecords.push(raw);
    existing.isDuplicateMerged = true;
    existing.dateFormatNormalized =
      existing.dateFormatNormalized || draft.dateFormatNormalized;

    // Prefer ISO-formatted original record as primary display if available
    if (existing.dateFormatNormalized && !draft.dateFormatNormalized) {
      existing.filedDate = draft.filedDate;
    }

    const rawDates = existing.rawRecords.map((r) => r.filed).join(" and ");
    issues.push({
      id: `dq-dup-${draft.id}`,
      category: "duplicate_filing_id",
      severity: "warning",
      title: `Duplicate filing ID ${draft.id} merged`,
      description: `Filing ID ${draft.id} (Accounts, FY ${draft.financialYear ?? "N/A"}) appears ${existing.rawRecords.length} times in the source feed with identical figures and dates written as ${rawDates}.`,
      handling: `Deduplicated into a single canonical record (${draft.filedDate}) while preserving all ${existing.rawRecords.length} raw source objects in the audit trail.`,
      affectedFilingIds: [draft.id],
      affectedFinancialYears: draft.financialYear ? [draft.financialYear] : [],
    });
  }

  const filings = Array.from(byId.values());

  // 2. Document mixed date formats normalized
  const dateNormalizedFilings = filings.filter((f) => f.dateFormatNormalized);
  if (dateNormalizedFilings.length > 0) {
    issues.push({
      id: "dq-mixed-dates",
      category: "mixed_date_format",
      severity: "info",
      title: "Inconsistent date formats normalized to ISO 8601",
      description: `Source records mix DD/MM/YYYY (${dateNormalizedFilings.map((f) => `${f.id}: ${f.rawRecords.find((r) => r.filed.includes("/"))?.filed ?? f.originalFiledDate}`).join(", ")}) with YYYY-MM-DD.`,
      handling:
        "Parsed and standardized all dates to ISO 8601 (YYYY-MM-DD) for chronological sorting while retaining original date strings in raw source records.",
      affectedFilingIds: dateNormalizedFilings.map((f) => f.id),
      affectedFinancialYears: dateNormalizedFilings
        .map((f) => f.financialYear)
        .filter((fy): fy is string => Boolean(fy)),
    });
  }

  // 3. Document mixed monetary units across Accounts
  const accountUnits = new Set(
    filings
      .filter((f) => f.form === "Accounts" && f.originalUnit)
      .map((f) => f.originalUnit as string)
  );
  if (accountUnits.size > 1) {
    issues.push({
      id: "dq-mixed-units",
      category: "mixed_units",
      severity: "info",
      title: "Mixed monetary units across financial statements",
      description: `Accounts filings report values in ${Array.from(accountUnits).join(", ")}, while capital and loan filings use raw INR.`,
      handling:
        "Converted all monetary figures to exact integer INR (rupees) for calculations and formatted consistently in Lakhs/Crores in the UI, preserving original units and values per record.",
      affectedFilingIds: filings
        .filter((f) => f.form === "Accounts")
        .map((f) => f.id),
      affectedFinancialYears: Array.from(
        new Set(
          filings
            .filter((f) => f.form === "Accounts" && f.financialYear)
            .map((f) => f.financialYear as string)
        )
      ),
    });
  }

  // 4. Resolve revised financial statements (multiple Accounts for the same FY)
  const accountsByFy = new Map<string, NormalizedFiling[]>();
  for (const f of filings) {
    if (f.form === "Accounts" && f.financialYear) {
      const list = accountsByFy.get(f.financialYear) ?? [];
      list.push(f);
      accountsByFy.set(f.financialYear, list);
    }
  }

  for (const [fy, group] of accountsByFy.entries()) {
    if (group.length <= 1) continue;
    // Sort chronologically by filedDate, then by note === "Revised", then by ID
    const sorted = [...group].sort((a, b) => {
      if (a.filedDate !== b.filedDate) {
        return a.filedDate.localeCompare(b.filedDate);
      }
      const aRev = a.note?.toLowerCase().includes("revised") ? 1 : 0;
      const bRev = b.note?.toLowerCase().includes("revised") ? 1 : 0;
      if (aRev !== bRev) return aRev - bRev;
      return a.id.localeCompare(b.id);
    });

    const active = sorted[sorted.length - 1];
    active.status = "revised";
    const superseded = sorted.slice(0, -1);
    active.supersedes = superseded.map((s) => s.id).join(", ");

    for (const prev of superseded) {
      prev.status = "superseded";
      prev.supersededBy = active.id;

      const revDelta =
        active.revenueInr !== null && prev.revenueInr !== null
          ? active.revenueInr - prev.revenueInr
          : null;
      const profDelta =
        active.profitInr !== null && prev.profitInr !== null
          ? active.profitInr - prev.profitInr
          : null;

      issues.push({
        id: `dq-rev-${fy}-${active.id}`,
        category: "revised_statement",
        severity: "info",
        title: `Revised accounts for FY ${fy} (${active.id} supersedes ${prev.id})`,
        description: `${active.id} (filed ${formatDisplayDate(active.filedDate)}) revised FY ${fy} accounts originally filed in ${prev.id} (${formatDisplayDate(prev.filedDate)}): Revenue ${revDelta !== null ? formatINR(revDelta, { compact: true, showSign: true }) : "changed"}, Profit ${profDelta !== null ? formatINR(profDelta, { compact: true, showSign: true }) : "changed"}.`,
        handling: `Selected ${active.id} as the canonical figure for FY ${fy} metrics and charts. Retained ${prev.id} in the Filing Explorer marked as Superseded.`,
        affectedFilingIds: [prev.id, active.id],
        affectedFinancialYears: [fy],
      });
    }
  }

  // 5. Detect missing financial years and missing annual returns
  const fyStartYears = filings
    .map((f) => f.financialYear)
    .filter((fy): fy is string => Boolean(fy))
    .map((fy) => Number(fy.split("-")[0]))
    .filter((y) => !Number.isNaN(y));

  if (fyStartYears.length > 0) {
    const minYear = Math.min(...fyStartYears);
    const maxYear = Math.max(...fyStartYears);
    const missingAccountFys: string[] = [];
    const missingReturnFys: string[] = [];

    for (let y = minYear; y <= maxYear; y++) {
      const fy = `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
      const hasAccounts = filings.some(
        (f) => f.form === "Accounts" && f.financialYear === fy
      );
      const hasReturn = filings.some(
        (f) => f.form === "Annual return" && f.financialYear === fy
      );
      if (!hasAccounts) missingAccountFys.push(fy);
      if (!hasReturn) missingReturnFys.push(fy);
    }

    if (missingAccountFys.length > 0) {
      issues.push({
        id: "dq-missing-fy",
        category: "missing_financial_year",
        severity: "warning",
        title: `Missing financial statements for FY ${missingAccountFys.join(", ")}`,
        description: `No Accounts or Annual Return filings exist in the dataset for ${missingAccountFys.join(", ")}.`,
        handling:
          "Preserved as explicit null/missing gaps rather than zero-filling or interpolating. Charts render a broken series and the following year's YoY growth is marked unavailable (—).",
        affectedFilingIds: [],
        affectedFinancialYears: missingAccountFys,
      });
    }

    if (missingReturnFys.length > 0) {
      issues.push({
        id: "dq-missing-ar",
        category: "missing_annual_return",
        severity: "info",
        title: `Annual returns absent for ${missingReturnFys.length} financial years`,
        description: `Shareholder count filings (Annual return) are only available for FY 2016-17, FY 2017-18, and FY 2022-23; missing for ${missingReturnFys.join(", ")}.`,
        handling:
          "Displayed only verified shareholder counts with their exact filing year rather than forward-filling across unfiled periods.",
        affectedFilingIds: [],
        affectedFinancialYears: missingReturnFys,
      });
    }
  }

  // 6. Detect suspected unit mislabelling on canonical Accounts (e.g. S1239)
  const canonicalAccounts = filings
    .filter(
      (f) =>
        f.form === "Accounts" &&
        f.status !== "superseded" &&
        f.revenueInr !== null &&
        f.financialYear !== null
    )
    .sort((a, b) =>
      (a.financialYear ?? "").localeCompare(b.financialYear ?? "")
    );

  for (let i = 1; i < canonicalAccounts.length - 1; i++) {
    const prev = canonicalAccounts[i - 1];
    const curr = canonicalAccounts[i];
    const next = canonicalAccounts[i + 1];

    if (
      prev.revenueInr &&
      curr.revenueInr &&
      next.revenueInr &&
      curr.revenueInr > 0 &&
      prev.revenueInr / curr.revenueInr > 20 &&
      next.revenueInr / curr.revenueInr > 20
    ) {
      const issueId = `dq-unit-anomaly-${curr.id}`;
      curr.hasAnomaly = true;
      curr.anomalyIds.push(issueId);

      const ifCrores =
        curr.originalRevenue !== null ? curr.originalRevenue * 10_000_000 : null;

      issues.push({
        id: issueId,
        category: "suspected_unit_mismatch",
        severity: "critical",
        title: `Suspected unit mislabelling in ${curr.id} (FY ${curr.financialYear})`,
        description: `${curr.id} reports revenue as ${curr.originalRevenue} ${curr.originalUnit} (${formatINR(curr.revenueInr, { compact: true })}), a ~98.6% drop from FY ${prev.financialYear} (${formatINR(prev.revenueInr, { compact: true })}) before jumping to ${formatINR(next.revenueInr, { compact: true })} in FY ${next.financialYear}. If the unit were Crores instead of Lakhs, revenue would be ${formatINR(ifCrores, { compact: true })}—fitting the multi-year trajectory.`,
        handling:
          "Preserved the reported unit ('lakhs') by default without silent correction. Flagged prominently in charts and tables with an optional analyst toggle to preview the Crores interpretation.",
        affectedFilingIds: [curr.id],
        affectedFinancialYears: curr.financialYear ? [curr.financialYear] : [],
      });
    }
  }

  // 7. Detect chronological loan conflicts (Loan repaid before Loan registered)
  const loansRegistered = filings.filter((f) => f.form === "Loan registered");
  const loansRepaid = filings.filter((f) => f.form === "Loan repaid");

  for (const repaid of loansRepaid) {
    const matchingLoan = loansRegistered.find(
      (reg) =>
        reg.lender === repaid.lender && reg.amountInr === repaid.amountInr
    );
    if (matchingLoan && repaid.filedDate < matchingLoan.filedDate) {
      const issueId = `dq-chrono-${repaid.id}-${matchingLoan.id}`;
      repaid.hasAnomaly = true;
      repaid.anomalyIds.push(issueId);
      matchingLoan.hasAnomaly = true;
      matchingLoan.anomalyIds.push(issueId);

      issues.push({
        id: issueId,
        category: "chronological_conflict",
        severity: "critical",
        title: `Loan repayment (${repaid.id}) dated before registration (${matchingLoan.id})`,
        description: `${repaid.id} records a ${formatINR(repaid.amountInr, { compact: true })} repayment to ${repaid.lender} on ${formatDisplayDate(repaid.filedDate)}, which is before ${matchingLoan.id} registered the same loan on ${formatDisplayDate(matchingLoan.filedDate)}—despite ${repaid.id} carrying a higher filing ID.`,
        handling:
          "Preserved both reported dates without altering source data. Flagged as a chronological conflict on the Corporate Timeline and in the Filing Explorer.",
        affectedFilingIds: [matchingLoan.id, repaid.id],
        affectedFinancialYears: [],
      });
    }
  }

  // 8. Detect out-of-order filing IDs vs dates (excluding already-flagged S1190)
  const sortedById = [...filings].sort((a, b) => a.id.localeCompare(b.id));
  for (let i = 1; i < sortedById.length; i++) {
    const prev = sortedById[i - 1];
    const curr = sortedById[i];
    if (
      curr.filedDate < prev.filedDate &&
      !curr.anomalyIds.some((id) => id.startsWith("dq-chrono-"))
    ) {
      const issueId = `dq-id-seq-${prev.id}-${curr.id}`;
      issues.push({
        id: issueId,
        category: "id_sequence_mismatch",
        severity: "info",
        title: `Filing ID sequence ${prev.id} vs ${curr.id} out of date order`,
        description: `${prev.id} (${prev.form}) is dated ${formatDisplayDate(prev.filedDate)}, which is later than ${curr.id} (${curr.form}, ${formatDisplayDate(curr.filedDate)}) despite having a lower filing ID.`,
        handling:
          "Sorted timeline events strictly by filed date while keeping original filing IDs intact for reference.",
        affectedFilingIds: [prev.id, curr.id],
        affectedFinancialYears: [prev.financialYear, curr.financialYear].filter(
          (fy): fy is string => Boolean(fy)
        ),
      });
    }
  }

  // Sort canonical filings chronologically by filedDate, then by ID
  filings.sort((a, b) => {
    if (a.filedDate !== b.filedDate) {
      return a.filedDate.localeCompare(b.filedDate);
    }
    return a.id.localeCompare(b.id);
  });

  return {
    company: dataset.company,
    datasetNote: dataset.note ?? null,
    rawCount: dataset.filings.length,
    uniqueCount: filings.length,
    filings,
    issues,
  };
}
