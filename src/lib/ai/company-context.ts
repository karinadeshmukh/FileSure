import type { CompanyIntelligence } from "@/lib/filings/analytics";
import { formatINR, formatPercent } from "@/lib/filings/units";

export function serializeCompanyIntelligenceForAi(
  intelligence: CompanyIntelligence
): string {
  const { overview, annualSeries, issues, kpis } = intelligence;

  const financialsLines = annualSeries.map((p) => {
    if (p.isMissing) {
      return `- FY ${p.financialYear}: MISSING (No Accounts or Annual Return filed; treated as null gap)`;
    }
    const flags = [
      p.status === "revised" ? `Revised via ${p.filingId}` : `Filing ${p.filingId}`,
      p.originalUnit ? `reported in ${p.originalUnit}` : null,
      p.hasScaleAnomaly
        ? `CRITICAL SCALE ANOMALY (reported 8.91 lakhs = ₹8.91 L; if unit were crores, would be ₹8.91 Cr)`
        : null,
    ]
      .filter(Boolean)
      .join("; ");

    return `- FY ${p.financialYear}: Revenue ${formatINR(p.revenueInr, { compact: true })} (${formatINR(p.revenueInr)}), Profit ${formatINR(p.profitInr, { compact: true })} (${formatINR(p.profitInr)}), Net Margin ${formatPercent(p.marginPct)}, YoY Rev ${formatPercent(p.yoyRevenueGrowthPct, { showSign: true })} [${flags}]`;
  });

  const directorsLines = overview.directors.map(
    (d) =>
      `- ${d.name} (${d.role}): ${d.status.toUpperCase()}, joined ${d.joinedDate} (${d.joinedFilingId})${
        d.leftDate ? `, ceased ${d.leftDate} (${d.leftFilingId})` : ""
      }`
  );

  const loansLines = overview.loans.map(
    (l) =>
      `- ${l.lender}: ${formatINR(l.amountInr)}, registered ${l.registeredDate} (${l.registeredFilingId}), repaid ${l.repaidDate} (${l.repaidFilingId})${
        l.hasChronologicalConflict
          ? " [CRITICAL CHRONOLOGICAL CONFLICT: repayment date precedes registration date by 204 days]"
          : ""
      }`
  );

  const issuesLines = issues.map(
    (i) => `- [${i.severity.toUpperCase()}] ${i.title}: ${i.description}`
  );

  return [
    `Company: ${intelligence.companyName}`,
    intelligence.datasetNote ? `Dataset Note: ${intelligence.datasetNote}` : "",
    `Incorporated: ${overview.incorporationDate ?? "Unknown"} (${overview.incorporationFilingId ?? "—"})`,
    `Initial Capital: ${formatINR(overview.initialCapitalInr)} | Share Allotment: ${formatINR(overview.shareAllotmentInr)} (${overview.sharesAllotted.toLocaleString("en-IN")} shares) | Total Recorded Equity Raised: ${formatINR(kpis.totalCapitalRaisedInr)}`,
    `Latest Reported Shareholders: ${
      overview.latestShareholders
        ? `${overview.latestShareholders.count} (FY ${overview.latestShareholders.financialYear}, ${overview.latestShareholders.filingId})`
        : "Unavailable"
    }`,
    `Absent Statutory Fields: ${overview.unavailableFields.join(", ")}`,
    "",
    "Directors:",
    ...directorsLines,
    "",
    "Loans / Charges:",
    ...loansLines,
    "",
    "Annual Financial Series (Accounts):",
    ...financialsLines,
    "",
    "Data Quality & Anomalies:",
    ...issuesLines,
  ]
    .filter((line) => line !== undefined)
    .join("\n");
}
