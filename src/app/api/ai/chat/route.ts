import { NextResponse } from "next/server";
import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { serializeCompanyIntelligenceForAi } from "@/lib/ai/company-context";
import { buildSystemInstruction } from "@/lib/ai/prompts";
import { getGeminiModel } from "@/lib/ai/config";

const ChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "Message cannot be empty").max(8000),
});

const ChatRequestSchema = z
  .object({
    messages: z
      .array(ChatMessageSchema)
      .min(1, "At least one message is required")
      .max(40, "Conversation turn limit reached; please start a new chat."),
    companyId: z.string().min(1).optional(),
    attachCompanyContext: z.boolean().optional().default(true),
  })
  .refine((data) => data.messages[data.messages.length - 1]?.role === "user", {
    message: "The final message in the conversation must be from the user.",
  });

const REQUEST_TIMEOUT_MS = 45_000;

function sanitizeErrorMessage(raw: string, apiKey?: string): string {
  let clean = raw.replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_KEY]");
  if (apiKey && apiKey.length > 6) {
    clean = clean.split(apiKey).join("[REDACTED_KEY]");
  }
  return clean;
}

function extractGeminiError(
  err: unknown,
  apiKey?: string
): { status: number; message: string } {
  if (err instanceof ApiError) {
    return {
      status: err.status || 502,
      message: sanitizeErrorMessage(err.message, apiKey),
    };
  }
  const maybeStatus =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  const rawMessage = err instanceof Error ? err.message : String(err);
  return {
    status:
      !Number.isNaN(maybeStatus) && maybeStatus >= 400 && maybeStatus < 600
        ? maybeStatus
        : 502,
    message: sanitizeErrorMessage(rawMessage, apiKey),
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = ChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? "Invalid request.";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }

  const apiKey =
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key") {
    console.error("[FileSure AI] Missing GEMINI_API_KEY environment variable.");
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add a valid Google Gemini API key to .env.local (or Vercel Environment Variables) and redeploy.",
      },
      { status: 503 }
    );
  }

  let companyContext: string | undefined;
  if (parsed.data.companyId && parsed.data.attachCompanyContext) {
    try {
      const bundle = await getCompanyIntelligenceById(parsed.data.companyId);
      if (bundle) {
        companyContext = serializeCompanyIntelligenceForAi(bundle.intelligence);
      }
    } catch (ctxErr) {
      console.warn(
        "[FileSure AI] Failed to load company context; continuing without it:",
        ctxErr instanceof Error ? ctxErr.message : String(ctxErr)
      );
    }
  }

  const contents = parsed.data.messages.map((m) => ({
    role: m.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: m.content }],
  }));

  const model = getGeminiModel();
  const ai = new GoogleGenAI({ apiKey });
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), REQUEST_TIMEOUT_MS);

  console.info("[FileSure AI] Dispatching Gemini request:", {
    model,
    messageCount: parsed.data.messages.length,
    hasCompanyContext: Boolean(companyContext),
  });

  try {
    const stream = await ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction: buildSystemInstruction(companyContext),
        maxOutputTokens: 4096,
        abortSignal: abortController.signal,
      },
    });

    // Pull the first chunk inside try/catch so handshake/API errors return structured JSON
    const iterator = stream[Symbol.asyncIterator]();
    const firstResult = await iterator.next();

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          if (!firstResult.done && firstResult.value?.text) {
            controller.enqueue(encoder.encode(firstResult.value.text));
          }
          while (true) {
            const { value, done } = await iterator.next();
            if (done) break;
            if (value?.text) {
              controller.enqueue(encoder.encode(value.text));
            }
          }
          console.info("[FileSure AI] Gemini response stream completed:", {
            model,
            status: 200,
          });
          controller.close();
        } catch (streamErr) {
          const { status, message } = extractGeminiError(streamErr, apiKey);
          console.error("[FileSure AI] Stream error:", {
            model,
            status,
            message,
          });
          controller.enqueue(
            encoder.encode(`\n\n[Stream interrupted (${status}): ${message}]`)
          );
          controller.close();
        } finally {
          clearTimeout(timeout);
        }
      },
      cancel() {
        clearTimeout(timeout);
        abortController.abort();
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err: unknown) {
    clearTimeout(timeout);

    if (abortController.signal.aborted) {
      console.error("[FileSure AI] Request timed out:", {
        model,
        timeoutMs: REQUEST_TIMEOUT_MS,
      });
      return NextResponse.json(
        { error: "The Gemini API request timed out. Please try again." },
        { status: 504 }
      );
    }

    const { status, message } = extractGeminiError(err, apiKey);
    console.error("[FileSure AI] Gemini API failure:", {
      model,
      status,
      message,
      messageCount: parsed.data.messages.length,
    });

    if (
      status === 404 ||
      /no longer available|not found|unsupported|deprecated/i.test(message)
    ) {
      return NextResponse.json(
        {
          error: `Configured Gemini model "${model}" is unavailable or unsupported (HTTP ${status}): ${message}`,
        },
        { status: 404 }
      );
    }

    if (status === 429 || /quota|rate limit|resource_exhausted/i.test(message)) {
      return NextResponse.json(
        {
          error: `Gemini API rate limit or quota exceeded (HTTP ${status}): ${message}`,
        },
        { status: 429 }
      );
    }

    if (
      status === 401 ||
      status === 403 ||
      /api[_\s]?key|permission|unauthenticated/i.test(message)
    ) {
      return NextResponse.json(
        {
          error: `Gemini API authentication failed (HTTP ${status}): ${message}`,
        },
        { status: status === 403 ? 403 : 401 }
      );
    }

    return NextResponse.json(
      {
        error: `Gemini API error (HTTP ${status}): ${message}`,
      },
      { status }
    );
  }
}
