import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { PageHeader } from "@/components/ui/PageHeader";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";
import { FileSureAiWorkspace } from "@/components/ai/FileSureAiWorkspace";

async function AiAssistantContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { config, intelligence } = bundle;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Business Intelligence Assistant"
        title="FileSure AI"
        description={`Conversational corporate research and financial analysis powered by Google Gemini, grounded in ${intelligence.companyName}'s verified filings.`}
      />

      <FileSureAiWorkspace
        companyId={config.id}
        companyName={intelligence.companyName}
        shortName={config.shortName}
      />
    </div>
  );
}

export default function FileSureAiPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="detail" />}>
      <AiAssistantContent params={params} />
    </Suspense>
  );
}
