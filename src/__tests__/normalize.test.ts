import { describe, expect, it } from "vitest";
import { RawFilingsDatasetSchema } from "@/lib/filings/schema";
import { normalizeFilingsDataset } from "@/lib/filings/normalize";
import { formatINR, parseFilingDate, toRupees } from "@/lib/filings/units";
import { OFFICIAL_TEST_DATASET } from "./fixtures";

describe("units and date parsing", () => {
  it("converts mixed INR units accurately to integer rupees", () => {
    expect(toRupees(1840000, "rupees")).toBe(1_840_000);
    expect(toRupees(96.4, "lakhs")).toBe(9_640_000);
    expect(toRupees(6.38, "crores")).toBe(63_800_000);
    expect(toRupees(412.9, "lakhs")).toBe(41_290_000);
  });

  it("parses both ISO and DD/MM/YYYY dates and rejects invalid dates", () => {
    expect(parseFilingDate("2019-10-29")).toEqual({
      iso: "2019-10-29",
      originalFormat: "iso",
      wasNormalized: false,
    });
    expect(parseFilingDate("29/10/2019")).toEqual({
      iso: "2019-10-29",
      originalFormat: "dmy",
      wasNormalized: true,
    });
    expect(() => parseFilingDate("31/02/2019")).toThrow();
  });

  it("formats null values as em-dash and formats Indian numbering", () => {
    expect(formatINR(null)).toBe("—");
    expect(formatINR(112460000, { compact: true })).toBe("₹11.25 Cr");
    expect(formatINR(-310000, { compact: true })).toBe("-₹3.10 L");
    expect(formatINR(100000)).toBe("₹1,00,000");
  });
});

describe("normalizeFilingsDataset", () => {
  it("validates the official dataset with Zod and deduplicates S1081", () => {
    const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
    const result = normalizeFilingsDataset(parsed);

    expect(result.rawCount).toBe(19);
    expect(result.uniqueCount).toBe(18);

    const s1081 = result.filings.find((f) => f.id === "S1081");
    expect(s1081).toBeDefined();
    expect(s1081?.isDuplicateMerged).toBe(true);
    expect(s1081?.rawRecords).toHaveLength(2);
    expect(s1081?.filedDate).toBe("2019-10-29");
    expect(s1081?.dateFormatNormalized).toBe(true);
  });

  it("resolves revised FY 2021-22 accounts (S1171 supersedes S1166)", () => {
    const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
    const result = normalizeFilingsDataset(parsed);

    const s1166 = result.filings.find((f) => f.id === "S1166");
    const s1171 = result.filings.find((f) => f.id === "S1171");

    expect(s1166?.status).toBe("superseded");
    expect(s1166?.supersededBy).toBe("S1171");
    expect(s1171?.status).toBe("revised");
    expect(s1171?.supersedes).toBe("S1166");
    expect(s1171?.revenueInr).toBe(41_290_000);
    expect(s1171?.profitInr).toBe(2_980_000);
  });

  it("flags S1239 unit anomaly without silently mutating reported value", () => {
    const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
    const result = normalizeFilingsDataset(parsed);

    const s1239 = result.filings.find((f) => f.id === "S1239");
    expect(s1239?.hasAnomaly).toBe(true);
    expect(s1239?.revenueInr).toBe(891_000); // preserved as 8.91 lakhs
    expect(s1239?.originalUnit).toBe("lakhs");

    const unitIssue = result.issues.find(
      (i) => i.category === "suspected_unit_mismatch"
    );
    expect(unitIssue?.severity).toBe("critical");
    expect(unitIssue?.affectedFilingIds).toContain("S1239");
  });

  it("flags chronological conflict between S1190 loan repaid and S1102 loan registered", () => {
    const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
    const result = normalizeFilingsDataset(parsed);

    const chronoIssue = result.issues.find(
      (i) => i.category === "chronological_conflict"
    );
    expect(chronoIssue).toBeDefined();
    expect(chronoIssue?.severity).toBe("critical");
    expect(chronoIssue?.affectedFilingIds).toEqual(["S1102", "S1190"]);
  });

  it("detects missing FY 2020-21 and out-of-order ID sequence S1129 vs S1130", () => {
    const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
    const result = normalizeFilingsDataset(parsed);

    const missingFy = result.issues.find(
      (i) => i.category === "missing_financial_year"
    );
    expect(missingFy?.affectedFinancialYears).toEqual(["2020-21"]);

    const idSeq = result.issues.find(
      (i) => i.category === "id_sequence_mismatch"
    );
    expect(idSeq?.affectedFilingIds).toEqual(["S1129", "S1130"]);
  });
});
