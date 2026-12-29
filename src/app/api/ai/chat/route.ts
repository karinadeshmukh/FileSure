import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { serializeCompanyIntelligenceForAi } from "@/lib/ai/company-context";
import { buildSystemInstruction } from "@/lib/ai/prompts";

const ChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "Message cannot be empty").max(8000),
});

const ChatRequestSchema = z.object({
  messages: z
    .array(ChatMessageSchema)
    .min(1, "At least one message is required")
    .max(40, "Conversation turn limit reached; please start a new chat."),
  companyId: z.string().min(1).optional(),
  attachCompanyContext: z.boolean().optional().default(true),
});

const MODEL_NAME = "gemini-2.5-flash";
const REQUEST_TIMEOUT_MS = 45_000;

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

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key") {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY is not configured. Add a valid Google Gemini API key to .env.local (or Vercel environment variables) to enable FileSure AI.",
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
    } catch {
      // Proceed without company context if upstream filings fetch fails
    }
  }

  const contents = parsed.data.messages.map((m) => ({
    role: m.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: m.content }],
  }));

  const ai = new GoogleGenAI({ apiKey });
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), REQUEST_TIMEOUT_MS);

  try {
    const stream = await ai.models.generateContentStream({
      model: MODEL_NAME,
      contents,
      config: {
        systemInstruction: buildSystemInstruction(companyContext),
        temperature: 0.4,
        maxOutputTokens: 4096,
        abortSignal: abortController.signal,
      },
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.text;
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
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
    const message = err instanceof Error ? err.message : String(err);

    if (abortController.signal.aborted) {
      return NextResponse.json(
        { error: "The Gemini API request timed out. Please try again." },
        { status: 504 }
      );
    }
    if (/429|quota|rate limit|resource_exhausted/i.test(message)) {
      return NextResponse.json(
        {
          error:
            "Gemini API rate limit or quota exceeded. Please wait a moment and try again.",
        },
        { status: 429 }
      );
    }
    if (/401|403|api key|permission|unauthenticated/i.test(message)) {
      return NextResponse.json(
        {
          error:
            "Gemini API authentication failed. Verify your GEMINI_API_KEY in .env.local.",
        },
        { status: 401 }
      );
    }
    return NextResponse.json(
      {
        error:
          "FileSure AI is temporarily unavailable. Please verify your network connection and Gemini API configuration.",
      },
      { status: 502 }
    );
  }
}
