import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { PageHeader } from "@/components/ui/PageHeader";
import { DocumentWorkspace } from "@/components/filings/DocumentWorkspace";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function FilingsContent({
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
        eyebrow="Document Intelligence"
        title="Filing Explorer"
        description={`Search, filter, sort, and inspect all ${intelligence.uniqueCount} unique normalized filings (${intelligence.rawCount} raw records). Click any row to open the extracted-data and raw-JSON inspector.`}
      />

      <DocumentWorkspace
        companyId={id}
        filings={intelligence.filings}
        issues={intelligence.issues}
      />
    </div>
  );
}

export default function FilingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="table" />}>
      <FilingsContent params={params} />
    </Suspense>
  );
}
