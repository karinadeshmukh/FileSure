"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight } from "lucide-react";
import type { NormalizedFiling } from "@/lib/filings/schema";
import { formatDisplayDate } from "@/lib/filings/units";
import { Badge } from "@/components/ui/Badge";

type CategoryFilter =
  | "all"
  | "governance"
  | "capital_debt"
  | "financials"
  | "anomalies";

export function TimelineExplorer({
  companyId,
  filings,
}: {
  companyId: string;
  filings: NormalizedFiling[];
}) {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const base = `/companies/${companyId}`;

  const events = useMemo(() => {
    const filtered = filings.filter((f) => {
      if (category === "governance") {
        return (
          f.form === "Incorporation" ||
          f.form === "Director joined" ||
          f.form === "Director left" ||
          f.form === "Annual return"
        );
      }
      if (category === "capital_debt") {
        return (
          f.form === "Share allotment" ||
          f.form === "Loan registered" ||
          f.form === "Loan repaid"
        );
      }
      if (category === "financials") {
        return f.form === "Accounts";
      }
      if (category === "anomalies") {
        return f.hasAnomaly || f.status === "superseded" || f.isDuplicateMerged;
      }
      return true;
    });
    return [...filtered].sort((a, b) => a.filedDate.localeCompare(b.filedDate));
  }, [filings, category]);

  const filters: { id: CategoryFilter; label: string }[] = [
    { id: "all", label: `All Filings (${filings.length})` },
    { id: "governance", label: "Governance" },
    { id: "capital_debt", label: "Capital & Debt" },
    { id: "financials", label: "Financials" },
    { id: "anomalies", label: "Anomalies & Revisions" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 border-b border-zinc-200 pb-3">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setCategory(f.id)}
            className={`rounded-sm border px-2.5 py-1 text-xs font-medium transition-colors ${
              category === f.id
                ? "border-zinc-900 bg-zinc-900 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-950"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ol className="relative ml-2 border-l border-zinc-200 pl-6 space-y-6 py-1">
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

                <Link
                  href={`${base}/filings?inspect=${item.id}`}
                  className="inline-flex items-center gap-0.5 self-start font-mono text-[11px] font-medium text-indigo-700 hover:text-indigo-950"
                >
                  {item.id}
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                {item.summary}
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
