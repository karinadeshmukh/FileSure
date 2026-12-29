import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataQualityWorkspace } from "@/components/data-quality/DataQualityWorkspace";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function DataQualityContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { intelligence } = bundle;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Risk & Integrity"
        title="Data Quality & Anomaly Investigation"
        description={`Review all ${intelligence.issues.length} detected anomalies, duplicates, revised statements, and missing periods across ${intelligence.rawCount} raw filings.`}
      />

      <DataQualityWorkspace
        companyId={id}
        issues={intelligence.issues}
        filings={intelligence.filings}
      />
    </div>
  );
}

export default function DataQualityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="detail" />}>
      <DataQualityContent params={params} />
    </Suspense>
  );
}
