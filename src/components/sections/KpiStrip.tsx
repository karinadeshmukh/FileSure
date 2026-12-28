import type { CompanyIntelligence } from "@/lib/filings/analytics";
import { formatINR, formatPercent } from "@/lib/filings/units";

export function KpiStrip({ kpis }: { kpis: CompanyIntelligence["kpis"] }) {
  const items = [
    {
      label: `Latest Revenue (${kpis.latestFy ?? "—"})`,
      value: formatINR(kpis.latestRevenueInr, { compact: true }),
      sub: `${kpis.latestFilingId ?? "—"} · Reported in lakhs`,
      tone: "text-zinc-950",
    },
    {
      label: `Net Profit (${kpis.latestFy ?? "—"})`,
      value: formatINR(kpis.latestProfitInr, { compact: true }),
      sub: `${formatPercent(kpis.latestMarginPct)} net margin`,
      tone:
        kpis.latestProfitInr !== null && kpis.latestProfitInr >= 0
          ? "text-emerald-700"
          : "text-rose-700",
    },
    {
      label: "Equity Capital Raised",
      value: formatINR(kpis.totalCapitalRaisedInr, { compact: true }),
      sub: `${formatINR(kpis.initialCapitalInr, { compact: true })} init + ${formatINR(kpis.shareAllotmentInr, { compact: true })} allotted`,
      tone: "text-zinc-950",
    },
    {
      label: "Governance & Ownership",
      value: `${kpis.activeDirectorsCount} Active Directors`,
      sub:
        kpis.latestShareholdersCount !== null
          ? `${kpis.latestShareholdersCount} shareholders (FY ${kpis.latestShareholdersFy})`
          : "Shareholder count unavailable",
      tone: "text-zinc-950",
    },
    {
      label: "Data Integrity",
      value: `${kpis.criticalIssuesCount} Critical / ${kpis.totalIssuesCount} Total`,
      sub: "FY 2020-21 missing · S1239 unit flag",
      tone: kpis.criticalIssuesCount > 0 ? "text-rose-700" : "text-zinc-950",
    },
  ];

  return (
    <section
      aria-label="Key company metrics"
      className="grid grid-cols-1 divide-y divide-zinc-200 border-y border-zinc-200 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-5"
    >
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={`py-4 sm:px-4 first:sm:pl-0 last:sm:pr-0 ${
            idx >= 2 && idx < 4 ? "sm:border-t sm:border-zinc-200 lg:border-t-0" : ""
          } ${idx === 4 ? "sm:col-span-2 sm:border-t sm:border-zinc-200 lg:col-span-1 lg:border-t-0" : ""}`}
        >
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            {item.label}
          </div>
          <div
            className={`mt-1.5 text-xl font-semibold tracking-tight tabular-nums ${item.tone}`}
          >
            {item.value}
          </div>
          <div className="mt-1 text-xs text-zinc-500 tabular-nums">
            {item.sub}
          </div>
        </div>
      ))}
    </section>
  );
}
