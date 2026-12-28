"use client";

import { AlertTriangle, ArrowUpRight, CheckCircle2, MinusCircle, TrendingDown } from "lucide-react";
import type { StoryChapter } from "@/lib/filings/analytics";

interface ExecutiveInsightsProps {
  chapters: StoryChapter[];
  onInspectFiling: (filingId: string) => void;
}

const SENTIMENT_ICON = {
  neutral: MinusCircle,
  positive: CheckCircle2,
  warning: AlertTriangle,
  negative: TrendingDown,
};

const SENTIMENT_COLOR = {
  neutral: "text-zinc-500",
  positive: "text-emerald-600",
  warning: "text-amber-600",
  negative: "text-rose-600",
};

export function ExecutiveInsights({
  chapters,
  onInspectFiling,
}: ExecutiveInsightsProps) {
  return (
    <aside
      id="story"
      className="flex flex-col border-t border-zinc-200 pt-5 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0"
    >
      <div className="flex items-baseline justify-between border-b border-zinc-200 pb-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
            60-Second Company Story
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Chronological synthesis grounded in verified filings
          </p>
        </div>
        <span className="font-mono text-[11px] text-zinc-400">
          {chapters.length} chapters
        </span>
      </div>

      <div className="divide-y divide-zinc-200">
        {chapters.map((chapter) => {
          const Icon = SENTIMENT_ICON[chapter.sentiment];
          return (
            <article key={chapter.id} className="py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${SENTIMENT_COLOR[chapter.sentiment]}`}
                  />
                  <h3 className="text-[13px] font-semibold text-zinc-900">
                    {chapter.title}
                  </h3>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
                  {chapter.period}
                </span>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                {chapter.summary}
              </p>

              {chapter.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {chapter.citations.map((c) => (
                    <button
                      key={c.filingId}
                      type="button"
                      onClick={() => onInspectFiling(c.filingId)}
                      className="inline-flex items-center gap-0.5 rounded-sm border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:bg-zinc-100 hover:text-zinc-950"
                    >
                      {c.label}
                      <ArrowUpRight className="h-2.5 w-2.5 text-zinc-400" />
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </aside>
  );
}
