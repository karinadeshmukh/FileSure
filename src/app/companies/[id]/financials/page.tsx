import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { PageHeader } from "@/components/ui/PageHeader";
import { FinancialsWorkspace } from "@/components/financials/FinancialsWorkspace";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function FinancialsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Financial Intelligence"
        title="Financial Statements & Performance"
        description="Normalized multi-year Profit & Loss performance with explicit distinction between source-reported values, INR-normalized figures, calculated margins/growth, and unavailable schedules."
        actions={
          <Link
            href={`/companies/${id}/financials/ratios`}
            className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Financial Ratios & Comparisons →
          </Link>
        }
      />

      <FinancialsWorkspace companyId={id} intelligence={bundle.intelligence} />
    </div>
  );
}

export default function FinancialsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="table" />}>
      <FinancialsContent params={params} />
    </Suspense>
  );
}
