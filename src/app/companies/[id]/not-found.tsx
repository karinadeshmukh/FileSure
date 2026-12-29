import Link from "next/link";
import { Building2, ArrowRight } from "lucide-react";
import { DEFAULT_COMPANY_ID } from "@/lib/companies/registry";

export default function CompanyNotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="max-w-md border border-zinc-200 bg-white p-6 text-center">
        <Building2 className="mx-auto h-7 w-7 text-zinc-400" />
        <h1 className="mt-3 text-base font-semibold text-zinc-950">
          Company profile not found
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
          The requested company identifier is not registered in this FileSure
          workspace. Open the demonstration profile for Tarangini Packaging
          Private Limited to explore the platform.
        </p>
        <Link
          href={`/companies/${DEFAULT_COMPANY_ID}/dashboard`}
          className="mt-4 inline-flex items-center gap-1.5 rounded-sm bg-zinc-950 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
        >
          Open Tarangini Packaging
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
