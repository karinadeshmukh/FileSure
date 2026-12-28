"use client";

import { AlertTriangle, ArrowUpRight, Info, ShieldAlert } from "lucide-react";
import type { DataQualityIssue } from "@/lib/filings/schema";
import { Badge } from "../ui/Badge";

interface DataQualitySectionProps {
  issues: DataQualityIssue[];
  rawCount: number;
  uniqueCount: number;
  onInspectFiling: (filingId: string) => void;
}

const SEVERITY_BADGE = {
  critical: { tone: "critical" as const, label: "Critical" },
  warning: { tone: "warning" as const, label: "Warning" },
  info: { tone: "neutral" as const, label: "Normalized" },
};

export function DataQualitySection({
  issues,
  rawCount,
  uniqueCount,
  onInspectFiling,
}: DataQualitySectionProps) {
  return (
    <section id="data-quality" className="space-y-4">
      <div className="flex flex-col gap-2 border-b border-zinc-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
            Data Quality & Audit Log
          </h2>
          <p className="mt-0.5 text-xs text-zinc-500">
            Transparent record of all anomalies, duplicates, revisions, and
            missing periods detected across {rawCount} raw records ({uniqueCount}{" "}
            unique filings).
          </p>
        </div>
        <div className="font-mono text-[11px] text-zinc-500 tabular-nums">
          {issues.filter((i) => i.severity === "critical").length} critical ·{" "}
          {issues.filter((i) => i.severity === "warning").length} warnings ·{" "}
          {issues.filter((i) => i.severity === "info").length} normalized
        </div>
      </div>

      <div className="divide-y divide-zinc-200 border-b border-zinc-200">
        {issues.map((issue) => {
          const badge = SEVERITY_BADGE[issue.severity];
          return (
            <div
              key={issue.id}
              className="grid grid-cols-1 gap-3 py-4 lg:grid-cols-12 lg:gap-6"
            >
              <div className="lg:col-span-4">
                <div className="flex items-center gap-2">
                  {issue.severity === "critical" ? (
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  ) : issue.severity === "warning" ? (
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                  ) : (
                    <Info className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  )}
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </div>
                <h3 className="mt-1.5 text-xs font-semibold text-zinc-950">
                  {issue.title}
                </h3>
                {issue.affectedFilingIds.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {issue.affectedFilingIds.slice(0, 6).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onInspectFiling(id)}
                        className="inline-flex items-center gap-0.5 rounded-sm border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                      >
                        {id}
                        <ArrowUpRight className="h-2.5 w-2.5 text-zinc-400" />
                      </button>
                    ))}
                    {issue.affectedFilingIds.length > 6 && (
                      <span className="font-mono text-[10px] text-zinc-400">
                        +{issue.affectedFilingIds.length - 6} more
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 text-xs lg:col-span-8">
                <p className="text-zinc-700 leading-relaxed">
                  <span className="font-medium text-zinc-900">Detected: </span>
                  {issue.description}
                </p>
                <p className="text-zinc-500 leading-relaxed">
                  <span className="font-medium text-zinc-700">Handling: </span>
                  {issue.handling}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
