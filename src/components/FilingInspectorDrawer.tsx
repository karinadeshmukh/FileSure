"use client";

import { useEffect } from "react";
import { X, AlertTriangle, CheckCircle2, FileCode2, Copy, Check } from "lucide-react";
import { useState } from "react";
import type { DataQualityIssue, NormalizedFiling } from "@/lib/filings/schema";
import { formatDisplayDate, formatINR } from "@/lib/filings/units";
import { Badge } from "./ui/Badge";

interface FilingInspectorDrawerProps {
  filing: NormalizedFiling | null;
  issues: DataQualityIssue[];
  onClose: () => void;
  onSelectFilingId?: (id: string) => void;
}

export function FilingInspectorDrawer({
  filing,
  issues,
  onClose,
  onSelectFilingId,
}: FilingInspectorDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!filing) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [filing, onClose]);

  if (!filing) return null;

  const relatedIssues = issues.filter((issue) =>
    issue.affectedFilingIds.includes(filing.id)
  );

  const rawJsonString = JSON.stringify(
    filing.rawRecords.length === 1 ? filing.rawRecords[0] : filing.rawRecords,
    null,
    2
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(rawJsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-zinc-950/25"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-title"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-xl flex-col border-l border-zinc-200 bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold text-zinc-900">
                {filing.id}
              </span>
              <Badge
                tone={
                  filing.status === "revised"
                    ? "accent"
                    : filing.status === "superseded"
                      ? "warning"
                      : "neutral"
                }
              >
                {filing.status}
              </Badge>
              {filing.hasAnomaly && (
                <Badge tone="critical">
                  <AlertTriangle className="h-3 w-3" />
                  Anomaly
                </Badge>
              )}
              {filing.isDuplicateMerged && (
                <Badge tone="warning">Merged duplicate</Badge>
              )}
            </div>
            <h2
              id="inspector-title"
              className="mt-1.5 text-base font-semibold tracking-tight text-zinc-950"
            >
              {filing.form}
              {filing.financialYear ? ` · FY ${filing.financialYear}` : ""}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filing inspector"
            className="rounded-sm border border-zinc-200 p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <section>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Normalized Record
            </h3>
            <dl className="mt-3 divide-y divide-zinc-100 border-y border-zinc-200 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-500">Filed Date (ISO)</dt>
                <dd className="font-mono text-zinc-900 tabular-nums">
                  {formatDisplayDate(filing.filedDate)} ({filing.filedDate})
                </dd>
              </div>
              {filing.dateFormatNormalized && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-zinc-500">Original Date String</dt>
                  <dd className="font-mono text-amber-700">
                    {filing.originalFiledDate}
                  </dd>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-500">Financial Year</dt>
                <dd className="font-mono text-zinc-900">
                  {filing.financialYear ?? "Not applicable"}
                </dd>
              </div>
              {filing.revenueInr !== null && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-zinc-500">Normalized Revenue</dt>
                  <dd className="font-mono text-zinc-900 tabular-nums">
                    {formatINR(filing.revenueInr)} (
                    {formatINR(filing.revenueInr, { compact: true })})
                  </dd>
                </div>
              )}
              {filing.profitInr !== null && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-zinc-500">Normalized Profit / Loss</dt>
                  <dd className="font-mono text-zinc-900 tabular-nums">
                    {formatINR(filing.profitInr)} (
                    {formatINR(filing.profitInr, { compact: true })})
                  </dd>
                </div>
              )}
              {filing.amountInr !== null && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-zinc-500">Amount (INR)</dt>
                  <dd className="font-mono text-zinc-900 tabular-nums">
                    {formatINR(filing.amountInr)} (
                    {formatINR(filing.amountInr, { compact: true })})
                  </dd>
                </div>
              )}
              {filing.originalUnit && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-zinc-500">Reported Unit</dt>
                  <dd className="font-mono text-zinc-900">
                    {filing.originalUnit}
                    {filing.originalRevenue !== null
                      ? ` (rev: ${filing.originalRevenue}, prof: ${filing.originalProfit})`
                      : ""}
                  </dd>
                </div>
              )}
              {filing.supersededBy && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-zinc-500">Superseded By</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => onSelectFilingId?.(filing.supersededBy!)}
                      className="font-mono text-xs font-medium text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
                    >
                      {filing.supersededBy}
                    </button>
                  </dd>
                </div>
              )}
              {filing.supersedes && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-zinc-500">Supersedes</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => onSelectFilingId?.(filing.supersedes!)}
                      className="font-mono text-xs font-medium text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
                    >
                      {filing.supersedes}
                    </button>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {relatedIssues.length > 0 && (
            <section>
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Data Quality & Audit Notes ({relatedIssues.length})
              </h3>
              <div className="mt-2.5 space-y-2.5">
                {relatedIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="border-l-2 border-zinc-300 bg-zinc-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-1.5 font-medium text-zinc-900">
                      {issue.severity === "critical" ? (
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 text-zinc-500" />
                      )}
                      {issue.title}
                    </div>
                    <p className="mt-1 text-zinc-600 leading-relaxed">
                      {issue.description}
                    </p>
                    <p className="mt-1 text-zinc-500 leading-relaxed">
                      <span className="font-medium text-zinc-700">Handling:</span>{" "}
                      {issue.handling}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <FileCode2 className="h-3.5 w-3.5" />
                Raw Source Record{filing.rawRecords.length > 1 ? "s" : ""} (
                {filing.rawRecords.length})
              </h3>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy JSON
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2.5 overflow-x-auto border border-zinc-200 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
              {rawJsonString}
            </pre>
          </section>
        </div>
      </div>
    </div>
  );
}
