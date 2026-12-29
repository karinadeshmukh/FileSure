import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { formatINR, formatPercent } from "@/lib/filings/units";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function RatiosContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { intelligence } = bundle;
  const { annualSeries, kpis } = intelligence;

  const reportedPoints = annualSeries.filter((p) => !p.isMissing);
  const cumulativeRevenue = reportedPoints.reduce(
    (sum, p) => sum + (p.revenueInr ?? 0),
    0
  );
  const cumulativeProfit = reportedPoints.reduce(
    (sum, p) => sum + (p.profitInr ?? 0),
    0
  );
  const revToEquity =
    kpis.latestRevenueInr !== null && kpis.totalCapitalRaisedInr > 0
      ? kpis.latestRevenueInr / kpis.totalCapitalRaisedInr
      : null;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Financial Intelligence · Ratios"
        title="Financial Ratios & Historical Comparisons"
        description="Calculated profitability, growth, and capital-efficiency metrics derived strictly from verified filings. Balance-sheet-dependent ratios are explicitly marked unavailable."
        actions={
          <Link
            href={`/companies/${id}/financials`}
            className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            ← Back to Statements
          </Link>
        }
      />

      <section className="grid grid-cols-1 divide-y divide-zinc-200 border-y border-zinc-200 sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
        <div className="py-4 sm:px-4 first:sm:pl-0">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Latest Net Margin ({kpis.latestFy})
          </div>
          <div className="mt-1.5 text-xl font-semibold text-emerald-700 tabular-nums">
            {formatPercent(kpis.latestMarginPct)}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            Calculated: Profit / Revenue
          </div>
        </div>

        <div className="py-4 sm:px-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Cumulative Reported Revenue
          </div>
          <div className="mt-1.5 text-xl font-semibold text-zinc-950 tabular-nums">
            {formatINR(cumulativeRevenue, { compact: true })}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            Across {reportedPoints.length} reported FYs (excl. FY 2020-21)
          </div>
        </div>

        <div className="py-4 sm:px-4">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Cumulative Net Profit
          </div>
          <div className="mt-1.5 text-xl font-semibold text-zinc-950 tabular-nums">
            {formatINR(cumulativeProfit, { compact: true })}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            Aggregate margin:{" "}
            {formatPercent((cumulativeProfit / cumulativeRevenue) * 100)}
          </div>
        </div>

        <div className="py-4 sm:px-4 last:sm:pr-0">
          <div className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            Revenue / Paid-In Equity
          </div>
          <div className="mt-1.5 text-xl font-semibold text-zinc-950 tabular-nums">
            {revToEquity !== null ? `${revToEquity.toFixed(1)}x` : "—"}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            FY 2024-25 Rev vs ₹46.00 L raised
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-950">
          Year-by-Year Margin & Growth Ledger
        </h2>
        <div className="overflow-x-auto border-y border-zinc-200">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="py-2.5 pr-4 pl-2">Financial Year</th>
                <th className="px-4 py-2.5 text-right">Net Profit Margin</th>
                <th className="px-4 py-2.5 text-right">YoY Revenue Growth</th>
                <th className="px-4 py-2.5 text-right">YoY Profit Delta</th>
                <th className="py-2.5 pr-2 pl-4">Data Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 tabular-nums">
              {annualSeries.map((row) => (
                <tr
                  key={row.financialYear}
                  className={row.isMissing ? "bg-amber-50/30" : ""}
                >
                  <td className="py-2.5 pr-4 pl-2 font-mono font-medium text-zinc-900">
                    FY {row.financialYear}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium text-zinc-900">
                    {formatPercent(row.marginPct)}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right ${
                      row.yoyRevenueGrowthPct === null
                        ? "text-zinc-400"
                        : row.yoyRevenueGrowthPct >= 0
                          ? "text-emerald-700"
                          : "text-rose-700"
                    }`}
                  >
                    {formatPercent(row.yoyRevenueGrowthPct, { showSign: true })}
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right ${
                      row.yoyProfitChangeInr === null
                        ? "text-zinc-400"
                        : row.yoyProfitChangeInr >= 0
                          ? "text-emerald-700"
                          : "text-rose-700"
                    }`}
                  >
                    {formatINR(row.yoyProfitChangeInr, {
                      compact: true,
                      showSign: true,
                    })}
                  </td>
                  <td className="py-2.5 pr-2 pl-4">
                    {row.isMissing ? (
                      <Badge tone="warning">Missing FY</Badge>
                    ) : row.hasScaleAnomaly ? (
                      <Badge tone="critical">
                        S1239 unit anomaly affects YoY
                      </Badge>
                    ) : row.financialYear === "2021-22" ? (
                      <span className="text-[11px] text-zinc-500">
                        YoY N/A (preceding FY 2020-21 missing)
                      </span>
                    ) : (
                      <span className="text-[11px] text-zinc-400">
                        Calculated
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-950">
          Unavailable Ratios (Missing Balance Sheet / Cash Flow Inputs)
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          {[
            {
              name: "Return on Equity (ROE)",
              reason: "Requires Shareholders' Equity / Reserves",
            },
            {
              name: "Debt-to-Equity Ratio",
              reason: "Requires Total Debt & Net Worth",
            },
            {
              name: "Current Ratio",
              reason: "Requires Current Assets & Liabilities",
            },
            {
              name: "Operating Cash Conversion",
              reason: "Requires Operating Cash Flow",
            },
          ].map((item) => (
            <div
              key={item.name}
              className="border border-zinc-200 bg-zinc-50/50 p-3.5"
            >
              <div className="font-medium text-zinc-900">{item.name}</div>
              <div className="mt-1 font-mono text-base font-semibold text-zinc-400">
                —
              </div>
              <div className="mt-1 text-[11px] text-zinc-500">
                {item.reason}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function FinancialRatiosPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="table" />}>
      <RatiosContent params={params} />
    </Suspense>
  );
}
