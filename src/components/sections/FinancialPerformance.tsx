"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, ArrowUpRight } from "lucide-react";
import type { AnnualFinancialPoint } from "@/lib/filings/analytics";
import { formatINR, formatPercent } from "@/lib/filings/units";
import { Badge } from "../ui/Badge";

interface FinancialPerformanceProps {
  annualSeries: AnnualFinancialPoint[];
  onInspectFiling: (filingId: string) => void;
}

interface ChartDatum {
  fy: string;
  isMissing: boolean;
  filingId: string | null;
  status: string;
  revenueCr: number | null;
  profitCr: number | null;
  revenueInr: number | null;
  profitInr: number | null;
  marginPct: number | null;
  hasScaleAnomaly: boolean;
  yoyGrowthPct: number | null;
}

function CustomChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ChartDatum }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  if (d.isMissing) {
    return (
      <div className="border border-zinc-200 bg-white px-3 py-2 text-xs">
        <div className="font-mono font-semibold text-zinc-900">
          FY {d.fy}
        </div>
        <div className="mt-1 text-amber-700">
          No Accounts filing recorded (missing period)
        </div>
      </div>
    );
  }

  return (
    <div className="border border-zinc-200 bg-white px-3.5 py-2.5 text-xs">
      <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-1.5">
        <span className="font-mono font-semibold text-zinc-950">
          FY {d.fy}
        </span>
        <span className="font-mono text-[11px] text-zinc-500">
          {d.filingId}
          {d.status === "revised" ? " (Revised)" : ""}
        </span>
      </div>
      <dl className="mt-2 space-y-1 tabular-nums">
        <div className="flex justify-between gap-6">
          <dt className="text-zinc-500">Revenue</dt>
          <dd className="font-medium text-zinc-950">
            {formatINR(d.revenueInr, { compact: true })}
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-zinc-500">Net Profit / Loss</dt>
          <dd
            className={`font-medium ${
              d.profitInr !== null && d.profitInr >= 0
                ? "text-emerald-700"
                : "text-rose-700"
            }`}
          >
            {formatINR(d.profitInr, { compact: true })}
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-zinc-500">Net Margin</dt>
          <dd className="font-medium text-zinc-900">
            {formatPercent(d.marginPct)}
          </dd>
        </div>
        <div className="flex justify-between gap-6">
          <dt className="text-zinc-500">YoY Revenue</dt>
          <dd className="font-medium text-zinc-900">
            {formatPercent(d.yoyGrowthPct, { showSign: true })}
          </dd>
        </div>
      </dl>
      {d.hasScaleAnomaly && (
        <div className="mt-2 border-t border-zinc-100 pt-1.5 text-[11px] text-rose-700">
          Unit anomaly flagged (reported in lakhs)
        </div>
      )}
    </div>
  );
}

