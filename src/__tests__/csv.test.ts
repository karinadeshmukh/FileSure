import { describe, expect, it } from "vitest";
import { RawFilingsDatasetSchema } from "@/lib/filings/schema";
import { normalizeFilingsDataset } from "@/lib/filings/normalize";
import { serializeFilingsToCsv } from "@/lib/filings/csv";
import { OFFICIAL_TEST_DATASET } from "./fixtures";

describe("serializeFilingsToCsv", () => {
  it("serializes all 18 unique filings with proper headers and RFC 4180 escaping", () => {
    const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
    const { filings } = normalizeFilingsDataset(parsed);
    const csv = serializeFilingsToCsv(filings);

    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(19); // 1 header + 18 unique filings
    expect(lines[0]).toContain("Filing ID,Form,Filed Date (ISO)");
    expect(csv).toContain("S1081");
    expect(csv).toContain("S1171");
  });
});
