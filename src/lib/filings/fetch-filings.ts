import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { RawFilingsDatasetSchema } from "./schema";
import { normalizeFilingsDataset } from "./normalize";
import {
  buildCompanyIntelligence,
  type CompanyIntelligence,
} from "./analytics";

export const FILINGS_DATA_URL =
  "https://careers.filesure.in/public/data/filings.json";

async function loadCachedCompanyIntelligence(): Promise<CompanyIntelligence> {
  "use cache";
  cacheLife("hours");
  cacheTag("filings");

  const response = await fetch(FILINGS_DATA_URL);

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
  return buildCompanyIntelligence(normalized);
}

/**
 * Fetches, validates, normalizes, and aggregates company filings on the server.
 * Uses Next.js Cache Components ('use cache' + cacheLife('hours') + cacheTag('filings'))
 * and React cache() to avoid redundant fetches or recalculations.
 */
export const getCompanyIntelligence = cache(loadCachedCompanyIntelligence);
