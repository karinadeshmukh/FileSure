"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  TrendingUp,
  BookOpen,
  Building2,
  GitCommitHorizontal,
  Table2,
  ShieldAlert,
  Download,
  Menu,
  X,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  id: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface AppShellProps {
  companyName: string;
  incorporationDate: string | null;
  totalIssuesCount: number;
  criticalIssuesCount: number;
  onExportCsv: () => void;
  onFocusSearch: () => void;
  children: React.ReactNode;
}

export function AppShell({
  companyName,
  totalIssuesCount,
  criticalIssuesCount,
  onExportCsv,
  onFocusSearch,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");

  const navItems: NavItem[] = [
    {
      id: "overview",
      label: "Overview",
      group: "Intelligence",
      icon: LayoutDashboard,
    },
    {
      id: "story",
      label: "Company Story",
      group: "Intelligence",
      icon: BookOpen,
    },
    {
      id: "financials",
      label: "Financial Performance",
      group: "Financials",
      icon: TrendingUp,
    },
    {
      id: "governance",
      label: "Company & Directors",
      group: "Governance",
      icon: Building2,
    },
    {
      id: "timeline",
      label: "Corporate Timeline",
      group: "Governance",
      icon: GitCommitHorizontal,
    },
    {
      id: "explorer",
      label: "Filing Explorer",
      group: "Governance",
      icon: Table2,
    },
    {
      id: "data-quality",
      label: "Data Quality",
      group: "Audit",
      icon: ShieldAlert,
      badge: String(totalIssuesCount),
    },
  ];

  const groups = ["Intelligence", "Financials", "Governance", "Audit"];

  const handleNavClick = (id: string) => {
    setActiveSection(id);
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#FAFAFA] px-3 py-4">
      <div>
        <div className="flex items-center justify-between px-2 pb-4 border-b border-zinc-200">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-zinc-950 text-[11px] font-semibold text-white">
                FS
              </div>
              <span className="truncate text-sm font-semibold tracking-tight text-zinc-950">
                FileSure
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-zinc-500">{companyName}</p>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-sm p-1 text-zinc-500 hover:bg-zinc-200/60"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 px-1">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onFocusSearch();
            }}
            className="flex w-full items-center justify-between rounded-sm border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-800"
          >
            <span className="flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-zinc-400" />
              Search filings...
            </span>
            <kbd className="font-mono text-[10px] text-zinc-400">/</kbd>
          </button>
        </div>

        <nav className="mt-5 space-y-5" aria-label="Dashboard sections">
          {groups.map((group) => (
            <div key={group}>
              <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                {group}
              </div>
              <ul className="mt-1.5 space-y-0.5">
                {navItems
                  .filter((item) => item.group === group)
                  .map((item) => {
                    const Icon = item.icon;
                    const isActive = activeSection === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-sm px-2.5 py-1.5 text-left text-[13px] transition-colors",
                            isActive
                              ? "bg-zinc-900 font-medium text-white"
                              : "text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-950"
                          )}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <Icon
                              className={cn(
                                "h-3.5 w-3.5 shrink-0",
                                isActive ? "text-zinc-200" : "text-zinc-400"
                              )}
                            />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.badge && (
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
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-zinc-200 px-2 pt-3 text-[11px] text-zinc-500">
        <div className="font-medium text-zinc-700">Audit Provenance</div>
        <p className="mt-0.5 leading-relaxed">
          Source values preserved. Missing FYs shown as gaps, never zeroed.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-white">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:border-r lg:border-zinc-200">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {SidebarContent}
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
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Bar */}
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
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 truncate">
              <span className="hidden sm:inline font-medium text-zinc-700">
                FileSure
              </span>
              <span className="hidden sm:inline text-zinc-300">/</span>
              <span className="truncate font-medium text-zinc-900">
                {companyName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick("data-quality")}
              className="inline-flex items-center gap-1.5 rounded-sm border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-xs font-medium text-rose-800 transition-colors hover:bg-rose-100/70"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
              <span className="tabular-nums">
                {criticalIssuesCount} Critical
              </span>
              <span className="hidden sm:inline text-rose-600/80">
                · {totalIssuesCount} Notices
              </span>
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-900 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
