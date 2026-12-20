# Build Log — TokenTrim (Meterline)

Honest day-by-day record of how TokenTrim was built.

## Day 1
- **Hours worked:** 0
- **Notes:** No code written yet; work began on Day 6.

## Day 2
- **Hours worked:** 0
- **Notes:** No code written yet; work began on Day 6.

## Day 3
- **Hours worked:** 0
- **Notes:** No code written yet; work began on Day 6.

## Day 4
- **Hours worked:** 0
- **Notes:** No code written yet; work began on Day 6.

## Day 5
- **Hours worked:** 0
- **Notes:** No code written yet; work began on Day 6.

## Day 6
- **Date:** `2026-12-20`
- **Hours worked:** ~7 hours (focused end-to-end build session)
- **What we built:**
  - Scaffolded Next.js 16.5 (App Router), TypeScript, Tailwind CSS v4, ESLint, Vitest v4, and GitHub Actions CI (`.github/workflows/ci.yml` running `lint`, `typecheck`, and `test` on Node 20).
  - Defined Zod schemas and TypeScript types (`lib/types.ts`) and curated a 17-model catalog across 6 providers — OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Meta Llama on Groq (`lib/models.ts`) — with published per-1M-token input/output, cache write/read, and batch discount pricing.
  - Implemented the pure TypeScript deterministic cost engine (`lib/cost-engine.ts`) with strict sequential non-double-counting across 5 levers (Model Downgrade, Prompt Caching on the *recommended* model, Batch Pricing, 30% Smart Routing, and assumed 20% Meterline Committed Capacity), plus `lib/intake-schema.ts`.
  - Wrote 14 passing Vitest unit tests (`tests/cost-engine.test.ts`, `tests/intake-schema.test.ts`, `lib/models.test.ts`).
  - Built `POST /api/intake` using `@google/genai` (`gemini-2.5-flash`, 1,000-char cap, 10 req/min IP limit, 500 calls/day cap, 10s timeout, Zod validation, and graceful fallback when `GEMINI_API_KEY` is absent).
  - Built the UI (`components/IntakeBox.tsx`, `components/WorkloadForm.tsx`, `components/ResultsDashboard.tsx`, `components/LeverSavingsChart.tsx`, `components/OptimizerClient.tsx`, `app/page.tsx`) with `localStorage` persistence, `"Inferred"` badges, Recharts lever chart, tier-specific CTAs, and top-3 model comparison tables.
  - Built lead capture & sharing: `supabase/schema.sql`, `lib/db.ts` (Supabase REST + `/tmp` JSON local fallback), `lib/email.ts` (Resend + console fallback), `POST /api/reports` (server-side recomputation + PII stripping), `app/r/[id]/page.tsx`, and `app/r/[id]/opengraph-image.tsx` (1200×630 dynamic PNG).
  - Fixed the hero/IntakeBox CSS overlap bug so the card sits cleanly below the dark hero.
  - Generated all 13 root-level documentation files.
- **What we learned:**
  - Stacking-context overlap: combining `-mt-12` on `<main>` without `relative z-10` beneath a `relative overflow-hidden` hero caused the hero to paint over the top of `IntakeBox` and clip its button. Removing the negative margin and setting `relative z-10` fixed it cleanly.
  - Next.js 16 `cacheComponents` changes: `export const runtime = "nodejs"` fails builds, and dynamic route params on `/r/[id]` belong inside `<Suspense>` rather than `force-dynamic`.
  - Deterministic lever ordering prevents subtle errors — especially ensuring prompt caching uses the *recommended* model's cache rates (or $0 if unsupported) instead of inflating savings with the original flagship model's rates.
  - Pinning `vitest@^4` avoided a Node 22+ / `@types/node@^20` conflict with Vitest 5 and kept Node 20 CI green.
- **What we got stuck on:**
  - `npx create-next-app` and `next build` (Google Fonts fetch) initially hung/failed inside the offline sandbox until run with network access enabled.
  - First run of `tests/cost-engine.test.ts` failed one sub-assertion because `gemini-3.1-flash-lite` beat `llama-4-scout` on a `balanced` classification workload (`$24.00` vs `$25.40`); switching that sub-case to `cheapest` properly selected Groq's `llama-3.1-8b-instant` (no caching) and verified `$0` cache savings.
  - `git check-ignore` was blocked by sandbox permissions, so `.gitignore` rules for `.env.local` and `!.env.example` were verified by inspecting the file directly.
- **Next steps:**
  - Run 3 real customer interviews and populate `CUSTOMER_CONVERSATIONS.md`.
  - Capture screenshots in `docs/screenshots/`, record a short demo video, and add the live Vercel URL to `README.md`.
  - Configure production `GEMINI_API_KEY`, Supabase credentials (after running `supabase/schema.sql`), and `RESEND_API_KEY` on Vercel.
  - Swap in-memory rate limiting for Upstash Redis before broad public launch.
