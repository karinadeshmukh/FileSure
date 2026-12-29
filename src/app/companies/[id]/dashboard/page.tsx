import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { formatDisplayDate, formatINR, formatPercent } from "@/lib/filings/units";
import { KpiStrip } from "@/components/sections/KpiStrip";
import { RevenueProfitChart } from "@/components/charts/RevenueProfitChart";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function DashboardContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { config, intelligence, fetchedAtIso } = bundle;
  const base = `/companies/${id}`;

  const latestFilings = [...intelligence.filings]
    .sort((a, b) => b.filedDate.localeCompare(a.filedDate))
    .slice(0, 5);

  const criticalIssues = intelligence.issues.filter(
    (i) => i.severity === "critical"
  );

  const recentEvents = [...intelligence.filings]
    .filter((f) => f.form !== "Accounts" && f.form !== "Annual return")
    .sort((a, b) => b.filedDate.localeCompare(a.filedDate))
    .slice(0, 4);

  const profitableYears = intelligence.annualSeries.filter(
    (a) => !a.isMissing && a.profitInr !== null && a.profitInr > 0
  ).length;
  const reportedYears = intelligence.annualSeries.filter(
    (a) => !a.isMissing
  ).length;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Executive Intelligence Dashboard"
        title={intelligence.companyName}
        description={`Incorporated ${
          intelligence.overview.incorporationDate
            ? formatDisplayDate(intelligence.overview.incorporationDate)
            : "—"
        } · ${config.entityType} · ${intelligence.rawCount} raw records normalized to ${intelligence.uniqueCount} unique filings.`}
        badge={
          config.isDemo
            ? { label: "Demonstration Dataset", tone: "neutral" }
            : undefined
        }
        actions={
          <>
            <Link
              href={`${base}/story`}
              className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950"
            >
              Read 60s Story
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={`${base}/filings`}
              className="inline-flex items-center gap-1.5 rounded-sm bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
            >
              Explore Filings
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <KpiStrip kpis={intelligence.kpis} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2.5">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">
                Revenue & Profit Trajectory
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                FY 2016-17 – FY 2024-25 · FY 2020-21 shown as explicit gap
              </p>
            </div>
            <Link
              href={`${base}/financials`}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-950"
            >
              Full Financials
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <RevenueProfitChart
            annualSeries={intelligence.annualSeries}
            height={270}
          />
        </section>

        <aside className="space-y-6 border-t border-zinc-200 pt-5 lg:col-span-4 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
          <div>
            <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
              <h2 className="text-sm font-semibold text-zinc-950">
                Financial Health Indicators
              </h2>
              <Link
                href={`${base}/financials/ratios`}
                className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
              >
                Ratios →
              </Link>
            </div>
            <dl className="divide-y divide-zinc-100 text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-500">Profitable Years</dt>
                <dd className="font-mono font-medium text-zinc-950 tabular-nums">
                  {profitableYears} of {reportedYears} reported FYs
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-500">Latest Net Margin</dt>
                <dd className="font-mono font-medium text-emerald-700 tabular-nums">
                  {formatPercent(intelligence.kpis.latestMarginPct)} (
                  {intelligence.kpis.latestFy})
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-500">Debt Status</dt>
                <dd className="font-medium text-amber-700">
                  ₹1.20 Cr Repaid (Date Conflict)
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-500">Missing Periods</dt>
                <dd className="font-mono font-medium text-zinc-900">
                  FY 2020-21
                </dd>
              </div>
            </dl>
          </div>

          <div>
            <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
              <h2 className="text-sm font-semibold text-zinc-950">
                Governance Summary
              </h2>
              <Link
                href={`${base}/directors`}
                className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
              >
                Directors →
              </Link>
            </div>
            <ul className="divide-y divide-zinc-100 text-xs">
              {intelligence.overview.directors.map((d) => (
                <li
                  key={d.name}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <div className="font-medium text-zinc-900">{d.name}</div>
                    <div className="text-[11px] text-zinc-500">{d.role}</div>
                  </div>
                  <Badge tone={d.status === "active" ? "positive" : "neutral"}>
                    {d.status === "active" ? "Active" : "Ceased"}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      <div className="grid grid-cols-1 gap-8 border-t border-zinc-200 pt-6 lg:grid-cols-3">
        <section className="space-y-3">
          <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
            <h2 className="text-sm font-semibold text-zinc-950">
              Critical Anomalies ({criticalIssues.length})
            </h2>
            <Link
              href={`${base}/data-quality`}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
            >
              Investigate →
            </Link>
          </div>
          <div className="space-y-2.5">
            {criticalIssues.map((issue) => (
              <Link
                key={issue.id}
                href={`${base}/data-quality?issue=${issue.id}`}
                className="block border-l-2 border-rose-500 bg-rose-50/40 p-3 text-xs transition-colors hover:bg-rose-50/80"
              >
                <div className="flex items-center gap-1.5 font-semibold text-zinc-950">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <span className="truncate">{issue.title}</span>
                </div>
                <p className="mt-1 line-clamp-2 text-zinc-600 leading-relaxed">
                  {issue.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
            <h2 className="text-sm font-semibold text-zinc-950">
              Recent Corporate Events
            </h2>
            <Link
              href={`${base}/timeline`}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
            >
              Timeline →
            </Link>
          </div>
          <ul className="divide-y divide-zinc-100 text-xs">
            {recentEvents.map((ev) => (
              <li key={ev.id} className="py-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-zinc-900">{ev.form}</span>
                  <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    {formatDisplayDate(ev.filedDate)}
                  </span>
                </div>
                <p className="mt-0.5 text-zinc-600 line-clamp-1">
                  {ev.summary}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3">
          <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
            <h2 className="text-sm font-semibold text-zinc-950">
              Latest Filings
            </h2>
            <Link
              href={`${base}/filings`}
              className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
            >
              All {intelligence.uniqueCount} →
            </Link>
          </div>
          <ul className="divide-y divide-zinc-100 text-xs">
            {latestFilings.map((f) => (
              <li key={f.id}>
                <Link
                  href={`${base}/filings?inspect=${f.id}`}
                  className="flex items-center justify-between py-2.5 transition-colors hover:bg-zinc-50"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-medium text-zinc-950">
                        {f.id}
                      </span>
                      <span className="text-zinc-700 truncate">{f.form}</span>
                      {f.hasAnomaly && (
                        <AlertTriangle className="h-3 w-3 shrink-0 text-rose-600" />
                      )}
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      {f.financialYear ? `FY ${f.financialYear} · ` : ""}
                      {formatDisplayDate(f.filedDate)}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-zinc-700 tabular-nums">
                    {f.revenueInr !== null
                      ? formatINR(f.revenueInr, { compact: true })
                      : f.amountInr !== null
                        ? formatINR(f.amountInr, { compact: true })
                        : "Inspect →"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="flex flex-col gap-2 border-t border-zinc-200 pt-4 text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>
            Cached via Next.js Cache Components (1h revalidation) · Snapshot:{" "}
            <span className="font-mono">{fetchedAtIso.slice(0, 19)}Z</span>
          </span>
        </div>
        <Link
          href={`${base}/audit`}
          className="font-medium text-zinc-700 underline decoration-zinc-300 underline-offset-2 hover:text-zinc-950"
        >
          View full audit & normalization provenance →
        </Link>
      </footer>
    </div>
  );
}

export default function CompanyDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="dashboard" />}>
      <DashboardContent params={params} />
    </Suspense>
  );
}
