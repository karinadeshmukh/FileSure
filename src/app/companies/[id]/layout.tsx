import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { AppShell } from "@/components/layout/AppShell";
import { ShellSkeleton } from "@/components/ui/RouteSkeleton";

async function CompanyShell({
  params,
  children,
}: {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);

  if (!bundle) {
    notFound();
  }

  const { config, intelligence } = bundle;

  return (
    <AppShell
      companyId={config.id}
      companyName={intelligence.companyName}
      shortName={config.shortName}
      isDemo={config.isDemo}
      totalIssuesCount={intelligence.kpis.totalIssuesCount}
      criticalIssuesCount={intelligence.kpis.criticalIssuesCount}
    >
      {children}
    </AppShell>
  );
}

export default function CompanyLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ShellSkeleton>{children}</ShellSkeleton>}>
      <CompanyShell params={params}>{children}</CompanyShell>
    </Suspense>
  );
}
