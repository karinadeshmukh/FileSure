"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  BookOpen,
  TrendingUp,
  Percent,
  Users,
  GitCommitHorizontal,
  FileText,
  ShieldAlert,
  FileCheck2,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  Search,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "../ui/Badge";

interface NavItem {
  href: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  matchPrefix?: boolean;
}

interface AppShellProps {
  companyId: string;
  companyName: string;
  shortName: string;
  isDemo: boolean;
  totalIssuesCount: number;
  criticalIssuesCount: number;
  children: React.ReactNode;
}

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Executive Dashboard",
  overview: "Company Overview",
  story: "Company Story",
  financials: "Financial Performance",
  ratios: "Financial Ratios",
  directors: "Directors & Governance",
  timeline: "Corporate Timeline",
  filings: "Filing Explorer",
  "data-quality": "Risk & Data Quality",
  audit: "Audit & Provenance",
  ai: "FileSure AI",
};

export function AppShell({
  companyId,
  companyName,
  shortName,
  isDemo,
  totalIssuesCount,
  criticalIssuesCount,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const base = `/companies/${companyId}`;

  const navItems: NavItem[] = [
    {
      href: `${base}/dashboard`,
      label: "Dashboard",
      group: "Overview",
      icon: LayoutDashboard,
    },
    {
      href: `${base}/overview`,
      label: "Company Profile",
      group: "Overview",
      icon: Building2,
    },
    {
      href: `${base}/story`,
      label: "Company Story",
      group: "Overview",
      icon: BookOpen,
    },
    {
      href: `${base}/ai`,
      label: "FileSure AI",
      group: "Overview",
      icon: Sparkles,
      badge: "AI",
    },
    {
      href: `${base}/financials`,
      label: "Financials",
      group: "Financial Intelligence",
      icon: TrendingUp,
    },
    {
      href: `${base}/financials/ratios`,
      label: "Ratios & Growth",
      group: "Financial Intelligence",
      icon: Percent,
    },
    {
      href: `${base}/directors`,
      label: "Directors & Capital",
      group: "Governance & Filings",
      icon: Users,
    },
    {
      href: `${base}/timeline`,
      label: "Corporate Timeline",
      group: "Governance & Filings",
      icon: GitCommitHorizontal,
    },
    {
      href: `${base}/filings`,
      label: "Filing Explorer",
      group: "Governance & Filings",
      icon: FileText,
      matchPrefix: true,
    },
    {
      href: `${base}/data-quality`,
      label: "Data Quality",
      group: "Risk & Audit",
      icon: ShieldAlert,
      badge: String(totalIssuesCount),
    },
    {
      href: `${base}/audit`,
      label: "Audit Provenance",
      group: "Risk & Audit",
      icon: FileCheck2,
    },
  ];

  const groups = [
    "Overview",
    "Financial Intelligence",
    "Governance & Filings",
    "Risk & Audit",
  ];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        router.push(`${base}/filings`);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [base, router]);

  // Build breadcrumbs from pathname
  const relativeSegments = pathname
    .replace(base, "")
    .split("/")
    .filter(Boolean);

  const isNavItemActive = (item: NavItem) => {
    if (item.matchPrefix) {
      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    }
    return pathname === item.href;
  };

  const renderSidebar = (isMobile: boolean) => {
    const isCompact = !isMobile && collapsed;
    return (
      <div className="flex h-full flex-col justify-between bg-[#FAFAFA] px-2.5 py-4">
        <div>
          <div
            className={cn(
              "flex items-center border-b border-zinc-200 pb-3.5",
              isCompact ? "justify-center px-0" : "justify-between px-1.5"
            )}
          >
            <Link
              href={`${base}/dashboard`}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 min-w-0"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-zinc-950 text-[11px] font-semibold text-white">
                FS
              </div>
              {!isCompact && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold tracking-tight text-zinc-950">
                      FileSure
                    </span>
                    {isDemo && (
                      <span className="rounded-sm bg-zinc-200/80 px-1 py-0.5 text-[9px] font-medium uppercase tracking-wider text-zinc-600">
                        Demo
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-zinc-500">
                    {shortName}
                  </p>
                </div>
              )}
            </Link>

            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-sm p-1 text-zinc-500 hover:bg-zinc-200/60"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              !isCompact && (
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  className="rounded-sm p-1 text-zinc-400 hover:bg-zinc-200/60 hover:text-zinc-800"
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {isCompact && (
            <div className="mt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                className="rounded-sm p-1.5 text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          {!isCompact && (
            <div className="mt-3 px-1">
              <Link
                href={`${base}/filings`}
                onClick={() => setMobileOpen(false)}
                className="flex w-full items-center justify-between rounded-sm border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-800"
              >
                <span className="flex items-center gap-1.5">
                  <Search className="h-3.5 w-3.5 text-zinc-400" />
                  Search filings...
                </span>
                <kbd className="font-mono text-[10px] text-zinc-400">/</kbd>
              </Link>
            </div>
          )}

          <nav className="mt-5 space-y-5" aria-label="Workspace navigation">
            {groups.map((group) => (
              <div key={group}>
                {!isCompact && (
                  <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                    {group}
                  </div>
                )}
                <ul className="mt-1.5 space-y-0.5">
                  {navItems
                    .filter((item) => item.group === group)
                    .map((item) => {
                      const Icon = item.icon;
                      const isActive = isNavItemActive(item);
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileOpen(false)}
                            title={isCompact ? item.label : undefined}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(
                              "flex items-center rounded-sm py-1.5 text-[13px] transition-colors",
                              isCompact
                                ? "justify-center px-1.5"
                                : "justify-between px-2",
                              isActive
                                ? "bg-zinc-900 font-medium text-white"
                                : "text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950"
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Icon
                                className={cn(
                                  "h-3.5 w-3.5 shrink-0",
                                  isActive ? "text-zinc-200" : "text-zinc-400"
                                )}
                              />
                              {!isCompact && (
                                <span className="truncate">{item.label}</span>
                              )}
                            </span>
                            {!isCompact && item.badge && (
                              <span
                                className={cn(
                                  "ml-2 rounded-sm px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                                  isActive
                                    ? "bg-zinc-800 text-zinc-200"
                                    : "bg-zinc-200/80 text-zinc-700"
                                )}
                              >
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {!isCompact && (
          <div className="border-t border-zinc-200 px-2 pt-3 text-[11px] text-zinc-500">
            <div className="font-medium text-zinc-700">Data Integrity</div>
            <p className="mt-0.5 leading-relaxed">
              Source figures preserved. Missing periods shown as gaps.
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden lg:block lg:shrink-0 lg:border-r lg:border-zinc-200 transition-[width] duration-200",
          collapsed ? "lg:w-16" : "lg:w-60"
        )}
      >
        <div className="sticky top-0 h-screen overflow-y-auto">
          {renderSidebar(false)}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-zinc-950/30"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-64 border-r border-zinc-200 bg-[#FAFAFA]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-sm border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-50"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-zinc-500 min-w-0"
            >
              <Link
                href={`${base}/dashboard`}
                className="hidden sm:inline font-medium text-zinc-600 hover:text-zinc-950 truncate"
              >
                {companyName}
              </Link>
              <Link
                href={`${base}/dashboard`}
                className="sm:hidden font-medium text-zinc-600 hover:text-zinc-950 truncate"
              >
                {shortName}
              </Link>
              {relativeSegments.map((seg, idx) => {
                const href = `${base}/${relativeSegments
                  .slice(0, idx + 1)
                  .join("/")}`;
                const isLast = idx === relativeSegments.length - 1;
                const label = ROUTE_LABELS[seg] ?? seg;
                return (
                  <span
                    key={href}
                    className="flex items-center gap-1.5 min-w-0"
                  >
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
                    {isLast ? (
                      <span className="truncate font-semibold text-zinc-950">
                        {label}
                      </span>
                    ) : (
                      <Link
                        href={href}
                        className="truncate hover:text-zinc-900"
                      >
                        {label}
                      </Link>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href={`${base}/data-quality`}
              className="inline-flex items-center gap-1.5 rounded-sm border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-xs font-medium text-rose-800 transition-colors hover:bg-rose-100/70"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
              <span className="tabular-nums">
                {criticalIssuesCount} Critical
              </span>
              <span className="hidden sm:inline text-rose-600/80">
                · {totalIssuesCount} Notices
              </span>
            </Link>

            <Link
              href={`${base}/ai`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-sm bg-zinc-950 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>FileSure AI</span>
            </Link>

            <Link
              href={`${base}/filings`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-950"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Filings</span>
            </Link>

            {isDemo && (
              <Badge tone="neutral" className="hidden md:inline-flex">
                Demo Dataset
              </Badge>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
