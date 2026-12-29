import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  MinusCircle,
  TrendingDown,
} from "lucide-react";
import { getCompanyIntelligenceById } from "@/lib/filings/fetch-filings";
import { PageHeader } from "@/components/ui/PageHeader";
import { RouteSkeleton } from "@/components/ui/RouteSkeleton";

const SENTIMENT_META = {
  neutral: {
    icon: MinusCircle,
    color: "text-zinc-500",
    border: "border-zinc-300",
  },
  positive: {
    icon: CheckCircle2,
    color: "text-emerald-600",
    border: "border-emerald-500",
  },
  warning: {
    icon: AlertTriangle,
    color: "text-amber-600",
    border: "border-amber-500",
  },
  negative: {
    icon: TrendingDown,
    color: "text-rose-600",
    border: "border-rose-500",
  },
};

async function StoryContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const bundle = await getCompanyIntelligenceById(id);
  if (!bundle) notFound();

  const { intelligence } = bundle;
  const base = `/companies/${id}`;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="60-Second Narrative"
        title="Company Story"
        description={`A chronological, evidence-backed synthesis of ${intelligence.companyName} from incorporation (2016) through FY 2024-25. Every claim links directly to its underlying filing.`}
        actions={
          <Link
            href={`${base}/financials`}
            className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Inspect Financial Tables →
          </Link>
        }
      />

      <div className="space-y-6">
        {intelligence.storyChapters.map((chapter, idx) => {
          const meta = SENTIMENT_META[chapter.sentiment];
          const Icon = meta.icon;
          return (
            <article
              key={chapter.id}
              className={`border-l-2 ${meta.border} bg-white pl-5 py-2`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-zinc-400">
                    0{idx + 1}
                  </span>
                  <Icon className={`h-4 w-4 ${meta.color}`} />
                  <h2 className="text-base font-semibold tracking-tight text-zinc-950">
                    {chapter.title}
                  </h2>
                </div>
                <span className="font-mono text-xs font-medium text-zinc-500 tabular-nums">
                  {chapter.period}
                </span>
              </div>

              <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-zinc-700">
                {chapter.summary}
              </p>

              {chapter.citations.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                    Supporting Filings:
                  </span>
                  {chapter.citations.map((c) => (
                    <Link
                      key={c.filingId}
                      href={`${base}/filings?inspect=${c.filingId}`}
                      className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-zinc-100"
                    >
                      {c.label}
                      <ArrowUpRight className="h-3 w-3 text-zinc-400" />
                    </Link>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function CompanyStoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RouteSkeleton variant="detail" />}>
      <StoryContent params={params} />
    </Suspense>
  );
}
