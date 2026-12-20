# Retrospective — TokenTrim (Meterline)

## 1. Hardest Bug Hit & How We Solved It

The trickiest visual bug was the dark hero band overlapping the top of the plain-English **IntakeBox** card, clipping the `"Plain-English AI Intake"` badge and the **"Use example prompt"** button. On paper, putting `-mt-12` on `<main>` to give a sleek overlapping-card SaaS look seemed straightforward. In practice, because the hero `<section>` had `relative overflow-hidden` (creating its own stacking context) while `<main>` had no positioning or `z-index`, the browser painted the hero background right over the top 48 pixels of the card. Instead of stacking hacks that risk clipping focus outlines or breaking mobile viewports, we removed `-mt-12`, tightened the hero's bottom padding (`pb-14 sm:pb-16`), and added explicit `relative z-10` plus crisp top padding (`pt-8 sm:pt-10`) on `<main>` and `IntakeBox`.

On the logic side, the most important bug we caught early was in `tests/cost-engine.test.ts`: a test asserting that a downgraded `balanced` classification workload would land on Groq's `llama-4-scout` (no caching) unexpectedly selected Google's `gemini-3.1-flash-lite`, which beat it by `$1.40/mo`. That proved the engine was doing its job honestly across all six providers rather than matching our assumption. Updating that sub-case to `cheapest` verified Groq's `llama-3.1-8b-instant` properly yields `$0` caching savings even when the original flagship model supports caching.

## 2. A Decision Reversed During the Build & Why

Midway through building `app/api/reports/route.ts`, we reversed our initial instinct to store the client-submitted `report` object as-is. Originally the prompt asked the endpoint to accept `{ email, companyName?, role?, spendBand?, lines, report }`, and simply persisting `report` would have been fewer lines of code. However, because `/r/[id]` renders public shareable savings figures and a 1200×630 Open Graph card designed to be posted in Slack or forwarded to a CFO, blindly trusting client-computed totals meant anyone could POST fake `$500,000/yr saved` numbers under the Meterline brand. Recomputing `calculateWorkloadReport(lines)` server-side after validating every `modelId` against `lib/models.ts` took five extra lines and guaranteed every public report URL is mathematically honest.

We also reversed using the latest `vitest@latest` (v5) once npm surfaced a peer dependency conflict with `@types/node@^20`. Checking `npm view vitest engines` revealed Vitest 5 requires Node 22+, which would have broken our Node 20 GitHub Actions CI workflow. Pinning `vitest@^4` solved both issues cleanly.

## 3. How the Intake Prompt Evolved

A naive intake prompt like *"Extract LLM workloads as JSON from this user description"* breaks immediately on realistic founder input such as:

> *"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."*

Three failure modes surfaced with a naive prompt: (1) free-form model strings like `"gpt-4o"` that fail catalog lookup, (2) percentage-vs-decimal ambiguity (returning `60` instead of `0.6` for `repeatedPrefixShare`), and (3) silently inventing token counts without telling the user which fields were guessed.

We fixed all three by combining prompt engineering with strict validation. First, `buildSystemInstruction()` injects the live `MODELS` catalog directly into the prompt with explicit mapping hints (`"GPT-4-class"` → `openai / gpt-6.3-astra`). Second, it explicitly instructs `gemini-2.5-flash` to use realistic defaults, keep shares strictly in `[0, 1]`, and list every estimated field by exact camelCase name in `inferredFields`. Third, `IntakeResponseSchema` enforces hard numeric bounds and `app/api/intake/route.ts` sanitizes any stray `modelId` back to a valid provider model with a visible warning.

## 4. How We Used AI Coding Tools (Antigravity + Gemini)

We used Antigravity (powered by Gemini) to scaffold the Next.js project, research published 2026 provider pricing pages, generate Tailwind UI components, write Zod schemas and route handlers, and draft documentation. It dramatically compressed boilerplate work — especially wiring `ImageResponse` for `/r/[id]/opengraph-image`, creating consistent accessible form labels across `WorkloadForm.tsx`, and drafting clean TypeScript types.

What we **did not** trust blindly was financial math, dependency compatibility, and build assumptions. Every cost-engine invariant (especially non-double-counting and applying prompt caching to the *recommended* model rather than the original model) was locked down with explicit Vitest assertions rather than eyeballing generated code. We also caught two concrete mistakes by reading tool outputs carefully: first, the AI initially assumed `llama-4-scout` would be the cheapest `balanced` classification model without calculating the exact token totals (caught by Vitest); second, `export const runtime = "nodejs"` was emitted in `app/api/intake/route.ts` even though Next.js 16 `cacheComponents` rejects it (caught by `next build`).

## 5. Honest Self-Rating (1–10)

- **Discipline (9/10):** Every step ended with green `typecheck`, `lint`, `test`, and production `build` checks, and we never shipped unverified fallbacks or skipped edge-case tests.
- **Code quality (9/10):** Strict TypeScript, shared Zod schemas, pure deterministic engine isolation, server-side report recomputation, and PII stripping make the codebase easy to read and extend.
- **Design sense (7/10):** The high-contrast slate/emerald palette, responsive tables, and Recharts breakdown look crisp, though we hit an initial hero-overlap CSS bug and haven't yet added dark-mode toggle or interactive sliders.
- **Problem-solving (9/10):** Catching the Vitest 5 / Node 20 engine mismatch, Next.js 16 `cacheComponents` constraint, and `gemini-3.1-flash-lite` pricing nuance resolved root causes immediately instead of patching symptoms.
- **Product thinking (8/10):** Graceful zero-config fallbacks, honest `already_efficient` handling (no invented savings), `"Inferred"` badges, and privacy-safe `/r/[id]` share links fit a real B2B growth loop well — validating with real customer interviews is the key remaining gap.
