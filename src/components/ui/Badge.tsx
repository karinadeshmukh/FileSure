import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "positive" | "warning" | "critical" | "accent";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "border-zinc-200 bg-zinc-50 text-zinc-700",
  positive: "border-emerald-200 bg-emerald-50/70 text-emerald-800",
  warning: "border-amber-200 bg-amber-50/70 text-amber-800",
  critical: "border-rose-200 bg-rose-50/70 text-rose-800",
  accent: "border-indigo-200 bg-indigo-50/70 text-indigo-800",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border px-1.5 py-0.5 text-[11px] font-medium leading-none tracking-tight rounded-sm",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
