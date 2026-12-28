# FileSure — Company Intelligence Dashboard

A production-quality corporate filing intelligence dashboard for **Tarangini Packaging Private Limited**, built with Next.js App Router, TypeScript (strict mode), Tailwind CSS, Recharts, Zod, and TanStack Table.

Transforms raw corporate filings from [`https://careers.filesure.in/public/data/filings.json`](https://careers.filesure.in/public/data/filings.json) into a 60-second executive narrative backed by auditable financial tables, interactive charts, a searchable filing explorer, and a transparent data-quality audit trail.

---

## Architecture & Key Engineering Decisions

### 1. Server-First Data Pipeline & Caching
- **Runtime Validation (`src/lib/filings/schema.ts`)**: All incoming records are validated at runtime with Zod discriminated unions (`Incorporation`, `Accounts`, `Annual return`, `Share allotment`, `Loan registered`, `Loan repaid`, `Director left`, `Director joined`).
- **Next.js 16 Cache Components (`src/lib/filings/fetch-filings.ts`)**: Uses `'use cache'` with `cacheLife("hours")` and `cacheTag("filings")`, combined with React `cache()` for per-request deduplication.
- **Minimal Client JS**: The Server Component (`src/app/page.tsx`) fetches, validates, normalizes, and computes all analytics on the server, passing a typed `CompanyIntelligence` payload to interactive client islands.

### 2. Data Normalization & Integrity (`src/lib/filings/normalize.ts`)
Every transformation is deterministic, explainable, and preserves raw source records:
- **Mixed Monetary Units**: Converts `rupees`, `lakhs`, and `crores` to exact integer INR (`src/lib/filings/units.ts`) for calculations while retaining original units and values.
- **Duplicate Filing ID & Mixed Dates (`S1081`)**: Normalizes `DD/MM/YYYY` (`29/10/2019`) and `YYYY-MM-DD` (`2019-10-29`) to ISO 8601, deduplicates `S1081` into one canonical record, and preserves both raw source objects in `rawRecords`.
- **Revised Financial Statements (`S1171` vs `S1166`)**: Uses `S1171` (`"note": "Revised"`) as the canonical figure for `FY 2021-22`, marks `S1166` as `superseded`, and surfaces the exact revision delta.
- **Missing Financial Year (`FY 2020-21`)**: Represented as an explicit `null` gap—never zero-filled or interpolated. Charts render a broken series and `FY 2021-22` YoY growth is marked `—`.
- **Suspected Unit Mislabelling (`S1239`)**: `FY 2023-24` is reported as `8.91 lakhs` between `6.38 crores` (`FY 2022-23`) and `1124.6 lakhs` (`FY 2024-25`). Preserved strictly as reported by default, flagged as a critical scale anomaly, with an optional *"Preview S1239 as Crores"* analytical toggle.
- **Chronological Conflict (`S1190` vs `S1102`)**: `S1190` (`Loan repaid`, `2019-06-30`) precedes `S1102` (`Loan registered`, `2020-01-20`) by 204 days despite carrying a higher filing ID. Both dates are preserved intact and flagged across the Corporate Timeline and Data Quality log.

### 3. Editorial UI & Interactive Features
- **Left Navigation Rail + Top Utility Bar**: Responsive shell (`src/components/layout/AppShell.tsx`) with section jump-links, `/` keyboard search shortcut, critical notice counter, and one-click CSV export.
- **60-Second Company Story + Financial Performance**: Asymmetric 65/35 layout pairing Recharts visualizations (with Revenue/Profit and Net Margin % views) with a 4-chapter chronological narrative featuring clickable filing citations.
- **Filing Explorer & Record Inspector**: Powered by `@tanstack/react-table` with search, form/status filtering, sorting, post-filter pagination, filtered CSV export, and a slide-over Record Inspector Drawer displaying normalized fields alongside raw JSON.

---

## Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run unit tests (Vitest)
npm test

# Typecheck, lint, and production build
npx tsc --noEmit
npm run lint
npm run build
```

---

## Deploying to Vercel

This project is ready for zero-config deployment on Vercel:
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Vercel automatically detects Next.js (`npm run build`) and deploys with ISR/Cache Components enabled.
