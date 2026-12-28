import { describe, expect, it } from "vitest";
import { RawFilingsDatasetSchema } from "@/lib/filings/schema";
import { normalizeFilingsDataset } from "@/lib/filings/normalize";
import { buildCompanyIntelligence } from "@/lib/filings/analytics";
import { OFFICIAL_TEST_DATASET } from "./fixtures";

describe("buildCompanyIntelligence", () => {
  const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
  const intelligence = buildCompanyIntelligence(normalizeFilingsDataset(parsed));

  it("keeps FY 2020-21 as an explicit null gap and sets FY 2021-22 YoY growth to null", () => {
    const fy2020 = intelligence.annualSeries.find(
      (p) => p.financialYear === "2020-21"
    );
    const fy2021 = intelligence.annualSeries.find(
      (p) => p.financialYear === "2021-22"
    );

    expect(fy2020).toBeDefined();
    expect(fy2020?.isMissing).toBe(true);
    expect(fy2020?.revenueInr).toBeNull();
    expect(fy2020?.profitInr).toBeNull();

    expect(fy2021?.filingId).toBe("S1171");
    expect(fy2021?.status).toBe("revised");
    expect(fy2021?.yoyRevenueGrowthPct).toBeNull();
    expect(fy2021?.revisionContext?.supersededId).toBe("S1166");
  });

  it("computes accurate margins and alternate Crores preview for S1239", () => {
    const fy2024 = intelligence.annualSeries.find(
      (p) => p.financialYear === "2024-25"
    );
    expect(fy2024?.revenueInr).toBe(112_460_000);
    expect(fy2024?.profitInr).toBe(10_230_000);
    expect(fy2024?.marginPct).toBeCloseTo((10_230_000 / 112_460_000) * 100, 2);

    const fy2023 = intelligence.annualSeries.find(
      (p) => p.financialYear === "2023-24"
    );
    expect(fy2023?.hasScaleAnomaly).toBe(true);
    expect(fy2023?.altRevenueInr).toBe(89_100_000);
    expect(fy2023?.altProfitInr).toBe(7_700_000);
  });

  it("tracks directors and capital accurately", () => {
    expect(intelligence.kpis.activeDirectorsCount).toBe(2);
    expect(intelligence.overview.directors).toHaveLength(3);

    const arvind = intelligence.overview.directors.find(
      (d) => d.name === "Arvind Rao"
    );
    expect(arvind?.status).toBe("ceased");
    expect(arvind?.leftDate).toBe("2020-12-02");

    expect(intelligence.kpis.totalCapitalRaisedInr).toBe(4_600_000);
    expect(intelligence.kpis.latestShareholdersCount).toBe(5);
  });
});
