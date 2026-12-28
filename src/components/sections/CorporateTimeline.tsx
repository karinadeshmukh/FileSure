"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, ArrowUpRight } from "lucide-react";
import type { NormalizedFiling } from "@/lib/filings/schema";
import { formatDisplayDate } from "@/lib/filings/units";
import { Badge } from "../ui/Badge";

interface CorporateTimelineProps {
  filings: NormalizedFiling[];
  onInspectFiling: (filingId: string) => void;
}

const MILESTONE_FORMS = new Set([
  "Incorporation",
  "Share allotment",
  "Loan registered",
  "Loan repaid",
  "Director left",
  "Director joined",
]);

export function CorporateTimeline({
  filings,
  onInspectFiling,
}: CorporateTimelineProps) {
  const [showAllFilings, setShowAllFilings] = useState(false);

  const events = useMemo(() => {
    const filtered = showAllFilings
      ? filings
      : filings.filter((f) => MILESTONE_FORMS.has(f.form));
    return [...filtered].sort((a, b) => a.filedDate.localeCompare(b.filedDate));
  }, [filings, showAllFilings]);

  return (
    <section id="timeline" className="space-y-4">
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
            Corporate Timeline
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Chronological sequence of incorporation, equity, debt, and board
            events.
          </p>
        </div>

        <div className="inline-flex rounded-sm border border-zinc-200 bg-zinc-50 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setShowAllFilings(false)}
            className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
              !showAllFilings
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Key Milestones ({filings.filter((f) => MILESTONE_FORMS.has(f.form)).length})
          </button>
          <button
            type="button"
            onClick={() => setShowAllFilings(true)}
            className={`rounded-sm px-2.5 py-1 font-medium transition-colors ${
              showAllFilings
                ? "bg-white text-zinc-950 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            All Filings ({filings.length})
          </button>
        </div>
      </div>

      <ol className="relative ml-2 border-l border-zinc-200 pl-6 space-y-5 py-1">
        {events.map((item) => {
          const isChronoConflict = item.anomalyIds.some((id) =>
            id.startsWith("dq-chrono-")
          );
          return (
            <li key={item.id} className="relative">
              <span
                className={`absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                  item.hasAnomaly
                    ? "bg-rose-600"
                    : item.status === "revised"
                      ? "bg-indigo-600"
                      : "bg-zinc-900"
                }`}
              />
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-zinc-500 tabular-nums">
                    {formatDisplayDate(item.filedDate)}
                  </span>
                  <span className="text-xs font-semibold text-zinc-950">
                    {item.form}
                  </span>
                  {item.financialYear && (
                    <span className="font-mono text-[11px] text-zinc-500">
                      FY {item.financialYear}
                    </span>
                  )}
                  {isChronoConflict && (
                    <Badge tone="critical">
                      <AlertTriangle className="h-3 w-3" />
                      Chronology Conflict
                    </Badge>
                  )}
                  {item.status === "superseded" && (
                    <Badge tone="warning">Superseded</Badge>
                  )}
                  {item.status === "revised" && (
                    <Badge tone="accent">Revised</Badge>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onInspectFiling(item.id)}
                  className="inline-flex items-center gap-0.5 self-start font-mono text-[11px] font-medium text-zinc-600 hover:text-zinc-950"
                >
                  {item.id}
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>

              <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                {item.summary}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
