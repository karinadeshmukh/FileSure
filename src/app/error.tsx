"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6">
      <div className="max-w-md border border-zinc-200 p-6 text-center">
        <AlertTriangle className="mx-auto h-6 w-6 text-rose-600" />
        <h2 className="mt-3 text-base font-semibold text-zinc-950">
          Unable to load company intelligence
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
          {error.message ||
            "An unexpected error occurred while fetching or normalizing filings."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 inline-flex items-center gap-1.5 rounded-sm bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    </div>
  );
}
