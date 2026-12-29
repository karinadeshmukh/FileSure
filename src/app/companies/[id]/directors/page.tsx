import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowUpRight } from "lucide-react";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { formatDisplayDate, formatINR } from "@/lib/filings/units";
import { PageHeader } from "@/components/ui/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

async function DirectorsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { intelligence } = bundle;
  const { overview } = intelligence;
  const base = `/companies/${id}`;

  const shareholderFilings = intelligence.filings
    .filter((f) => f.form === "Annual return")
    .sort((a, b) =>
      (a.financialYear ?? "").localeCompare(b.financialYear ?? "")
    );

  const equityFilings = intelligence.filings.filter(
    (f) => f.form === "Incorporation" || f.form === "Share allotment"
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Governance & Ownership"
        title="Directors, Shareholders & Charges"
        description={`Board composition, appointment & cessation history, equity allotments, shareholder counts, and registered charges for ${intelligence.companyName}.`}
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-950">
          Directors & Tenure History ({overview.directors.length})
        </h2>
        <div className="overflow-x-auto border-y border-zinc-200">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                <th className="py-2.5 pr-4 pl-2">Director Name</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Appointed</th>
                <th className="px-4 py-2.5">Ceased</th>
                <th className="py-2.5 pr-2 pl-4">Supporting Filings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 tabular-nums">
              {overview.directors.map((dir) => (
                <tr key={dir.name} className="hover:bg-zinc-50/60">
                  <td className="py-3 pr-4 pl-2 font-medium text-zinc-950">
                    {dir.name}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{dir.role}</td>
                  <td className="px-4 py-3">
                    <Badge
                      tone={dir.status === "active" ? "positive" : "neutral"}
                    >
                      {dir.status === "active" ? "Active" : "Ceased"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-700">
                    {formatDisplayDate(dir.joinedDate)}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-500">
                    {dir.leftDate ? formatDisplayDate(dir.leftDate) : "—"}
                  </td>
                  <td className="py-3 pr-2 pl-4">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`${base}/filings?inspect=${dir.joinedFilingId}`}
                        className="inline-flex items-center gap-0.5 font-mono text-[11px] text-indigo-700 underline underline-offset-2"
                      >
                        {dir.joinedFilingId}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      {dir.leftFilingId && (
                        <Link
                          href={`${base}/filings?inspect=${dir.leftFilingId}`}
                          className="inline-flex items-center gap-0.5 font-mono text-[11px] text-indigo-700 underline underline-offset-2"
                        >
                          {dir.leftFilingId}
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-950">
            Shareholder History (Annual Returns)
          </h2>
          <p className="text-xs text-zinc-500">
            Only 3 Annual Returns are present in the dataset; intermediate
            years are unrecorded rather than forward-filled.
          </p>
          <div className="divide-y divide-zinc-200 border-y border-zinc-200 text-xs">
            {shareholderFilings.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between py-2.5 tabular-nums"
              >
                <div>
                  <span className="font-mono font-medium text-zinc-900">
                    FY {f.financialYear}
                  </span>
                  <span className="ml-2 text-zinc-500">
                    Filed {formatDisplayDate(f.filedDate)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-zinc-950">
                    {f.shareholders} shareholders
                  </span>
                  <Link
                    href={`${base}/filings?inspect=${f.id}`}
                    className="inline-flex items-center font-mono text-[11px] text-indigo-700 underline"
                  >
                    {f.id}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-zinc-950">
            Equity Capital Events
          </h2>
          <p className="text-xs text-zinc-500">
            Initial subscription at incorporation plus subsequent share
            allotments.
          </p>
          <div className="divide-y divide-zinc-200 border-y border-zinc-200 text-xs">
            {equityFilings.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between py-2.5 tabular-nums"
              >
                <div>
                  <div className="font-medium text-zinc-950">{f.form}</div>
                  <div className="text-[11px] text-zinc-500">
                    {formatDisplayDate(f.filedDate)}
                    {f.shares
                      ? ` · ${f.shares.toLocaleString("en-IN")} shares`
                      : ""}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-zinc-950">
                    {formatINR(f.amountInr)}
                  </span>
                  <Link
                    href={`${base}/filings?inspect=${f.id}`}
                    className="inline-flex items-center font-mono text-[11px] text-indigo-700 underline"
                  >
                    {f.id}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-950">
          Registered Charges & Loans
        </h2>
        <div className="divide-y divide-zinc-200 border-y border-zinc-200 text-xs">
          {overview.loans.map((loan) => (
            <div
              key={`${loan.lender}-${loan.registeredFilingId}`}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-zinc-950">
                    {loan.lender}
                  </span>
                  {loan.hasChronologicalConflict && (
                    <Badge tone="critical">
                      <AlertTriangle className="h-3 w-3" />
                      Chronological Conflict
                    </Badge>
                  )}
                </div>
                <div className="mt-1 text-zinc-500 tabular-nums">
                  Registered:{" "}
                  {loan.registeredDate
                    ? formatDisplayDate(loan.registeredDate)
                    : "—"}{" "}
                  ({loan.registeredFilingId}) · Repaid:{" "}
                  {loan.repaidDate ? formatDisplayDate(loan.repaidDate) : "—"}{" "}
                  ({loan.repaidFilingId})
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold text-zinc-950 tabular-nums">
                  {formatINR(loan.amountInr)}
                </span>
                {loan.registeredFilingId && (
                  <Link
                    href={`${base}/filings?inspect=${loan.registeredFilingId}`}
                    className="font-mono text-[11px] text-indigo-700 underline"
                  >
                    Inspect
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function DirectorsAndGovernancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="table" />}>
      <DirectorsContent params={params} />
    </Suspense>
  );
}
