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
import { AlertTriangle } from "lucide-react";
import type { AnnualFinancialPoint } from "@/lib/filings/analytics";
import { formatINR, formatPercent } from "@/lib/filings/units";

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

function CustomTooltip({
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
      <div className="border border-zinc-200 bg-white px-3 py-2 text-xs shadow-xs">
        <div className="font-mono font-semibold text-zinc-900">FY {d.fy}</div>
        <div className="mt-1 text-amber-700">
          No Accounts filing recorded (missing period)
        </div>
      </div>
    );
  }

  return (
    <div className="border border-zinc-200 bg-white px-3.5 py-2.5 text-xs shadow-xs">
      <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-1.5">
        <span className="font-mono font-semibold text-zinc-950">FY {d.fy}</span>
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
        <div className="mt-2 border-t border-zinc-100 pt-1.5 text-[11px] font-medium text-rose-700">
          Unit under review: may be ₹8.91 Cr
        </div>
      )}
    </div>
  );
}

export function RevenueProfitChart({
  annualSeries,
  height = 280,
  showToggle = true,
  previewCrores: controlledPreview,
  onTogglePreview,
}: {
  annualSeries: AnnualFinancialPoint[];
  height?: number;
  showToggle?: boolean;
  previewCrores?: boolean;
  onTogglePreview?: () => void;
}) {
  const [internalPreview, setInternalPreview] = useState(false);
  const [chartView, setChartView] = useState<"revenue_profit" | "margin">(
    "revenue_profit"
  );

  const previewS1239Crores =
    controlledPreview !== undefined ? controlledPreview : internalPreview;
  const togglePreview =
    onTogglePreview ?? (() => setInternalPreview((v) => !v));

  const chartData: ChartDatum[] = useMemo(() => {
    return annualSeries.map((point, index) => {
      const useAlt = previewS1239Crores && point.hasScaleAnomaly;
      const rev = useAlt ? point.altRevenueInr : point.revenueInr;
      const prof = useAlt ? point.altProfitInr : point.profitInr;
      const margin =
        rev !== null && prof !== null && rev > 0 ? (prof / rev) * 100 : null;

      let yoy: number | null = point.yoyRevenueGrowthPct;
      if (previewS1239Crores && index > 0) {
        const prev = annualSeries[index - 1];
        const prevRev = prev.hasScaleAnomaly ? prev.altRevenueInr : prev.revenueInr;
        if (!prev.isMissing && prevRev && prevRev > 0 && rev !== null) {
          yoy = ((rev - prevRev) / prevRev) * 100;
        }
      }

      return {
        fy: point.financialYear,
        isMissing: point.isMissing,
        filingId: point.filingId,
        status: point.status,
        revenueCr: rev !== null ? rev / 10_000_000 : null,
        profitCr: prof !== null ? prof / 10_000_000 : null,
        revenueInr: rev,
        profitInr: prof,
        marginPct: margin,
        hasScaleAnomaly: point.hasScaleAnomaly,
        yoyGrowthPct: yoy,
      };
    });
  }, [annualSeries, previewS1239Crores]);

  const hasScaleAnomaly = useMemo(
    () => annualSeries.some((p) => p.hasScaleAnomaly),
    [annualSeries]
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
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

        {showToggle && (
          <button
            type="button"
            onClick={togglePreview}
            aria-pressed={previewS1239Crores}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              previewS1239Crores
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
            }`}
          >
            <AlertTriangle
              className={`h-3 w-3 ${
                previewS1239Crores ? "text-amber-300" : "text-rose-600"
              }`}
            />
            {previewS1239Crores
              ? "Previewing S1239 as Crores"
              : "Preview S1239 as Crores"}
          </button>
        )}
      </div>

      {hasScaleAnomaly && (
        <div
          role="note"
          aria-label="FY 2023-24 unit warning"
          className="flex items-start gap-2 rounded-sm border border-amber-200 bg-amber-50/70 px-2.5 py-2 text-xs leading-snug text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <div className="min-w-0">
            <span className="font-mono font-semibold text-zinc-950">
              FY 2023-24
            </span>{" "}
            <span className="text-amber-900">
              — Unit under review: may be ₹8.91 Cr
            </span>{" "}
            <span className="text-[11px] text-zinc-600">
              (filed value ₹8.91 L unchanged)
            </span>
          </div>
        </div>
      )}

      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartView === "revenue_profit" ? (
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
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
              {hasScaleAnomaly && (
                <ReferenceLine
                  x="2023-24"
                  stroke="#D97706"
                  strokeDasharray="3 3"
                />
              )}
              <Tooltip
                content={<CustomTooltip />}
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
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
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
              <Tooltip content={<CustomTooltip />} />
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
    </div>
  );
}
