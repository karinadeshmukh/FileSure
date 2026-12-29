import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Database, FileCheck2 } from "lucide-react";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { PageHeader } from "@/components/ui/PageHeader";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function AuditContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { config, intelligence, fetchedAtIso } = bundle;
  const base = `/companies/${id}`;

  const supersededCount = intelligence.filings.filter(
    (f) => f.status === "superseded"
  ).length;
  const activeAccountsCount = intelligence.annualSeries.filter(
    (a) => !a.isMissing
  ).length;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Lineage & Methodology"
        title="Audit Provenance & Normalization Rules"
        description="Complete record reconciliation, data-freshness metadata, and deterministic transformation rules applied to raw corporate filings."
      />

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="border border-zinc-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <Database className="h-3.5 w-3.5" />
            Source & Cache Freshness
          </div>
          <dl className="divide-y divide-zinc-100 text-xs">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-zinc-500">Source Endpoint</dt>
              <dd className="font-mono text-zinc-900 break-all text-right">
                {config.dataSourceUrl}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-zinc-500">Dataset Classification</dt>
              <dd className="text-zinc-900">
                {config.isDemo ? "Demonstration Dataset" : "Production"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-zinc-500">Caching Strategy</dt>
              <dd className="font-mono text-zinc-900">
                Next.js Cache Components (1h)
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-zinc-500">Last Normalized Snapshot</dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {fetchedAtIso}
              </dd>
            </div>
          </dl>
        </div>

        <div className="border border-zinc-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
            <FileCheck2 className="h-3.5 w-3.5" />
            Record Reconciliation
          </div>
          <dl className="divide-y divide-zinc-100 text-xs tabular-nums">
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Raw Source Records</dt>
              <dd className="font-mono font-semibold text-zinc-950">
                {intelligence.rawCount}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Duplicate IDs Merged (S1081)</dt>
              <dd className="font-mono text-amber-700">
                -{intelligence.rawCount - intelligence.uniqueCount}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Unique Normalized Filings</dt>
              <dd className="font-mono font-semibold text-zinc-950">
                {intelligence.uniqueCount}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Superseded Accounts (S1166)</dt>
              <dd className="font-mono text-zinc-700">{supersededCount}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Canonical Annual Accounts</dt>
              <dd className="font-mono font-semibold text-zinc-950">
                {activeAccountsCount} (plus 1 missing FY gap)
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-950">
          Deterministic Normalization Rules
        </h2>
        <div className="divide-y divide-zinc-200 border-y border-zinc-200 text-xs">
          {[
            {
              rule: "Monetary Unit Normalization",
              detail:
                "All Accounts figures in rupees (×1), lakhs (×100,000), and crores (×10,000,000) are converted to exact integer INR rupees. Original units and values are retained per record.",
            },
            {
              rule: "Date Standardization",
              detail:
                "Both YYYY-MM-DD and DD/MM/YYYY formats are calendar-validated and normalized to ISO 8601 (YYYY-MM-DD) for chronological sorting while preserving original date strings.",
            },
            {
              rule: "Revised Statement Resolution",
              detail:
                "When multiple Accounts filings share a financial year, the latest revised filing (e.g., S1171 for FY 2021-22) is selected as canonical; earlier filings (S1166) are marked Superseded.",
            },
            {
              rule: "Missing Period Integrity",
              detail:
                "Absent financial years (FY 2020-21) are represented as explicit null gaps—never zeroed or interpolated. Subsequent YoY growth (FY 2021-22) is marked unavailable (—).",
            },
            {
              rule: "Non-Destructive Anomaly Flagging",
              detail:
                "Suspected unit mislabelling (S1239) and chronological conflicts (S1190 vs S1102) are never silently corrected; they are flagged in-place with full supporting evidence.",
            },
          ].map((item) => (
            <div key={item.rule} className="flex items-start gap-2.5 py-3.5">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <div>
                <div className="font-semibold text-zinc-950">{item.rule}</div>
                <p className="mt-0.5 leading-relaxed text-zinc-600">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3 text-xs">
        <Link
          href={`${base}/data-quality`}
          className="rounded-sm bg-zinc-950 px-3 py-1.5 font-medium text-white hover:bg-zinc-800"
        >
          Open Anomaly Investigation →
        </Link>
        <Link
          href={`${base}/filings`}
          className="rounded-sm border border-zinc-200 bg-white px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Browse Raw Filings
        </Link>
      </div>
    </div>
  );
}

export default function AuditProvenancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="detail" />}>
      <AuditContent params={params} />
    </Suspense>
  );
}
