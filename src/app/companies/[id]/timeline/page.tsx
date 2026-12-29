import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { PageHeader } from "@/components/ui/PageHeader";
import { TimelineExplorer } from "@/components/timeline/TimelineExplorer";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function TimelineContent({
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
        eyebrow="Chronological History"
        title="Corporate Timeline"
        description="Complete chronological sequence of filings sorted by normalized ISO filing date, with category filters and anomaly indicators."
      />

      <TimelineExplorer companyId={id} filings={bundle.intelligence.filings} />
    </div>
  );
}

export default function CorporateTimelinePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="detail" />}>
      <TimelineContent params={params} />
    </Suspense>
  );
}
