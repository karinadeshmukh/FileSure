import { getCompanyIntelligence } from "@/lib/filings/fetch-filings";
import { DashboardClient } from "@/components/DashboardClient";

export default async function HomePage() {
  const intelligence = await getCompanyIntelligence();
  return <DashboardClient intelligence={intelligence} />;
}
