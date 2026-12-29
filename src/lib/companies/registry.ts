export interface CompanySourceConfig {
  id: string;
  name: string;
  shortName: string;
  entityType: string;
  sector: string;
  dataSourceUrl: string;
  isDemo: boolean;
}

export const DEFAULT_COMPANY_ID = "tarangini-packaging";

export const COMPANY_REGISTRY: Record<string, CompanySourceConfig> = {
  "tarangini-packaging": {
    id: "tarangini-packaging",
    name: "Tarangini Packaging Private Limited",
    shortName: "Tarangini Packaging",
    entityType: "Private Limited Company",
    sector: "Packaging & Manufacturing (Inferred from Name)",
    dataSourceUrl: "https://careers.filesure.in/public/data/filings.json",
    isDemo: true,
  },
};

export function getCompanyConfig(id: string): CompanySourceConfig | null {
  return COMPANY_REGISTRY[id] ?? null;
}

export function getAllCompanyConfigs(): CompanySourceConfig[] {
  return Object.values(COMPANY_REGISTRY);
}
