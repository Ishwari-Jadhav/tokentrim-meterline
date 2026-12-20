# Architecture — TokenTrim (Meterline)

TokenTrim is a single-repo Next.js App Router application designed around a strict boundary between **untrusted AI parsing**, **deterministic financial math**, and **privacy-safe report sharing**.

## System Diagram

```mermaid
flowchart LR
    U[User Browser] --> UI["Next.js App Router UI\n(IntakeBox + WorkloadForm + ResultsDashboard)"]

    UI -->|"POST /api/intake\n{ description <= 1,000 chars }"| INTAKE["/api/intake Route\nIP Rate Limit (10/min)\nDaily Cap (500/day)\n10s AbortSignal Timeout"]
    INTAKE -->|"@google/genai\ngemini-2.5-flash"| GEMINI["Gemini API\n(Structured JSON)"]
    GEMINI --> ZOD["Zod Validation\n(IntakeResponseSchema)\n+ Catalog Sanitizer"]
    ZOD -->|"Parsed lines + inferredFields\n(or fallback sample)"| UI

    UI -->|"Pure client math\n(instant, zero latency)"| ENGINE["Deterministic Cost Engine\nlib/cost-engine.ts\n+ lib/models.ts"]
    ENGINE --> UI

    UI -->|"POST /api/reports\n{ email, meta, lines }"| REPORTS["/api/reports Route\nZod + IP Rate Limit\nServer-side Recompute"]
    REPORTS --> DB["lib/db.ts\nSupabase REST API\n(or local /tmp JSON fallback)"]
    REPORTS --> EMAIL["lib/email.ts\nResend API\n(or console-log fallback)"]
    REPORTS -->|"{ id, publicUrl, emailSent }\n(PII stripped)"| UI

    PUBLIC[Shared Link Viewer / Social Crawler] -->|"GET /r/[id]"| PAGE["app/r/[id]/page.tsx\nPublic Report (no PII)\n+ generateMetadata"]
    PUBLIC -->|"GET /r/[id]/opengraph-image"| OG["app/r/[id]/opengraph-image.tsx\nImageResponse 1200x630 PNG"]
    PAGE --> DB
    OG --> DB
```

## Data Flow: Plain-English Input to Shareable Report

1. **Intake (Optional AI):** A user enters a plain-English description in `IntakeBox`. `POST /api/intake` checks length (≤ 1,000 chars), IP rate limit, and daily call cap, then asks `gemini-2.5-flash` for JSON constrained by `intakeJsonSchema`. The output is verified by `IntakeResponseSchema.safeParse()` and every `modelId` is checked against `MODELS`. Fields not explicitly stated by the user are listed in `inferredFields`.
2. **Review & Edit:** Parsed lines populate `WorkloadForm` (persisted to `localStorage` under `tokentrim:workloads:v1`). Fields marked `"Inferred"` display an amber badge until the user edits and confirms them. If AI parsing is unavailable or times out, an inline warning banner appears and the manual form remains ready.
3. **Deterministic Calculation:** Clicking **Calculate Savings** calls `calculateWorkloadReport(lines)` directly in the browser using `lib/models.ts`. Five levers execute sequentially on remaining cost:
   - Model Downgrade (quality- & context-constrained cheapest model + top 3 alternatives)
   - Prompt Caching (applied strictly to the *recommended* model's cache pricing)
   - Batch Pricing (applied to `batchEligibleShare` of remaining post-cache cost)
   - Smart Routing (30% split to cheapest compatible small model when recommended model is not already `small`)
   - Meterline Committed Capacity (flat 20% assumed discount off remaining optimized list price)
4. **Lead Capture & Persistence:** Submitting the Save & Share form sends `{ email, companyName?, role?, spendBand?, lines }` to `POST /api/reports`. The server validates inputs with Zod, **recomputes the report deterministically** from `lines` (preventing client tampering), stores it via `lib/db.ts`, emails the link via `lib/email.ts`, and returns `{ id, publicUrl, emailSent }` without echoing private lead fields.
5. **Public Share & Social Preview:** Visiting `/r/[id]` streams the public-safe projection (`id`, `createdAt`, `lines`, `report`) inside a `<Suspense>` boundary. Dynamic `generateMetadata` points social crawlers to `/r/[id]/opengraph-image`, which renders a 1200×630 PNG via `next/og`'s `ImageResponse`.

## Stack Choices

- **Next.js (App Router, v16.5):** Single deployment for UI, API route handlers, server-rendered `/r/[id]` pages, SEO metadata, and dynamic `ImageResponse` OG cards without running a separate backend service.
- **TypeScript (`strict: true`):** End-to-end type safety across Zod schemas, the model catalog, API contracts, and UI components, enforced in CI via `tsc --noEmit`.
- **Tailwind CSS (v4):** Rapid iteration on clean, high-contrast responsive layouts without CSS bundle bloat or cascading selector bugs.
- **Vitest (v4):** Fast native TypeScript unit tests with Node 20 CI compatibility, verifying financial math invariants and schema rejection rules in under 2 seconds.

## Bounded LLM Cost & Latency

Only one endpoint (`/api/intake`) invokes an LLM, and five guardrails bound both spend and tail latency:

- **Model choice:** `gemini-2.5-flash` (low cost per token, low latency, strong JSON schema adherence).
- **Input length cap:** Hard rejection (`HTTP 400`) above `1,000` characters.
- **Timeout:** `AbortSignal.timeout(10_000)` cancels slow upstream requests at 10 seconds and falls back cleanly.
- **Per-IP rate limit:** In-memory sliding window of `10` requests per minute per IP (`HTTP 429` with `Retry-After`).
- **Global daily call cap:** Hard cap of `500` calls per UTC day (`HTTP 429`). At typical input/output sizes (~1,200 input + ~500 output tokens including catalog prompt), 500 calls/day keeps worst-case spend well below **$5/day**.

## Scaling to 10,000 Reports / Day

The current implementation is intentionally minimal for single-region launch velocity. To handle 10,000 saved reports/day (~7 req/min average, ~100+ req/min peak) reliably across serverless instances:

1. **Distributed rate limiting & daily caps:** Replace the in-memory `Map` and `dailyCounter` in `/api/intake` and `/api/reports` with **Upstash Redis** (atomic sliding-window counters shared across all edge/serverless workers).
2. **Database pooling & indexing:** Move from direct PostgREST `fetch` calls (if query volume grows) to **Supabase Pooler (PgBouncer)** with read replicas for public `/r/[id]` lookups, and add TTL archival for old anonymous audits.
3. **Queued email delivery:** Offload `sendReportEmail` to an asynchronous queue (e.g., **Inngest**, **Trigger.dev**, or **Upstash QStash**) with retries and dead-letter alerting so Resend slowdowns never block `POST /api/reports` latency.
4. **Edge caching for public reports & OG images:** Saved reports are immutable snapshots, so `/r/[id]` and `/r/[id]/opengraph-image` can serve `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800` via Vercel's CDN, cutting DB reads by >95%.
5. **Observability & abuse controls:** Add Cloudflare Turnstile on `/api/intake` if bot traffic appears, plus structured logging (Sentry / Axiom) tracking intake fallback rate, p95 latency, and daily Gemini spend.
