"use client";

import { AlertTriangle, ArrowUpRight, Info } from "lucide-react";
import type { CompanyIntelligence } from "@/lib/filings/analytics";
import { formatDisplayDate, formatINR } from "@/lib/filings/units";
import { Badge } from "../ui/Badge";

interface CompanyOverviewProps {
  companyName: string;
  overview: CompanyIntelligence["overview"];
  onInspectFiling: (filingId: string) => void;
}

export function CompanyOverview({
  companyName,
  overview,
  onInspectFiling,
}: CompanyOverviewProps) {
  return (
    <section id="governance" className="space-y-6">
      <div className="border-b border-zinc-200 pb-3">
        <h2 className="text-sm font-semibold tracking-tight text-zinc-950">
          Company Overview, Governance & Capital
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Verified directors, equity events, debt facilities, and explicit scope
          of available corporate metadata.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Column 1: Directors Ledger */}
        <div className="space-y-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Board of Directors ({overview.directors.length} recorded)
          </h3>
          <div className="divide-y divide-zinc-200 border-y border-zinc-200">
            {overview.directors.map((dir) => (
              <div key={dir.name} className="py-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-zinc-950">{dir.name}</span>
                  <Badge tone={dir.status === "active" ? "positive" : "neutral"}>
                    {dir.status === "active" ? "Active" : "Ceased"}
                  </Badge>
                </div>
                <div className="mt-1 text-zinc-500">{dir.role}</div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 tabular-nums">
                  <span>
                    Joined {formatDisplayDate(dir.joinedDate)} (
                    <button
                      type="button"
                      onClick={() => onInspectFiling(dir.joinedFilingId)}
                      className="font-mono underline decoration-zinc-300 underline-offset-2 hover:text-zinc-900"
                    >
                      {dir.joinedFilingId}
                    </button>
                    )
                  </span>
                  {dir.leftDate && dir.leftFilingId && (
                    <span>
                      Left {formatDisplayDate(dir.leftDate)} (
                      <button
                        type="button"
                        onClick={() => onInspectFiling(dir.leftFilingId!)}
                        className="font-mono underline decoration-zinc-300 underline-offset-2 hover:text-zinc-900"
                      >
                        {dir.leftFilingId}
                      </button>
                      )
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: Equity & Debt */}
        <div className="space-y-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Equity & Debt Facilities
          </h3>
          <dl className="divide-y divide-zinc-200 border-y border-zinc-200 text-xs">
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Legal Entity</dt>
              <dd className="font-medium text-zinc-950 text-right">
                {companyName}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Incorporated</dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {overview.incorporationDate
                  ? formatDisplayDate(overview.incorporationDate)
                  : "—"}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Initial Capital</dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {formatINR(overview.initialCapitalInr)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">
                Share Allotment ({overview.sharesAllotted.toLocaleString("en-IN")} shares)
              </dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {formatINR(overview.shareAllotmentInr)}
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-zinc-500">Latest Shareholders</dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {overview.latestShareholders
                  ? `${overview.latestShareholders.count} (FY ${overview.latestShareholders.financialYear})`
                  : "—"}
              </dd>
            </div>
          </dl>

          {overview.loans.map((loan) => (
            <div
              key={`${loan.lender}-${loan.registeredFilingId}`}
              className="border border-zinc-200 bg-zinc-50/50 p-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-zinc-900">
                  {loan.lender} Facility
                </span>
                <span className="font-mono font-semibold text-zinc-950 tabular-nums">
                  {formatINR(loan.amountInr, { compact: true })}
                </span>
              </div>
              <div className="mt-1.5 space-y-0.5 text-[11px] text-zinc-600 tabular-nums">
                <div>
                  Registered:{" "}
                  {loan.registeredDate
                    ? formatDisplayDate(loan.registeredDate)
                    : "—"}{" "}
                  {loan.registeredFilingId && (
                    <button
                      type="button"
                      onClick={() => onInspectFiling(loan.registeredFilingId!)}
                      className="font-mono underline decoration-zinc-300 hover:text-zinc-950"
                    >
                      ({loan.registeredFilingId})
                    </button>
                  )}
                </div>
                <div>
                  Repaid:{" "}
                  {loan.repaidDate ? formatDisplayDate(loan.repaidDate) : "—"}{" "}
                  {loan.repaidFilingId && (
                    <button
                      type="button"
                      onClick={() => onInspectFiling(loan.repaidFilingId!)}
                      className="font-mono underline decoration-zinc-300 hover:text-zinc-950"
                    >
                      ({loan.repaidFilingId})
                    </button>
                  )}
                </div>
              </div>
              {loan.hasChronologicalConflict && (
                <div className="mt-2 flex items-start gap-1.5 text-[11px] text-rose-700">
                  <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>
                    Repayment date precedes registration date by 204 days.
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Column 3: Explicit Scope / Missing Fields */}
        <div className="space-y-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Absent from Source Filings
          </h3>
          <div className="border-y border-zinc-200 py-3 text-xs">
            <div className="flex items-start gap-2 text-zinc-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <p className="leading-relaxed">
                To maintain strict data integrity, unrecorded statutory fields
                are explicitly marked unavailable rather than inferred:
              </p>
            </div>
            <ul className="mt-3 space-y-2 border-t border-zinc-100 pt-3">
              {overview.unavailableFields.map((field) => (
                <li
                  key={field}
                  className="flex items-center justify-between text-zinc-500"
                >
                  <span>{field}</span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    Not in dataset
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {overview.incorporationFilingId && (
            <button
              type="button"
              onClick={() => onInspectFiling(overview.incorporationFilingId!)}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 hover:text-zinc-950"
            >
              Inspect Incorporation Filing ({overview.incorporationFilingId})
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
