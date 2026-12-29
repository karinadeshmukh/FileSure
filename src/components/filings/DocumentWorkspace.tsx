"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileJson,
  Search,
  X,
} from "lucide-react";
import type {
  DataQualityIssue,
  FilingFormType,
  NormalizedFiling,
} from "@/lib/filings/schema";
import { formatDisplayDate, formatINR } from "@/lib/filings/units";
import { serializeFilingsToCsv } from "@/lib/filings/csv";
import { Badge } from "@/components/ui/Badge";
import { FilingInspectorDrawer } from "@/components/FilingInspectorDrawer";

interface DocumentWorkspaceProps {
  companyId: string;
  filings: NormalizedFiling[];
  issues: DataQualityIssue[];
}

const columnHelper = createColumnHelper<NormalizedFiling>();

export function DocumentWorkspace({
  companyId,
  filings,
  issues,
}: DocumentWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inspectId = searchParams.get("inspect");

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [formFilter, setFormFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "filedDate", desc: true },
  ]);
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  const selectedFiling = useMemo(
    () => (inspectId ? filings.find((f) => f.id === inspectId) ?? null : null),
    [filings, inspectId]
  );

  const openInspector = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("inspect", id);
    router.replace(`/companies/${companyId}/filings?${params.toString()}`, {
      scroll: false,
    });
  };

  const closeInspector = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("inspect");
    const qs = params.toString();
    router.replace(
      qs
        ? `/companies/${companyId}/filings?${qs}`
        : `/companies/${companyId}/filings`,
      { scroll: false }
    );
  };

  const formTypes = useMemo(() => {
    const set = new Set<FilingFormType>();
    for (const f of filings) set.add(f.form);
    return Array.from(set).sort();
  }, [filings]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return filings.filter((f) => {
      if (formFilter !== "all" && f.form !== formFilter) return false;
      if (statusFilter === "anomaly" && !f.hasAnomaly) return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "anomaly" &&
        f.status !== statusFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        f.id.toLowerCase().includes(q) ||
        f.form.toLowerCase().includes(q) ||
        (f.financialYear ?? "").toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        (f.lender ?? "").toLowerCase().includes(q) ||
        (f.directorName ?? "").toLowerCase().includes(q)
      );
    });
  }, [filings, searchQuery, formFilter, statusFilter]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("id", {
        header: "Filing ID",
        cell: (info) => (
          <span className="font-mono font-semibold text-zinc-950">
            {info.getValue()}
          </span>
        ),
      }),
      columnHelper.accessor("filedDate", {
        header: "Filed Date",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="tabular-nums">
              <div className="font-mono text-zinc-900">
                {formatDisplayDate(info.getValue())}
              </div>
              {row.dateFormatNormalized && (
                <div className="text-[10px] text-amber-700">
                  raw: {row.originalFiledDate}
                </div>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("form", {
        header: "Form Type",
        cell: (info) => (
          <span className="font-medium text-zinc-900">{info.getValue()}</span>
        ),
      }),
      columnHelper.accessor("financialYear", {
        header: "FY",
        cell: (info) => (
          <span className="font-mono text-zinc-600">
            {info.getValue() ?? "—"}
          </span>
        ),
      }),
      columnHelper.display({
        id: "extracted",
        header: "Extracted Figure",
        cell: (info) => {
          const row = info.row.original;
          if (row.form === "Accounts") {
            return (
              <div className="tabular-nums text-right">
                <div className="font-medium text-zinc-950">
                  {formatINR(row.revenueInr, { compact: true })}
                </div>
                <div className="text-[11px] text-zinc-500">
                  P: {formatINR(row.profitInr, { compact: true })}
                </div>
              </div>
            );
          }
          if (row.amountInr !== null) {
            return (
              <div className="text-right font-mono font-medium text-zinc-900 tabular-nums">
                {formatINR(row.amountInr, { compact: true })}
              </div>
            );
          }
          if (row.shareholders !== undefined) {
            return (
              <div className="text-right text-zinc-700 tabular-nums">
                {row.shareholders} shareholders
              </div>
            );
          }
          if (row.directorName) {
            return (
              <div className="text-right text-zinc-700">{row.directorName}</div>
            );
          }
          return <div className="text-right text-zinc-400">—</div>;
        },
      }),
      columnHelper.accessor("status", {
        header: "Status & Flags",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="flex flex-wrap items-center gap-1">
              <Badge
                tone={
                  row.status === "revised"
                    ? "accent"
                    : row.status === "superseded"
                      ? "warning"
                      : "neutral"
                }
              >
                {row.status}
              </Badge>
              {row.isDuplicateMerged && (
                <Badge tone="warning">deduped</Badge>
              )}
              {row.hasAnomaly && (
                <Badge tone="critical">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  anomaly
                </Badge>
              )}
            </div>
          );
        },
      }),
    ],
    []
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredData,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const handleExportCsv = () => {
    const csv = serializeFilingsToCsv(filteredData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${companyId}-filings.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const json = JSON.stringify(filteredData, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${companyId}-filings-normalized.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetFilters = () => {
    setSearchQuery("");
    setFormFilter("all");
    setStatusFilter("all");
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" || formFilter !== "all" || statusFilter !== "all";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-400" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            }}
            placeholder="Search ID, form, FY, director, lender..."
            aria-label="Search filings"
            className="w-full rounded-sm border border-zinc-200 bg-white py-1.5 pr-8 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={formFilter}
            onChange={(e) => {
              setFormFilter(e.target.value);
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            }}
            aria-label="Filter by form type"
            className="rounded-sm border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">All Forms</option>
            {formTypes.map((form) => (
              <option key={form} value={form}>
                {form}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPagination((p) => ({ ...p, pageIndex: 0 }));
            }}
            aria-label="Filter by status"
            className="rounded-sm border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700 focus:border-zinc-900 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="canonical">Canonical</option>
            <option value="revised">Revised</option>
            <option value="superseded">Superseded</option>
            <option value="anomaly">Flagged Anomalies</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-medium text-zinc-500 underline underline-offset-2 hover:text-zinc-900"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            CSV ({filteredData.length})
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1 rounded-sm border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border-y border-zinc-200">
        <table className="w-full min-w-[700px] border-collapse text-left text-xs">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr
                key={headerGroup.id}
                className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500"
              >
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      className={`py-2.5 px-3 first:pl-2 last:pr-2 ${
                        header.id === "extracted" ? "text-right" : ""
                      }`}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-zinc-900"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          <ArrowUpDown className="h-3 w-3 text-zinc-400" />
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-12 text-center text-xs text-zinc-500"
                >
                  No filings match your search or filter criteria.
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => {
                const isSelected = row.original.id === inspectId;
                return (
                  <tr
                    key={row.id}
                    onClick={() => openInspector(row.original.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openInspector(row.original.id);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect filing ${row.original.id}`}
                    className={`cursor-pointer transition-colors hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none ${
                      isSelected ? "bg-zinc-100/80" : ""
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td
                        key={cell.id}
                        className="py-2.5 px-3 first:pl-2 last:pr-2 align-top"
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
        <div className="tabular-nums">
          Showing{" "}
          <span className="font-medium text-zinc-900">
            {filteredData.length === 0
              ? 0
              : pagination.pageIndex * pagination.pageSize + 1}
          </span>
          –
          <span className="font-medium text-zinc-900">
            {Math.min(
              (pagination.pageIndex + 1) * pagination.pageSize,
              filteredData.length
            )}
          </span>{" "}
          of{" "}
          <span className="font-medium text-zinc-900">
            {filteredData.length}
          </span>{" "}
          filings
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] tabular-nums">
            Page {table.getPageCount() === 0 ? 0 : pagination.pageIndex + 1} of{" "}
            {table.getPageCount()}
          </span>
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
              className="rounded-sm border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
              className="rounded-sm border border-zinc-200 p-1 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <FilingInspectorDrawer
        filing={selectedFiling}
        issues={issues}
        onClose={closeInspector}
        onSelectFilingId={openInspector}
      />
    </div>
  );
}
