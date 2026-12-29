import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { RawFilingsDatasetSchema } from "@/lib/filings/schema";
import { normalizeFilingsDataset } from "@/lib/filings/normalize";
import { buildCompanyIntelligence } from "@/lib/filings/analytics";
import { serializeCompanyIntelligenceForAi } from "@/lib/ai/company-context";
import {
  createNewConversation,
  deriveConversationTitle,
} from "@/lib/ai/conversations";
import { buildSystemInstruction } from "@/lib/ai/prompts";
import { POST } from "@/app/api/ai/chat/route";
import { OFFICIAL_TEST_DATASET } from "./fixtures";

describe("FileSure AI context and conversation helpers", () => {
  it("serializes company intelligence accurately including gaps and anomalies", () => {
    const parsed = RawFilingsDatasetSchema.parse(OFFICIAL_TEST_DATASET);
    const intelligence = buildCompanyIntelligence(
      normalizeFilingsDataset(parsed)
    );
    const context = serializeCompanyIntelligenceForAi(intelligence);

    expect(context).toContain("Tarangini Packaging Private Limited");
    expect(context).toContain("FY 2020-21: MISSING");
    expect(context).toContain("S1239");
    expect(context).toContain("CRITICAL SCALE ANOMALY");
    expect(context).toContain("CRITICAL CHRONOLOGICAL CONFLICT");
    expect(context).toContain("₹11.25 Cr");
  });

  it("derives clean conversation titles and creates conversations", () => {
    expect(deriveConversationTitle("   Analyze   revenue   growth  ")).toBe(
      "Analyze revenue growth"
    );
    expect(
      deriveConversationTitle(
        "This is a very long business intelligence query that should be truncated cleanly"
      ).endsWith("…")
    ).toBe(true);

    const conv = createNewConversation("tarangini-packaging");
    expect(conv.companyId).toBe("tarangini-packaging");
    expect(conv.messages).toHaveLength(0);
    expect(conv.title).toBe("New Chat");
  });

  it("builds system instruction with optional company context", () => {
    const base = buildSystemInstruction();
    expect(base).toContain("You are FileSure AI");
    const withCtx = buildSystemInstruction("Company: Test Corp");
    expect(withCtx).toContain("SUPPLIED FILESURE COMPANY INTELLIGENCE CONTEXT:");
    expect(withCtx).toContain("Company: Test Corp");
  });
});

describe("POST /api/ai/chat validation and error handling", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it("rejects empty messages with 400", async () => {
    const req = new Request("http://localhost:3000/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "   " }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: string };
    expect(json.error).toContain("empty");
  });

  it("returns 503 with clear message when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    const req = new Request("http://localhost:3000/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: "Analyze this company" }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(503);
    const json = (await res.json()) as { error: string };
    expect(json.error).toContain("GEMINI_API_KEY");
  });
});
