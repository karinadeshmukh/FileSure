import type { NormalizedFiling } from "./schema";

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeFilingsToCsv(filings: NormalizedFiling[]): string {
  const headers = [
    "Filing ID",
    "Form",
    "Filed Date (ISO)",
    "Original Filed Date",
    "Financial Year",
    "Status",
    "Revenue (INR)",
    "Profit (INR)",
    "Capital / Loan Amount (INR)",
    "Original Unit",
    "Shareholders",
    "Shares",
    "Lender",
    "Has Anomaly",
    "Summary",
  ];

  const rows = filings.map((f) => [
    f.id,
    f.form,
    f.filedDate,
    f.originalFiledDate,
    f.financialYear ?? "",
    f.status,
    f.revenueInr ?? "",
    f.profitInr ?? "",
    f.amountInr ?? "",
    f.originalUnit ?? "",
    f.shareholders ?? "",
    f.shares ?? "",
    f.lender ?? "",
    f.hasAnomaly ? "Yes" : "No",
    f.summary,
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");
}
