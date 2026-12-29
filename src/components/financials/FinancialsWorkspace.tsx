"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Info } from "lucide-react";
import type { AnnualFinancialPoint, CompanyIntelligence } from "@/lib/filings/analytics";
import { formatINR, formatPercent } from "@/lib/filings/units";
import { RevenueProfitChart } from "@/components/charts/RevenueProfitChart";
import { Badge } from "@/components/ui/Badge";

interface FinancialsWorkspaceProps {
  companyId: string;
  intelligence: CompanyIntelligence;
}

export function FinancialsWorkspace({
  companyId,
  intelligence,
}: FinancialsWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"pnl" | "balance_sheet" | "cash_flow">("pnl");
  const [fyFilter, setFyFilter] = useState<"all" | "pre_gap" | "post_gap">("all");
  const [previewCrores, setPreviewCrores] = useState(false);

  const base = `/companies/${companyId}`;

  const filteredSeries: AnnualFinancialPoint[] = useMemo(() => {
    if (fyFilter === "pre_gap") {
      return intelligence.annualSeries.filter(
        (p) => p.financialYear <= "2019-20"
      );
    }
    if (fyFilter === "post_gap") {
      return intelligence.annualSeries.filter(
        (p) => p.financialYear >= "2021-22"
      );
    }
    return intelligence.annualSeries;
  }, [intelligence.annualSeries, fyFilter]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs + FY Filter */}
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-sm border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("pnl")}
            className={`rounded-sm px-3 py-1.5 font-medium transition-colors ${
              activeTab === "pnl"
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Profit & Loss
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("balance_sheet")}
            className={`rounded-sm px-3 py-1.5 font-medium transition-colors ${
              activeTab === "balance_sheet"
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Balance Sheet
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("cash_flow")}
            className={`rounded-sm px-3 py-1.5 font-medium transition-colors ${
              activeTab === "cash_flow"
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Cash Flow
          </button>
        </div>

        {activeTab === "pnl" && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={fyFilter}
              onChange={(e) =>
                setFyFilter(e.target.value as "all" | "pre_gap" | "post_gap")
              }
              aria-label="Filter financial years"
              className="rounded-sm border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 focus:border-zinc-900 focus:outline-none"
            >
              <option value="all">All FYs (2016-17 – 2024-25)</option>
              <option value="pre_gap">Pre-Gap (2016-17 – 2019-20)</option>
              <option value="post_gap">Post-Gap (2021-22 – 2024-25)</option>
            </select>
          </div>
        )}
      </div>

      {activeTab === "pnl" && (
        <div className="space-y-6">
          <div className="flex flex-col gap-2 border-l-2 border-rose-500 bg-rose-50/50 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-zinc-700">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
              <span>
                <strong className="font-medium text-zinc-950">
                  Source vs. Normalized Integrity:
                </strong>{" "}
                <code>S1239</code> (FY 2023-24) is reported as{" "}
                <span className="font-mono">8.91 lakhs</span>. Toggle to preview
                Crores without modifying source records.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPreviewCrores((v) => !v)}
              className={`shrink-0 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                previewCrores
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50"
              }`}
            >
              {previewCrores
                ? "Showing S1239 as Crores"
                : "Preview S1239 as Crores"}
            </button>
          </div>

          <RevenueProfitChart
            annualSeries={filteredSeries}
            height={300}
            showToggle={false}
            previewCrores={previewCrores}
            onTogglePreview={() => setPreviewCrores((v) => !v)}
          />

          <div className="overflow-x-auto border-y border-zinc-200">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 pr-3 pl-2">Financial Year</th>
                  <th className="px-3 py-2.5 text-right">
                    Normalized Revenue
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    Normalized Profit / Loss
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    Net Margin (Calc.)
                  </th>
                  <th className="px-3 py-2.5 text-right">
                    YoY Growth (Calc.)
                  </th>
                  <th className="px-3 py-2.5">Source Unit</th>
                  <th className="py-2.5 pr-2 pl-3">Provenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 tabular-nums">
                {filteredSeries.map((row, idx) => {
                  const useAlt = previewCrores && row.hasScaleAnomaly;
                  const rev = useAlt ? row.altRevenueInr : row.revenueInr;
                  const prof = useAlt ? row.altProfitInr : row.profitInr;
                  const margin =
                    rev !== null && prof !== null && rev > 0
                      ? (prof / rev) * 100
                      : null;

                  let yoy = row.yoyRevenueGrowthPct;
                  if (previewCrores && idx > 0) {
                    const prev = filteredSeries[idx - 1];
                    const prevRev = prev.hasScaleAnomaly
                      ? prev.altRevenueInr
                      : prev.revenueInr;
                    if (!prev.isMissing && prevRev && prevRev > 0 && rev !== null) {
                      yoy = ((rev - prevRev) / prevRev) * 100;
                    }
                  }

                  return (
                    <tr
                      key={row.financialYear}
                      className={
                        row.isMissing
                          ? "bg-amber-50/30 text-zinc-500"
                          : "hover:bg-zinc-50/60"
                      }
                    >
                      <td className="py-2.5 pr-3 pl-2 font-mono font-medium text-zinc-900">
                        FY {row.financialYear}
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium text-zinc-950">
                        {row.isMissing
                          ? "—"
                          : formatINR(rev, { compact: true })}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-medium ${
                          prof === null
                            ? "text-zinc-400"
                            : prof >= 0
                              ? "text-emerald-700"
                              : "text-rose-700"
                        }`}
                      >
                        {row.isMissing
                          ? "—"
                          : formatINR(prof, { compact: true })}
                      </td>
                      <td className="px-3 py-2.5 text-right text-zinc-700">
                        {formatPercent(margin)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right ${
                          yoy === null
                            ? "text-zinc-400"
                            : yoy >= 0
                              ? "text-emerald-700"
                              : "text-rose-700"
                        }`}
                      >
                        {formatPercent(yoy, { showSign: true })}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-zinc-500">
                        {row.originalUnit ?? "—"}
                      </td>
                      <td className="py-2.5 pr-2 pl-3">
                        {row.isMissing ? (
                          <Badge tone="warning">Unavailable (Missing FY)</Badge>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {row.filingId && (
                              <Link
                                href={`${base}/filings?inspect=${row.filingId}`}
                                className="inline-flex items-center gap-0.5 font-mono text-[11px] font-medium text-zinc-800 underline decoration-zinc-300 underline-offset-2 hover:text-zinc-950"
                              >
                                {row.filingId}
                                <ArrowUpRight className="h-2.5 w-2.5" />
                              </Link>
                            )}
                            {row.status === "revised" && (
                              <Badge tone="accent">Revised</Badge>
                            )}
                            {row.hasScaleAnomaly && (
                              <Badge tone="critical">
                                {previewCrores ? "Preview" : "Anomaly"}
                              </Badge>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "balance_sheet" && (
        <div className="space-y-4">
          <div className="border border-zinc-200 bg-zinc-50/60 p-4 text-xs">
            <div className="flex items-start gap-2 text-zinc-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
              <div>
                <div className="font-semibold text-zinc-950">
                  Full Balance Sheet Schedules Unavailable in Source Filings
                </div>
                <p className="mt-1 leading-relaxed text-zinc-600">
                  The <code>Accounts</code> records in{" "}
                  <code>filings.json</code> report only{" "}
                  <strong>Revenue</strong> and <strong>Net Profit/Loss</strong>{" "}
                  (no Assets, Liabilities, Inventory, or Reserves schedules).
                  FileSure never fabricates missing balance sheet lines. Below
                  are the only capital & debt items verifiable from corporate
                  event filings:
                </p>
              </div>
            </div>
          </div>

          <dl className="divide-y divide-zinc-200 border-y border-zinc-200 text-xs">
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Initial Equity Capital (S1001)</dt>
              <dd className="font-mono font-medium text-zinc-950 tabular-nums">
                {formatINR(intelligence.overview.initialCapitalInr)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">
                Share Allotment Raised (S1077 ·{" "}
                {intelligence.overview.sharesAllotted.toLocaleString("en-IN")}{" "}
                shares)
              </dt>
              <dd className="font-mono font-medium text-zinc-950 tabular-nums">
                {formatINR(intelligence.overview.shareAllotmentInr)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Total Recorded Equity Raised</dt>
              <dd className="font-mono font-semibold text-zinc-950 tabular-nums">
                {formatINR(intelligence.overview.totalRecordedEquityInr)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">
                Registered Debt Facility (Sample Bank · S1102 / S1190)
              </dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                ₹1,20,00,000 (Marked repaid; chronological conflict flagged)
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">
                Total Assets / Fixed Assets / Current Liabilities
              </dt>
              <dd className="font-mono text-zinc-400">
                Unavailable in source filings
              </dd>
            </div>
          </dl>
        </div>
      )}

      {activeTab === "cash_flow" && (
        <div className="border border-zinc-200 bg-zinc-50/60 p-5 text-xs">
          <div className="flex items-start gap-2.5 text-zinc-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" />
            <div>
              <h3 className="font-semibold text-zinc-950">
                Cash Flow Statements Not Present in Source Dataset
              </h3>
              <p className="mt-1.5 max-w-2xl leading-relaxed text-zinc-600">
                Operating, Investing, and Financing Cash Flow schedules are not
                included in <code>filings.json</code>. Only financing event
                totals (₹45,00,000 equity allotment in <code>S1077</code> and
                ₹1,20,00,000 loan registration/repayment in <code>S1102</code>/
                <code>S1190</code>) are recorded.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
