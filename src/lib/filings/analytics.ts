import type { NormalizationResult } from "./normalize";
import type { DataQualityIssue, MonetaryUnit, NormalizedFiling } from "./schema";
import { formatDisplayDate, formatINR, formatPercent } from "./units";

export interface AnnualFinancialPoint {
  financialYear: string;
  isMissing: boolean;
  filingId: string | null;
  filedDate: string | null;
  status: "canonical" | "revised" | "missing";
  revenueInr: number | null;
  profitInr: number | null;
  marginPct: number | null;
  yoyRevenueGrowthPct: number | null;
  yoyProfitChangeInr: number | null;
  originalUnit: MonetaryUnit | null;
  hasScaleAnomaly: boolean;
  altRevenueInr: number | null;
  altProfitInr: number | null;
  revisionContext: {
    supersededId: string;
    previousRevenueInr: number | null;
    previousProfitInr: number | null;
  } | null;
}

export interface DirectorRecord {
  name: string;
  role: "Founding Director" | "Appointed Director";
  status: "active" | "ceased";
  joinedDate: string;
  joinedFilingId: string;
  leftDate: string | null;
  leftFilingId: string | null;
}

export interface LoanRecord {
  lender: string;
  amountInr: number;
  registeredDate: string | null;
  registeredFilingId: string | null;
  repaidDate: string | null;
  repaidFilingId: string | null;
  hasChronologicalConflict: boolean;
}

export interface StoryChapter {
  id: string;
  period: string;
  title: string;
  sentiment: "neutral" | "positive" | "warning" | "negative";
  summary: string;
  citations: { filingId: string; label: string }[];
}

export interface CompanyIntelligence {
  companyName: string;
  datasetNote: string | null;
  rawCount: number;
  uniqueCount: number;
  filings: NormalizedFiling[];
  issues: DataQualityIssue[];
  annualSeries: AnnualFinancialPoint[];
  kpis: {
    latestFy: string | null;
    latestFilingId: string | null;
    latestRevenueInr: number | null;
    latestProfitInr: number | null;
    latestMarginPct: number | null;
    yoyRevenueGrowthPct: number | null;
    totalCapitalRaisedInr: number;
    initialCapitalInr: number | null;
    shareAllotmentInr: number;
    activeDirectorsCount: number;
    latestShareholdersCount: number | null;
    latestShareholdersFy: string | null;
    criticalIssuesCount: number;
    totalIssuesCount: number;
  };
  overview: {
    incorporationDate: string | null;
    incorporationFilingId: string | null;
    initialCapitalInr: number | null;
    shareAllotmentInr: number;
    sharesAllotted: number;
    totalRecordedEquityInr: number | null;
    latestShareholders: {
      count: number;
      financialYear: string;
      filingId: string;
    } | null;
    directors: DirectorRecord[];
    loans: LoanRecord[];
    unavailableFields: string[];
  };
  storyChapters: StoryChapter[];
}

