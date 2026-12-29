import { Badge } from "./Badge";

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  badge?: { label: string; tone?: "neutral" | "positive" | "warning" | "critical" | "accent" };
  actions?: React.ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  badge,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-zinc-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            {eyebrow}
          </span>
          {badge && (
            <Badge tone={badge.tone ?? "neutral"}>{badge.label}</Badge>
          )}
        </div>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-950 sm:text-2xl">
          {title}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 max-w-2xl">
          {description}
        </p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
