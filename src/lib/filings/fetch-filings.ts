import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import {
  DEFAULT_COMPANY_ID,
  getCompanyConfig,
  type CompanySourceConfig,
} from "@/lib/companies/registry";
import { RawFilingsDatasetSchema } from "./schema";
import { normalizeFilingsDataset } from "./normalize";
import {
  buildCompanyIntelligence,
  type CompanyIntelligence,
} from "./analytics";

export interface CompanyIntelligenceBundle {
  config: CompanySourceConfig;
  intelligence: CompanyIntelligence;
  fetchedAtIso: string;
}

async function loadCachedCompanyIntelligence(
  companyId: string
): Promise<CompanyIntelligenceBundle | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("filings", `company-${companyId}`);

  const config = getCompanyConfig(companyId);
  if (!config) return null;

  const response = await fetch(config.dataSourceUrl);

  if (!response.ok) {
    throw new Error(
      `Failed to fetch filings dataset (${response.status} ${response.statusText})`
    );
  }

  const json: unknown = await response.json();
  const parsed = RawFilingsDatasetSchema.safeParse(json);

  if (!parsed.success) {
    throw new Error(
      `Filings dataset failed schema validation: ${parsed.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`
    );
  }

  const normalized = normalizeFilingsDataset(parsed.data);
  return {
    config,
    intelligence: buildCompanyIntelligence(normalized),
    fetchedAtIso: new Date().toISOString(),
  };
}

/**
 * Fetches, validates, normalizes, and aggregates company filings on the server
 * for a given company ID. Uses Next.js Cache Components + React cache().
 */
export const getCompanyIntelligenceById = cache(
  async (companyId: string): Promise<CompanyIntelligenceBundle | null> => {
    return loadCachedCompanyIntelligence(companyId);
  }
);

export const getDefaultCompanyIntelligence = cache(async () => {
  const bundle = await loadCachedCompanyIntelligence(DEFAULT_COMPANY_ID);
  if (!bundle) {
    throw new Error("Default company configuration missing");
  }
  return bundle.intelligence;
});
