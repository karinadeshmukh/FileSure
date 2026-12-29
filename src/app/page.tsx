import { redirect } from "next/navigation";
import { DEFAULT_COMPANY_ID } from "@/lib/companies/registry";

export default function RootRedirectPage() {
  redirect(`/companies/${DEFAULT_COMPANY_ID}/dashboard`);
}