export function FinancialPerformance({
  annualSeries,
  onInspectFiling,
}: FinancialPerformanceProps) {
  const [previewS1239Crores, setPreviewS1239Crores] = useState(false);
  const [chartView, setChartView] = useState<"revenue_profit" | "margin">(
    "revenue_profit"
  );

  const displaySeries = useMemo(() => {
    return annualSeries.map((point, index) => {
      const useAlt = previewS1239Crores && point.hasScaleAnomaly;
      const rev = useAlt ? point.altRevenueInr : point.revenueInr;
      const prof = useAlt ? point.altProfitInr : point.profitInr;
      const margin =
        rev !== null && prof !== null && rev > 0 ? (prof / rev) * 100 : null;

      // Recompute YoY growth if previewing S1239 as Crores so FY23-24 and FY24-25 reflect the preview
      let yoy: number | null = point.yoyRevenueGrowthPct;
      if (previewS1239Crores && index > 0) {
        const prev = annualSeries[index - 1];
        const prevRev =
          prev.hasScaleAnomaly && previewS1239Crores
            ? prev.altRevenueInr
            : prev.revenueInr;
        if (!prev.isMissing && prevRev && prevRev > 0 && rev !== null) {
          yoy = ((rev - prevRev) / prevRev) * 100;
        }
      }

      return {
        ...point,
        displayRevenueInr: rev,
        displayProfitInr: prof,
        displayMarginPct: margin,
        displayYoyPct: yoy,
      };
    });
  }, [annualSeries, previewS1239Crores]);

  const chartData: ChartDatum[] = useMemo(
    () =>
      displaySeries.map((p) => ({
        fy: p.financialYear,
        isMissing: p.isMissing,
        filingId: p.filingId,
        status: p.status,
        revenueCr:
          p.displayRevenueInr !== null ? p.displayRevenueInr / 10_000_000 : null,
        profitCr:
          p.displayProfitInr !== null ? p.displayProfitInr / 10_000_000 : null,
        revenueInr: p.displayRevenueInr,
        profitInr: p.displayProfitInr,
        marginPct: p.displayMarginPct,
        hasScaleAnomaly: p.hasScaleAnomaly,
        yoyGrowthPct: p.displayYoyPct,
      })),
    [displaySeries]
  );

  return (
    <section id="financials" className="space-y-6">
      {/* Chart Header + Controls */}
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
            Financial Performance (FY 2016-17 – FY 2024-25)
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Normalized to INR Crores. FY 2020-21 has no filings and is shown as an
            explicit gap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-sm border border-zinc-200 bg-zinc-50 p-0.5 text-xs"
            role="tablist"
            aria-label="Chart metric view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartView === "revenue_profit"}
              onClick={() => setChartView("revenue_profit")}
              className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
                chartView === "revenue_profit"
                  ? "bg-white text-zinc-950 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              Revenue & Profit
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartView === "margin"}
              onClick={() => setChartView("margin")}
              className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
                chartView === "margin"
                  ? "bg-white text-zinc-950 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-900"
              }`}
            >
              Net Margin %
            </button>
          </div>
        </div>
      </div>

      {/* S1239 Scale Anomaly Analytical Toggle */}
      <div className="flex flex-col gap-2.5 border-l-2 border-rose-500 bg-rose-50/50 px-3.5 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 text-zinc-700">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
          <span>
            <strong className="font-medium text-zinc-950">
              S1239 (FY 2023-24) Scale Notice:
            </strong>{" "}
            Reported as <span className="font-mono">8.91 lakhs</span> (₹8.91 L),
            which breaks the surrounding ₹6.38 Cr → ₹11.25 Cr trajectory. Source
            values are preserved by default.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPreviewS1239Crores((v) => !v)}
          aria-pressed={previewS1239Crores}
          className={`shrink-0 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
            previewS1239Crores
              ? "border-zinc-900 bg-zinc-900 text-white"
              : "border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50"
          }`}
        >
          {previewS1239Crores
            ? "Showing S1239 as Crores (Preview)"
            : "Preview S1239 as Crores"}
        </button>
      </div>

      {/* Recharts Visualization */}
      <div className="h-[290px] w-full sm:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          {chartView === "revenue_profit" ? (
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E4E4E7"
              />
              <XAxis
                dataKey="fy"
                tick={{ fontSize: 11, fill: "#71717A" }}
                axisLine={{ stroke: "#E4E4E7" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#71717A" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `₹${v}Cr`}
              />
              <ReferenceLine y={0} stroke="#D4D4D8" />
              <Tooltip
                content={<CustomChartTooltip />}
                cursor={{ fill: "#F4F4F5" }}
              />
              <Bar
                dataKey="revenueCr"
                name="Revenue (Cr)"
                radius={[2, 2, 0, 0]}
                maxBarSize={32}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={`rev-${entry.fy}`}
                    fill={
                      entry.hasScaleAnomaly && !previewS1239Crores
                        ? "#E11D48"
                        : "#18181B"
                    }
                  />
                ))}
              </Bar>
              <Bar
                dataKey="profitCr"
                name="Net Profit (Cr)"
                radius={[2, 2, 0, 0]}
                maxBarSize={20}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={`prof-${entry.fy}`}
                    fill={
                      entry.profitCr !== null && entry.profitCr < 0
                        ? "#F43F5E"
                        : "#10B981"
                    }
                  />
                ))}
              </Bar>
            </ComposedChart>
          ) : (
            <ComposedChart
              data={chartData}
              margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E4E4E7"
              />
              <XAxis
                dataKey="fy"
                tick={{ fontSize: 11, fill: "#71717A" }}
                axisLine={{ stroke: "#E4E4E7" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#71717A" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${v}%`}
              />
              <ReferenceLine y={0} stroke="#D4D4D8" />
              <Tooltip content={<CustomChartTooltip />} />
              <Line
                type="monotone"
                dataKey="marginPct"
                name="Net Margin %"
                stroke="#18181B"
                strokeWidth={2}
                connectNulls={false}
                dot={{ r: 3.5, fill: "#18181B", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Chart Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-zinc-500">
        {chartView === "revenue_profit" ? (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-zinc-900" />
              Revenue (₹ Cr)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Net Profit (₹ Cr)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
              Net Loss / Flagged Anomaly
            </span>
          </>
        ) : (
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-zinc-900" />
            Net Profit Margin % (breaks across missing FY 2020-21)
          </span>
        )}
      </div>

      {/* Annual Financial Ledger */}
      <div className="overflow-x-auto border-y border-zinc-200">
        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              <th className="py-2.5 pr-4 pl-2">Financial Year</th>
              <th className="px-4 py-2.5 text-right">Revenue</th>
              <th className="px-4 py-2.5 text-right">Net Profit / Loss</th>
              <th className="px-4 py-2.5 text-right">Net Margin</th>
              <th className="px-4 py-2.5 text-right">YoY Rev. Growth</th>
              <th className="py-2.5 pr-2 pl-4">Source & Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 tabular-nums">
            {displaySeries.map((row) => (
              <tr
                key={row.financialYear}
                className={
                  row.isMissing ? "bg-amber-50/30 text-zinc-500" : "hover:bg-zinc-50/60"
                }
              >
                <td className="py-2.5 pr-4 pl-2 font-mono font-medium text-zinc-900">
                  FY {row.financialYear}
                </td>
                <td className="px-4 py-2.5 text-right font-medium text-zinc-950">
                  {row.isMissing
                    ? "—"
                    : formatINR(row.displayRevenueInr, { compact: true })}
                </td>
                <td
                  className={`px-4 py-2.5 text-right font-medium ${
                    row.displayProfitInr === null
                      ? "text-zinc-400"
                      : row.displayProfitInr >= 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                  }`}
                >
                  {row.isMissing
                    ? "—"
                    : formatINR(row.displayProfitInr, { compact: true })}
                </td>
                <td className="px-4 py-2.5 text-right text-zinc-700">
                  {formatPercent(row.displayMarginPct)}
                </td>
                <td
                  className={`px-4 py-2.5 text-right ${
                    row.displayYoyPct === null
                      ? "text-zinc-400"
                      : row.displayYoyPct >= 0
                        ? "text-emerald-700"
                        : "text-rose-700"
                  }`}
                >
                  {formatPercent(row.displayYoyPct, { showSign: true })}
                </td>
                <td className="py-2.5 pr-2 pl-4">
                  {row.isMissing ? (
                    <Badge tone="warning">Missing FY (no filings)</Badge>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {row.filingId && (
                        <button
                          type="button"
                          onClick={() => onInspectFiling(row.filingId!)}
                          className="inline-flex items-center gap-0.5 font-mono text-[11px] font-medium text-zinc-800 underline decoration-zinc-300 underline-offset-2 hover:text-zinc-950 hover:decoration-zinc-900"
                        >
                          {row.filingId}
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </button>
                      )}
                      {row.originalUnit && (
                        <span className="text-[11px] text-zinc-400">
                          ({row.originalUnit})
                        </span>
                      )}
                      {row.status === "revised" && (
                        <Badge tone="accent">Revised</Badge>
                      )}
                      {row.hasScaleAnomaly && (
                        <Badge tone="critical">
                          {previewS1239Crores ? "Preview: Crores" : "Unit Anomaly"}
                        </Badge>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