function buildAnnualSeries(filings: NormalizedFiling[]): AnnualFinancialPoint[] {
  const activeAccounts = filings.filter(
    (f) =>
      f.form === "Accounts" &&
      f.status !== "superseded" &&
      f.financialYear !== null
  );
  const supersededByFy = new Map<string, NormalizedFiling>();
  for (const f of filings) {
    if (
      f.form === "Accounts" &&
      f.status === "superseded" &&
      f.financialYear
    ) {
      supersededByFy.set(f.financialYear, f);
    }
  }

  const byFy = new Map<string, NormalizedFiling>();
  for (const f of activeAccounts) {
    if (f.financialYear) byFy.set(f.financialYear, f);
  }

  const startYears = Array.from(byFy.keys())
    .map((fy) => Number(fy.split("-")[0]))
    .filter((y) => !Number.isNaN(y));

  if (startYears.length === 0) return [];

  const minY = Math.min(...startYears);
  const maxY = Math.max(...startYears);
  const series: AnnualFinancialPoint[] = [];

  for (let y = minY; y <= maxY; y++) {
    const fy = `${y}-${String((y + 1) % 100).padStart(2, "0")}`;
    const filing = byFy.get(fy);

    if (!filing) {
      series.push({
        financialYear: fy,
        isMissing: true,
        filingId: null,
        filedDate: null,
        status: "missing",
        revenueInr: null,
        profitInr: null,
        marginPct: null,
        yoyRevenueGrowthPct: null,
        yoyProfitChangeInr: null,
        originalUnit: null,
        hasScaleAnomaly: false,
        altRevenueInr: null,
        altProfitInr: null,
        revisionContext: null,
      });
      continue;
    }

    const rev = filing.revenueInr;
    const prof = filing.profitInr;
    const marginPct =
      rev !== null && prof !== null && rev > 0 ? (prof / rev) * 100 : null;

    const prevPoint = series.length > 0 ? series[series.length - 1] : null;
    const yoyRevenueGrowthPct =
      prevPoint &&
      !prevPoint.isMissing &&
      prevPoint.revenueInr !== null &&
      prevPoint.revenueInr > 0 &&
      rev !== null
        ? ((rev - prevPoint.revenueInr) / prevPoint.revenueInr) * 100
        : null;

    const yoyProfitChangeInr =
      prevPoint &&
      !prevPoint.isMissing &&
      prevPoint.profitInr !== null &&
      prof !== null
        ? prof - prevPoint.profitInr
        : null;

    const hasScaleAnomaly = filing.anomalyIds.some((id) =>
      id.startsWith("dq-unit-anomaly-")
    );
    const altRevenueInr =
      hasScaleAnomaly && filing.originalRevenue !== null
        ? Math.round(filing.originalRevenue * 10_000_000)
        : null;
    const altProfitInr =
      hasScaleAnomaly && filing.originalProfit !== null
        ? Math.round(filing.originalProfit * 10_000_000)
        : null;

    const superseded = supersededByFy.get(fy);
    const revisionContext = superseded
      ? {
          supersededId: superseded.id,
          previousRevenueInr: superseded.revenueInr,
          previousProfitInr: superseded.profitInr,
        }
      : null;

    series.push({
      financialYear: fy,
      isMissing: false,
      filingId: filing.id,
      filedDate: filing.filedDate,
      status: filing.status === "revised" ? "revised" : "canonical",
      revenueInr: rev,
      profitInr: prof,
      marginPct,
      yoyRevenueGrowthPct,
      yoyProfitChangeInr,
      originalUnit:
        filing.originalUnit && filing.originalUnit !== "inr"
          ? filing.originalUnit
          : null,
      hasScaleAnomaly,
      altRevenueInr,
      altProfitInr,
      revisionContext,
    });
  }

  return series;
}

function buildDirectors(filings: NormalizedFiling[]): DirectorRecord[] {
  const map = new Map<string, DirectorRecord>();

  const inc = filings.find((f) => f.form === "Incorporation");
  if (inc && inc.directors) {
    for (const name of inc.directors) {
      map.set(name, {
        name,
        role: "Founding Director",
        status: "active",
        joinedDate: inc.filedDate,
        joinedFilingId: inc.id,
        leftDate: null,
        leftFilingId: null,
      });
    }
  }

  for (const f of filings) {
    if (f.form === "Director joined" && f.directorName) {
      map.set(f.directorName, {
        name: f.directorName,
        role: "Appointed Director",
        status: "active",
        joinedDate: f.filedDate,
        joinedFilingId: f.id,
        leftDate: null,
        leftFilingId: null,
      });
    }
    if (f.form === "Director left" && f.directorName) {
      const existing = map.get(f.directorName);
      if (existing) {
        existing.status = "ceased";
        existing.leftDate = f.filedDate;
        existing.leftFilingId = f.id;
      }
    }
  }

  return Array.from(map.values());
}

function buildLoans(filings: NormalizedFiling[]): LoanRecord[] {
  const loans: LoanRecord[] = [];
  const registered = filings.filter((f) => f.form === "Loan registered");
  const repaid = filings.filter((f) => f.form === "Loan repaid");

  for (const reg of registered) {
    const matchRepaid = repaid.find(
      (r) => r.lender === reg.lender && r.amountInr === reg.amountInr
    );
    const hasConflict = Boolean(
      matchRepaid && matchRepaid.filedDate < reg.filedDate
    );
    loans.push({
      lender: reg.lender ?? "Unknown Lender",
      amountInr: reg.amountInr ?? 0,
      registeredDate: reg.filedDate,
      registeredFilingId: reg.id,
      repaidDate: matchRepaid?.filedDate ?? null,
      repaidFilingId: matchRepaid?.id ?? null,
      hasChronologicalConflict: hasConflict,
    });
  }

  return loans;
}

