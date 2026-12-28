import { z } from "zod";

export const MonetaryUnitSchema = z.enum(["rupees", "lakhs", "crores"]);
export type MonetaryUnit = z.infer<typeof MonetaryUnitSchema>;

const BaseFilingSchema = z.object({
  id: z.string().min(1),
  filed: z.string().min(1),
  financial_year: z.string().nullable(),
});

export const IncorporationFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Incorporation"),
  directors: z.array(z.string().min(1)).min(1),
  capital_inr: z.number().nonnegative(),
});

export const AccountsFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Accounts"),
  financial_year: z.string().min(1),
  unit: MonetaryUnitSchema,
  revenue: z.number(),
  profit: z.number(),
  note: z.string().optional(),
});

export const AnnualReturnFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Annual return"),
  financial_year: z.string().min(1),
  shareholders: z.number().int().nonnegative(),
});

export const ShareAllotmentFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Share allotment"),
  shares: z.number().int().positive(),
  raised_inr: z.number().nonnegative(),
});

export const LoanRegisteredFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Loan registered"),
  lender: z.string().min(1),
  amount_inr: z.number().nonnegative(),
});

export const LoanRepaidFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Loan repaid"),
  lender: z.string().min(1),
  amount_inr: z.number().nonnegative(),
});

export const DirectorLeftFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Director left"),
  name: z.string().min(1),
});

export const DirectorJoinedFilingSchema = BaseFilingSchema.extend({
  form: z.literal("Director joined"),
  name: z.string().min(1),
});

export const RawFilingSchema = z.discriminatedUnion("form", [
  IncorporationFilingSchema,
  AccountsFilingSchema,
  AnnualReturnFilingSchema,
  ShareAllotmentFilingSchema,
  LoanRegisteredFilingSchema,
  LoanRepaidFilingSchema,
  DirectorLeftFilingSchema,
  DirectorJoinedFilingSchema,
]);

export type RawFiling = z.infer<typeof RawFilingSchema>;
export type RawAccountsFiling = z.infer<typeof AccountsFilingSchema>;

export const RawFilingsDatasetSchema = z.object({
  note: z.string().optional(),
  company: z.string().min(1),
  filings: z.array(RawFilingSchema),
});

export type RawFilingsDataset = z.infer<typeof RawFilingsDatasetSchema>;

export type FilingFormType = RawFiling["form"];

export type FilingStatus = "canonical" | "revised" | "superseded";

export type DataQualitySeverity = "critical" | "warning" | "info";

export type DataQualityCategory =
  | "duplicate_filing_id"
  | "mixed_date_format"
  | "revised_statement"
  | "missing_financial_year"
  | "missing_annual_return"
  | "suspected_unit_mismatch"
  | "chronological_conflict"
  | "id_sequence_mismatch"
  | "mixed_units";

export interface DataQualityIssue {
  id: string;
  category: DataQualityCategory;
  severity: DataQualitySeverity;
  title: string;
  description: string;
  handling: string;
  affectedFilingIds: string[];
  affectedFinancialYears: string[];
}

export interface NormalizedFiling {
  id: string;
  form: FilingFormType;
  filedDate: string; // ISO YYYY-MM-DD
  originalFiledDate: string;
  dateFormatNormalized: boolean;
  financialYear: string | null;
  status: FilingStatus;
  supersededBy?: string;
  supersedes?: string;
  isDuplicateMerged: boolean;
  hasAnomaly: boolean;
  anomalyIds: string[];
  // Normalized monetary values in exact INR (integer rupees)
  revenueInr: number | null;
  profitInr: number | null;
  amountInr: number | null; // capital_inr, raised_inr, or loan amount_inr
  originalUnit: MonetaryUnit | "inr" | null;
  originalRevenue: number | null;
  originalProfit: number | null;
  // Form-specific metadata
  directors?: string[];
  directorName?: string;
  shareholders?: number;
  shares?: number;
  lender?: string;
  note?: string;
  summary: string;
  // Complete audit trail of raw source object(s)
  rawRecords: RawFiling[];
}
