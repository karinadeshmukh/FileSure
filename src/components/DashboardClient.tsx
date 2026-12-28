"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CompanyIntelligence } from "@/lib/filings/analytics";
import { serializeFilingsToCsv } from "@/lib/filings/csv";
import { formatDisplayDate } from "@/lib/filings/units";
import { AppShell } from "./layout/AppShell";
import { KpiStrip } from "./sections/KpiStrip";
import { FinancialPerformance } from "./sections/FinancialPerformance";
import { ExecutiveInsights } from "./sections/ExecutiveInsights";
import { CompanyOverview } from "./sections/CompanyOverview";
import { CorporateTimeline } from "./sections/CorporateTimeline";
import { FilingExplorer } from "./sections/FilingExplorer";
import { DataQualitySection } from "./sections/DataQualitySection";
import { FilingInspectorDrawer } from "./FilingInspectorDrawer";
import { Badge } from "./ui/Badge";

export function DashboardClient({
  intelligence,
}: {
  intelligence: CompanyIntelligence;
}) {
  const [selectedFilingId, setSelectedFilingId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedFiling = useMemo(
    () =>
      selectedFilingId
        ? intelligence.filings.find((f) => f.id === selectedFilingId) ?? null
        : null,
    [intelligence.filings, selectedFilingId]
  );

  const focusSearch = () => {
    const explorer = document.getElementById("explorer");
    if (explorer) {
      explorer.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 250);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        focusSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleExportAllCsv = () => {
    const csv = serializeFilingsToCsv(intelligence.filings);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "tarangini-packaging-filings-normalized.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell
      companyName={intelligence.companyName}
      incorporationDate={intelligence.overview.incorporationDate}
      totalIssuesCount={intelligence.kpis.totalIssuesCount}
      criticalIssuesCount={intelligence.kpis.criticalIssuesCount}
      onExportCsv={handleExportAllCsv}
      onFocusSearch={focusSearch}
    >
      <div className="space-y-10">
        {/* Company Header Band */}
        <section id="overview" className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Corporate Intelligence Profile
                </span>
                {intelligence.datasetNote && (
                  <Badge tone="neutral">Synthetic Dataset</Badge>
                )}
              </div>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl">
                {intelligence.companyName}
              </h1>
              <p className="mt-1 text-xs text-zinc-500 tabular-nums">
                Incorporated{" "}
                {intelligence.overview.incorporationDate
                  ? formatDisplayDate(intelligence.overview.incorporationDate)
                  : "—"}
                {" · "}
                {intelligence.rawCount} raw records normalized to{" "}
                {intelligence.uniqueCount} unique filings (FY 2016-17 – FY
                2024-25)
              </p>
            </div>
          </div>

          <KpiStrip kpis={intelligence.kpis} />
        </section>

        {/* Asymmetric 65 / 35 Analytical Split */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <FinancialPerformance
              annualSeries={intelligence.annualSeries}
              onInspectFiling={setSelectedFilingId}
            />
          </div>
          <div className="lg:col-span-4">
            <ExecutiveInsights
              chapters={intelligence.storyChapters}
              onInspectFiling={setSelectedFilingId}
            />
          </div>
        </div>

        <CompanyOverview
          companyName={intelligence.companyName}
          overview={intelligence.overview}
          onInspectFiling={setSelectedFilingId}
        />

        <CorporateTimeline
          filings={intelligence.filings}
          onInspectFiling={setSelectedFilingId}
        />

        <FilingExplorer
          filings={intelligence.filings}
          searchInputRef={searchInputRef}
          onInspectFiling={setSelectedFilingId}
        />

        <DataQualitySection
          issues={intelligence.issues}
          rawCount={intelligence.rawCount}
          uniqueCount={intelligence.uniqueCount}
          onInspectFiling={setSelectedFilingId}
        />
      </div>

      <FilingInspectorDrawer
        filing={selectedFiling}
        issues={intelligence.issues}
        onClose={() => setSelectedFilingId(null)}
        onSelectFilingId={setSelectedFilingId}
      />
    </AppShell>
  );
}
