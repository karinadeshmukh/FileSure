import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowUpRight, Info } from "lucide-react";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { formatDisplayDate, formatINR } from "@/lib/filings/units";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function OverviewContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { config, intelligence } = bundle;
  const { overview } = intelligence;
  const base = `/companies/${id}`;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Corporate Identity & Structure"
        title="Company Profile"
        description={`Verified legal entity attributes, equity capital history, registered debt facilities, and explicit boundaries of source filings for ${intelligence.companyName}.`}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Entity Identity & Capital
          </h2>
          <dl className="divide-y divide-zinc-200 border-y border-zinc-200 text-xs">
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Legal Name</dt>
              <dd className="font-medium text-zinc-950 text-right">
                {intelligence.companyName}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Entity Classification</dt>
              <dd className="text-zinc-900">{config.entityType}</dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Incorporation Date</dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {overview.incorporationDate
                  ? formatDisplayDate(overview.incorporationDate)
                  : "—"}{" "}
                {overview.incorporationFilingId && (
                  <Link
                    href={`${base}/filings?inspect=${overview.incorporationFilingId}`}
                    className="ml-1 font-mono text-indigo-700 underline underline-offset-2"
                  >
                    ({overview.incorporationFilingId})
                  </Link>
                )}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Initial Capital</dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {formatINR(overview.initialCapitalInr)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">
                Share Allotment ({overview.sharesAllotted.toLocaleString("en-IN")}{" "}
                shares)
              </dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {formatINR(overview.shareAllotmentInr)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Total Recorded Equity Raised</dt>
              <dd className="font-mono font-semibold text-zinc-950 tabular-nums">
                {formatINR(overview.totalRecordedEquityInr)}
              </dd>
            </div>
            <div className="flex justify-between py-3">
              <dt className="text-zinc-500">Latest Reported Shareholders</dt>
              <dd className="font-mono text-zinc-900 tabular-nums">
                {overview.latestShareholders
                  ? `${overview.latestShareholders.count} (FY ${overview.latestShareholders.financialYear})`
                  : "—"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="space-y-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Absent Statutory Metadata
          </h2>
          <div className="border border-zinc-200 bg-zinc-50/60 p-4 text-xs">
            <div className="flex items-start gap-2 text-zinc-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
              <p className="leading-relaxed">
                FileSure never fabricates missing statutory identifiers. The
                following fields do not appear in the source filings and are
                explicitly marked unavailable:
              </p>
            </div>
            <ul className="mt-3 divide-y divide-zinc-200 border-t border-zinc-200">
              {overview.unavailableFields.map((field) => (
                <li
                  key={field}
                  className="flex items-center justify-between py-2.5 text-zinc-600"
                >
                  <span>{field}</span>
                  <Badge tone="neutral">Not in dataset</Badge>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
          <h2 className="text-sm font-semibold text-zinc-950">
            Registered Charges & Debt Facilities
          </h2>
          <Link
            href={`${base}/directors`}
            className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
          >
            View Governance & Equity →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {overview.loans.map((loan) => (
            <div
              key={`${loan.lender}-${loan.registeredFilingId}`}
              className="border border-zinc-200 bg-white p-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-zinc-950">
                  {loan.lender}
                </span>
                <span className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                  {formatINR(loan.amountInr)}
                </span>
              </div>
              <dl className="mt-3 space-y-1.5 text-zinc-600 tabular-nums">
                <div className="flex justify-between">
                  <dt>Registration Filed</dt>
                  <dd>
                    {loan.registeredDate
                      ? formatDisplayDate(loan.registeredDate)
                      : "—"}{" "}
                    {loan.registeredFilingId && (
                      <Link
                        href={`${base}/filings?inspect=${loan.registeredFilingId}`}
                        className="ml-1 inline-flex items-center font-mono text-indigo-700 underline"
                      >
                        {loan.registeredFilingId}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Repayment Filed</dt>
                  <dd>
                    {loan.repaidDate ? formatDisplayDate(loan.repaidDate) : "—"}{" "}
                    {loan.repaidFilingId && (
                      <Link
                        href={`${base}/filings?inspect=${loan.repaidFilingId}`}
                        className="ml-1 inline-flex items-center font-mono text-indigo-700 underline"
                      >
                        {loan.repaidFilingId}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    )}
                  </dd>
                </div>
              </dl>
              {loan.hasChronologicalConflict && (
                <div className="mt-3 flex items-start gap-2 border-t border-rose-200 pt-2.5 text-rose-700">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Chronological anomaly: Repayment date precedes registration
                    date by 204 days.
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function CompanyOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="detail" />}>
      <OverviewContent params={params} />
    </Suspense>
  );
}
