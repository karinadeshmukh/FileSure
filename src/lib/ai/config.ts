export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

const DEPRECATED_GEMINI_MODELS = new Set([
  "gemini-2.5-flash",
  "gemini-3.5-flash",
]);

export function getGeminiModel(): string {
  const envModel = process.env.GEMINI_MODEL?.trim();
  if (envModel && DEPRECATED_GEMINI_MODELS.has(envModel)) {
    console.warn(
      `[FileSure AI] Ignoring deprecated GEMINI_MODEL="${envModel}"; using "${DEFAULT_GEMINI_MODEL}".`
    );
    return DEFAULT_GEMINI_MODEL;
  }
  return envModel || DEFAULT_GEMINI_MODEL;
}
