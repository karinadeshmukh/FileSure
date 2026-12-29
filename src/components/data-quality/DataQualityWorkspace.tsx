"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Info,
  ShieldAlert,
} from "lucide-react";
import type {
  DataQualityIssue,
  DataQualitySeverity,
  NormalizedFiling,
} from "@/lib/filings/schema";
import { formatINR } from "@/lib/filings/units";
import { Badge } from "@/components/ui/Badge";

type ReviewStatus = "Open" | "Under Review" | "Verified";

interface DataQualityWorkspaceProps {
  companyId: string;
  issues: DataQualityIssue[];
  filings: NormalizedFiling[];
}

const SEVERITY_BADGE = {
  critical: { tone: "critical" as const, label: "Critical" },
  warning: { tone: "warning" as const, label: "Warning" },
  info: { tone: "neutral" as const, label: "Normalized" },
};

export function DataQualityWorkspace({
  companyId,
  issues,
  filings,
}: DataQualityWorkspaceProps) {
  const searchParams = useSearchParams();
  const initialIssueId = searchParams.get("issue");

  const [severityFilter, setSeverityFilter] = useState<
    "all" | DataQualitySeverity
  >("all");
  const [selectedIssueId, setSelectedIssueId] = useState<string>(
    initialIssueId && issues.some((i) => i.id === initialIssueId)
      ? initialIssueId
      : issues[0]?.id ?? ""
  );
  const [reviewStatuses, setReviewStatuses] = useState<
    Record<string, ReviewStatus>
  >(() => {
    const defaults: Record<string, ReviewStatus> = {};
    for (const issue of issues) {
      defaults[issue.id] = issue.severity === "info" ? "Verified" : "Open";
    }
    return defaults;
  });

  const base = `/companies/${companyId}`;

  const filteredIssues = useMemo(() => {
    if (severityFilter === "all") return issues;
    return issues.filter((i) => i.severity === severityFilter);
  }, [issues, severityFilter]);

  const activeIssue =
    filteredIssues.find((i) => i.id === selectedIssueId) ??
    filteredIssues[0] ??
    null;

  const affectedFilings = useMemo(() => {
    if (!activeIssue) return [];
    return activeIssue.affectedFilingIds
      .map((id) => filings.find((f) => f.id === id))
      .filter((f): f is NormalizedFiling => Boolean(f));
  }, [activeIssue, filings]);

  const updateReviewStatus = (id: string, status: ReviewStatus) => {
    setReviewStatuses((prev) => ({ ...prev, [id]: status }));
  };

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: `All (${issues.length})` },
              {
                id: "critical",
                label: `Critical (${issues.filter((i) => i.severity === "critical").length})`,
              },
              {
                id: "warning",
                label: `Warnings (${issues.filter((i) => i.severity === "warning").length})`,
              },
              {
                id: "info",
                label: `Normalized (${issues.filter((i) => i.severity === "info").length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSeverityFilter(tab.id)}
              className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors ${
                severityFilter === tab.id
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Master-Detail Investigation Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Issue List */}
        <div className="divide-y divide-zinc-200 border-y border-zinc-200 lg:col-span-5">
          {filteredIssues.map((issue) => {
            const badge = SEVERITY_BADGE[issue.severity];
            const isSelected = activeIssue?.id === issue.id;
            const review = reviewStatuses[issue.id] ?? "Open";
            return (
              <button
                key={issue.id}
                type="button"
                onClick={() => setSelectedIssueId(issue.id)}
                className={`block w-full px-3 py-3.5 text-left transition-colors ${
                  isSelected ? "bg-zinc-100/80" : "hover:bg-zinc-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {issue.severity === "critical" ? (
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                    ) : issue.severity === "warning" ? (
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                    ) : (
                      <Info className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>
                  <span className="font-mono text-[10px] text-zinc-500">
                    {review}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-semibold text-zinc-950">
                  {issue.title}
                </div>
                <div className="mt-1 font-mono text-[11px] text-zinc-500">
                  {issue.category.replace(/_/g, " ")}
                </div>
              </button>
            );
          })}
        </div>

        {/* Investigation Panel */}
        {activeIssue && (
          <div className="border border-zinc-200 bg-white p-5 lg:col-span-7 space-y-5">
            <div className="flex flex-col gap-3 border-b border-zinc-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone={SEVERITY_BADGE[activeIssue.severity].tone}>
                    {SEVERITY_BADGE[activeIssue.severity].label}
                  </Badge>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {activeIssue.id}
                  </span>
                </div>
                <h2 className="mt-2 text-base font-semibold text-zinc-950">
                  {activeIssue.title}
                </h2>
              </div>

              <div className="shrink-0">
                <label
                  htmlFor="analyst-status"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Analyst Review
                </label>
                <select
                  id="analyst-status"
                  value={reviewStatuses[activeIssue.id] ?? "Open"}
                  onChange={(e) =>
                    updateReviewStatus(
                      activeIssue.id,
                      e.target.value as ReviewStatus
                    )
                  }
                  className="mt-1 rounded-sm border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
                >
                  <option value="Open">Open</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Verified">Verified</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Detected Finding
                </h3>
                <p className="mt-1 leading-relaxed text-zinc-700">
                  {activeIssue.description}
                </p>
              </div>

              <div>
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Normalization & Handling Decision
                </h3>
                <p className="mt-1 leading-relaxed text-zinc-700">
                  {activeIssue.handling}
                </p>
              </div>
            </div>

            {affectedFilings.length > 0 && (
              <div className="space-y-2.5 border-t border-zinc-200 pt-4">
                <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Supporting Evidence ({affectedFilings.length} filing
                  {affectedFilings.length > 1 ? "s" : ""})
                </h3>
                <div className="divide-y divide-zinc-100 border border-zinc-200">
                  {affectedFilings.map((f) => (
                    <div
                      key={f.id}
                      className="flex flex-col gap-2 p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-zinc-950">
                            {f.id}
                          </span>
                          <span className="text-zinc-700">{f.form}</span>
                          {f.financialYear && (
                            <span className="font-mono text-[11px] text-zinc-500">
                              FY {f.financialYear}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-500 tabular-nums">
                          Original date: {f.originalFiledDate} → Normalized:{" "}
                          {f.filedDate}
                          {f.originalRevenue !== null
                            ? ` · Source: ${f.originalRevenue} ${f.originalUnit} (${formatINR(f.revenueInr)})`
                            : ""}
                          {f.amountInr !== null
                            ? ` · Amount: ${formatINR(f.amountInr)}`
                            : ""}
                        </div>
                      </div>
                      <Link
                        href={`${base}/filings?inspect=${f.id}`}
                        className="inline-flex items-center gap-1 self-start rounded-sm border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-[11px] font-medium text-zinc-800 hover:bg-zinc-100"
                      >
                        Inspect Raw JSON
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              <span>
                Analyst review status is tracked for this investigation session.
                Source figures remain immutable.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
