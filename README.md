# TokenTrim — LLM Cost Optimizer (by Meterline)

TokenTrim is a free, no-signup LLM cost optimizer built for engineering leaders and technical founders running production AI workloads across multiple model providers. Users describe their workloads in plain English (or enter them manually), and TokenTrim computes deterministic, non-double-counted savings across model downgrades, prompt caching, batch pricing, smart routing, and Meterline's assumed 20% committed-use capacity discount. Every audit generates a privacy-safe shareable link and dynamic Open Graph preview card for internal budget reviews.

**Live URL:** `[TODO: Add deployed Vercel URL, e.g. https://tokentrim-meterline.vercel.app]`

## Screenshots & Demo

**Demo Video:** `[TODO: Add 2–3 minute Loom/YouTube walkthrough link]`

| Screen | Preview |
| --- | --- |
| Hero & Plain-English Intake | `![Hero and Plain-English Intake](docs/screenshots/hero.png)` |
| Multi-Line Workload Form & Inferred Badges | `![Workload Form](docs/screenshots/workload-form.png)` |
| Results Dashboard & Savings Bar Chart | `![Results Dashboard](docs/screenshots/results-dashboard.png)` |
| Shareable Public Report (`/r/[id]`) | `![Shareable Report](docs/screenshots/public-report.png)` |

> Place captured screenshots in `docs/screenshots/` matching the relative paths above.

## Quick Start

### Prerequisites

- Node.js 20+ (CI runs on Node 20; local dev tested on Node 24)
- npm 10+

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in the keys you want enabled:

```bash
cp .env.example .env.local
```

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Enables plain-English AI intake via `gemini-2.5-flash`. If missing, the UI gracefully falls back to the manual form. |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL for persistent report storage. If missing, falls back to local JSON (`os.tmpdir()/tokentrim-reports.json`) + in-memory `Map`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Public Supabase anon key reserved for future client-side auth/reads. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-only key used by `lib/db.ts` to write and query `public.reports`. |
| `RESEND_API_KEY` | Optional | Enables transactional report emails via Resend. If missing, payloads log cleanly to the server console. |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical base URL for share links (e.g. `http://localhost:3001` locally, Vercel domain in prod). |

To enable Supabase persistence, run [`supabase/schema.sql`](supabase/schema.sql) once in the Supabase SQL Editor.

### 3. Run Locally on Port 3001

```bash
npx next dev -p 3001
```

Open `http://localhost:3001`. You can also verify tests, types, and lint locally:

```bash
npm run typecheck
npm run lint
npm run test
```

### 4. Deploy to Vercel

1. Push the repository to GitHub.
2. Import the repository into Vercel (framework preset: **Next.js**).
3. Add the environment variables above in **Project Settings → Environment Variables** (set `NEXT_PUBLIC_APP_URL` to your production URL).
4. Deploy. CI (`.github/workflows/ci.yml`) runs `lint`, `typecheck`, and `test` on every push to `main`.

## Decisions

1. **Deterministic TypeScript math instead of LLM-estimated savings.**
   LLMs frequently hallucinate unit rates and double-count overlapping discounts. By restricting Gemini strictly to *structured intake parsing* (`app/api/intake/route.ts`) and executing every calculation in pure TypeScript (`lib/cost-engine.ts`), every dollar figure is reproducible, unit-tested, and verifiable.
2. **Strict sequential lever ordering (no double counting).**
   The five levers apply strictly to the *remaining* balance after the previous lever: Model Downgrade → Prompt Caching (on the *recommended* model, not the old one) → Batch Pricing → Smart Routing (30% split to cheapest small model) → Assumed 20% Meterline committed capacity. This sacrifices slightly flashier headline numbers in exchange for CFO-credible math.
3. **Graceful fallbacks when external API keys are absent.**
   TokenTrim works end-to-end without `GEMINI_API_KEY`, Supabase credentials, or `RESEND_API_KEY`: intake falls back to the manual form with starter samples, storage falls back to a local temp JSON store + `Map`, and email logs cleanly without throwing. Reviewers and local contributors can run the complete flow in seconds.
4. **Recomputing reports server-side on `POST /api/reports` and stripping lead PII from public reads.**
   Even though the client sends `report`, the server recomputes `calculateWorkloadReport(lines)` before saving so shared `/r/[id]` links cannot be spoofed with tampered savings. `getReportById` returns only `{ id, createdAt, lines, report }`, ensuring `email` and `companyName` never leak into public pages, metadata, or OG images.
5. **Pinning Vitest to v4 (`vitest@^4`) and keeping Next.js 16 `cacheComponents` compatible.**
   Vitest 5 requires Node 22+ and conflicted with `@types/node@^20` and our Node 20 GitHub Actions target, so we pinned `vitest@^4`. Similarly, we omitted incompatible `runtime` / `dynamic` segment exports and wrapped `/r/[id]` data loading in `<Suspense>` to work cleanly with Next.js 16's partial prerendering.