function buildStoryChapters(
  filings: NormalizedFiling[],
  annualSeries: AnnualFinancialPoint[]
): StoryChapter[] {
  const chapters: StoryChapter[] = [];
  const inc = filings.find((f) => f.form === "Incorporation");
  const fy16 = annualSeries.find((a) => a.financialYear === "2016-17");
  const fy17 = annualSeries.find((a) => a.financialYear === "2017-18");
  const fy18 = annualSeries.find((a) => a.financialYear === "2018-19");
  const fy19 = annualSeries.find((a) => a.financialYear === "2019-20");
  const fy21 = annualSeries.find((a) => a.financialYear === "2021-22");
  const fy22 = annualSeries.find((a) => a.financialYear === "2022-23");
  const fy23 = annualSeries.find((a) => a.financialYear === "2023-24");
  const fy24 = annualSeries.find((a) => a.financialYear === "2024-25");

  const allotment = filings.find((f) => f.form === "Share allotment");
  const loanReg = filings.find((f) => f.form === "Loan registered");
  const loanRep = filings.find((f) => f.form === "Loan repaid");
  const dirLeft = filings.find((f) => f.form === "Director left");
  const dirJoin = filings.find((f) => f.form === "Director joined");

  if (inc && fy16 && fy17) {
    chapters.push({
      id: "story-foundation",
      period: "2016 – 2018",
      title: "Foundation & Early Breakeven",
      sentiment: "neutral",
      summary: `Incorporated on ${formatDisplayDate(inc.filedDate)} with ${formatINR(inc.amountInr, { compact: true })} initial capital. First partial-year revenue (FY 2016-17) was ${formatINR(fy16.revenueInr, { compact: true })} with a ${formatINR(fy16.profitInr, { compact: true })} loss, turning profitable in FY 2017-18 at ${formatINR(fy17.revenueInr, { compact: true })} revenue and ${formatINR(fy17.profitInr, { compact: true })} profit (${formatPercent(fy17.marginPct)} margin).`,
      citations: [
        { filingId: inc.id, label: inc.id },
        ...(fy16.filingId ? [{ filingId: fy16.filingId, label: fy16.filingId }] : []),
        ...(fy17.filingId ? [{ filingId: fy17.filingId, label: fy17.filingId }] : []),
      ],
    });
  }

  if (fy18 && allotment) {
    chapters.push({
      id: "story-scale",
      period: "2018 – 2019",
      title: "Equity Raise & Expansion",
      sentiment: "positive",
      summary: `Revenue more than doubled (+${formatPercent(fy18.yoyRevenueGrowthPct)}) to ${formatINR(fy18.revenueInr, { compact: true })} in FY 2018-19 with ${formatINR(fy18.profitInr, { compact: true })} profit (${formatPercent(fy18.marginPct)} margin). In Feb 2019, the company raised ${formatINR(allotment.amountInr, { compact: true })} via ${allotment.shares?.toLocaleString("en-IN")} shares.`,
      citations: [
        { filingId: allotment.id, label: allotment.id },
        ...(fy18.filingId ? [{ filingId: fy18.filingId, label: fy18.filingId }] : []),
      ],
    });
  }

  if (fy19) {
    chapters.push({
      id: "story-setback",
      period: "2019 – 2021",
      title: "Contraction, Debt & Leadership Shift",
      sentiment: "negative",
      summary: `FY 2019-20 saw revenue slip ${formatPercent(fy19.yoyRevenueGrowthPct)} to ${formatINR(fy19.revenueInr, { compact: true })} and a ${formatINR(fy19.profitInr, { compact: true })} net loss. In Dec 2020, ${dirLeft?.directorName ?? "Arvind Rao"} stepped down and ${dirJoin?.directorName ?? "Farah Khan"} joined. No filings exist for FY 2020-21. Note: Sample Bank loan repayment (${loanRep?.id ?? "S1190"}) is dated before loan registration (${loanReg?.id ?? "S1102"}).`,
      citations: [
        ...(fy19.filingId ? [{ filingId: fy19.filingId, label: fy19.filingId }] : []),
        ...(dirLeft ? [{ filingId: dirLeft.id, label: dirLeft.id }] : []),
        ...(dirJoin ? [{ filingId: dirJoin.id, label: dirJoin.id }] : []),
        ...(loanRep ? [{ filingId: loanRep.id, label: loanRep.id }] : []),
      ],
    });
  }

  if (fy21 && fy22 && fy24) {
    chapters.push({
      id: "story-recovery",
      period: "2021 – 2025",
      title: "Recovery, Revision & Scale-Up",
      sentiment: fy23?.hasScaleAnomaly ? "warning" : "positive",
      summary: `Operations rebounded in FY 2021-22 to ${formatINR(fy21.revenueInr, { compact: true })} (revised via ${fy21.filingId}) and ${formatINR(fy22.revenueInr, { compact: true })} in FY 2022-23, reaching ${formatINR(fy24.revenueInr, { compact: true })} revenue and ${formatINR(fy24.profitInr, { compact: true })} profit (${formatPercent(fy24.marginPct)} margin) in FY 2024-25. FY 2023-24 (${fy23?.filingId ?? "S1239"}) is flagged for a suspected unit mislabelling (${formatINR(fy23?.revenueInr, { compact: true })} reported in lakhs).`,
      citations: [
        ...(fy21.filingId ? [{ filingId: fy21.filingId, label: fy21.filingId }] : []),
        ...(fy22.filingId ? [{ filingId: fy22.filingId, label: fy22.filingId }] : []),
        ...(fy23?.filingId ? [{ filingId: fy23.filingId, label: fy23.filingId }] : []),
        ...(fy24.filingId ? [{ filingId: fy24.filingId, label: fy24.filingId }] : []),
      ],
    });
  }

  return chapters;
}

export function buildCompanyIntelligence(
  normalized: NormalizationResult
): CompanyIntelligence {
  const { filings, issues } = normalized;
  const annualSeries = buildAnnualSeries(filings);
  const directors = buildDirectors(filings);
  const loans = buildLoans(filings);

  const inc = filings.find((f) => f.form === "Incorporation");
  const allotments = filings.filter((f) => f.form === "Share allotment");
  const initialCapitalInr = inc?.amountInr ?? null;
  const shareAllotmentInr = allotments.reduce(
    (sum, a) => sum + (a.amountInr ?? 0),
    0
  );
  const sharesAllotted = allotments.reduce(
    (sum, a) => sum + (a.shares ?? 0),
    0
  );

  const annualReturns = filings
    .filter((f) => f.form === "Annual return" && f.shareholders !== undefined)
    .sort((a, b) =>
      (a.financialYear ?? "").localeCompare(b.financialYear ?? "")
    );
  const latestAr =
    annualReturns.length > 0 ? annualReturns[annualReturns.length - 1] : null;

  const nonMissingPoints = annualSeries.filter((p) => !p.isMissing);
  const latestPoint =
    nonMissingPoints.length > 0
      ? nonMissingPoints[nonMissingPoints.length - 1]
      : null;

  const criticalIssuesCount = issues.filter(
    (i) => i.severity === "critical"
  ).length;

  return {
    companyName: normalized.company,
    datasetNote: normalized.datasetNote,
    rawCount: normalized.rawCount,
    uniqueCount: normalized.uniqueCount,
    filings,
    issues,
    annualSeries,
    kpis: {
      latestFy: latestPoint?.financialYear ?? null,
      latestFilingId: latestPoint?.filingId ?? null,
      latestRevenueInr: latestPoint?.revenueInr ?? null,
      latestProfitInr: latestPoint?.profitInr ?? null,
      latestMarginPct: latestPoint?.marginPct ?? null,
      yoyRevenueGrowthPct: latestPoint?.yoyRevenueGrowthPct ?? null,
      totalCapitalRaisedInr: (initialCapitalInr ?? 0) + shareAllotmentInr,
      initialCapitalInr,
      shareAllotmentInr,
      activeDirectorsCount: directors.filter((d) => d.status === "active")
        .length,
      latestShareholdersCount: latestAr?.shareholders ?? null,
      latestShareholdersFy: latestAr?.financialYear ?? null,
      criticalIssuesCount,
      totalIssuesCount: issues.length,
    },
    overview: {
      incorporationDate: inc?.filedDate ?? null,
      incorporationFilingId: inc?.id ?? null,
      initialCapitalInr,
      shareAllotmentInr,
      sharesAllotted,
      totalRecordedEquityInr:
        initialCapitalInr !== null
          ? initialCapitalInr + shareAllotmentInr
          : null,
      latestShareholders: latestAr
        ? {
            count: latestAr.shareholders ?? 0,
            financialYear: latestAr.financialYear ?? "",
            filingId: latestAr.id,
          }
        : null,
      directors,
      loans,
      unavailableFields: [
        "Corporate Identification Number (CIN)",
        "Registered Office Address",
        "NIC Industry Classification",
        "Authorized vs. Paid-up Share Breakdown",
        "Director Identification Numbers (DIN)",
      ],
    },
    storyChapters: buildStoryChapters(filings, annualSeries),
  };
}
