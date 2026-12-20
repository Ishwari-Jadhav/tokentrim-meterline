# Automated Tests — TokenTrim

TokenTrim uses **Vitest v4** (`vitest.config.ts`) to verify all deterministic pricing math, catalog integrity, and LLM output validation rules.

## Running Tests

```bash
npm run test
```

Interactive UI mode:

```bash
npx vitest --ui
```

Typecheck and lint checks run alongside tests in CI (`.github/workflows/ci.yml`):

```bash
npm run typecheck
npm run lint
npm run test
```

## Test Summary

| Test File | Test Count | Focus |
| --- | --- | --- |
| [`tests/cost-engine.test.ts`](tests/cost-engine.test.ts) | 6 | Baseline math, sequential non-double-counting invariant, tier classification, recommended-model caching, multi-line aggregation |
| [`tests/intake-schema.test.ts`](tests/intake-schema.test.ts) | 2 | Valid structured AI intake payload acceptance and malformed/out-of-bounds rejection |
| [`lib/models.test.ts`](lib/models.test.ts) | 6 | Schema validation for every model, unique IDs, all 6 provider tiers, lookup helpers, `WorkloadLineSchema` bounds |
| **Total** | **14** | **All passing** (`8` dedicated tests in `tests/` + `6` catalog tests in `lib/`) |

## Detailed Coverage

### `tests/cost-engine.test.ts` (6 tests)

1. **`calculates baseline monthly cost accurately from published model prices`** — Verifies exact monthly list cost (`$1,800`) for 100k requests of `claude-opus-5-5` at 2,000 input / 500 output tokens and confirms `totalAnnualSavings === totalMonthlySavings * 12`.
2. **`never double-counts savings across all 5 optimization levers`** — Asserts every lever is non-negative and proves `currentMonthlyCost - (downgrade + caching + batch + routing + committedCapacity) === optimizedMonthlyCost` within floating-point tolerance (`1e-8`). Also checks `top3Alternatives` length and assumption notes (`30%` routing, `20%` committed capacity).
3. **`returns already_efficient and does not invent technical savings for optimal small setup`** — Runs a low-volume `llama-3.1-8b-instant` classification workload with 0% cache and 0% batch; verifies `downgrade === 0`, `caching === 0`, `batch === 0`, `routing === 0`, exact 20% committed discount (`$0.66` on `$3.30`), and `summaryTier === "already_efficient"`.
4. **`returns high_savings when monthly savings exceed $1,000`** — Runs a high-volume `gpt-6.3-astra` agentic workload and confirms `totalMonthlySavings > 1000`, `summaryTier === "high_savings"`, and a cheaper recommended model.
5. **`computes prompt caching using the recommended model pricing, not the original model`** — Proves two cases:
   - A `frontier` `code` workload on `gpt-6.3-astra` downgraded to `deepseek-v4-pro` calculates caching savings using DeepSeek V4 Pro's `$0.66` input / `$0.022` cache-read rates (far lower than GPT-6.3 Astra's rates).
   - A `cheapest` `classification` workload downgraded to `llama-3.1-8b-instant` (Groq, no caching published) produces strictly `$0` caching savings even though the original model supports caching.
6. **`aggregates multi-line workload reports to exactly match the sum of individual lines`** — Confirms baseline spend, optimized spend, total monthly/annual savings, and all five individual lever totals match the exact sum of calling `calculateLineCost` on each line.

### `tests/intake-schema.test.ts` (2 tests)

1. **`accepts valid structured LLM intake JSON`** — Validates a complete multi-field intake payload including `inferredFields`, `assumptions`, and `warnings`.
2. **`rejects malformed or out-of-bounds LLM intake JSON cleanly`** — Verifies rejection of negative `requestsPerMonth`, unknown provider (`"cohere"`), `repeatedPrefixShare > 1`, missing required fields, empty `workloads` array, and `requestsPerMonth` exceeding `MAX_REQUESTS_PER_MONTH` (`1_000_000_000`).

### `lib/models.test.ts` (6 tests)

1. Validates every entry in `MODELS` against `ModelSpecSchema`.
2. Enforces unique `model.id` values across the catalog.
3. Confirms all 6 providers have at least a `flagship` and `small` tier model.
4. Tests `getModelById` hit and miss behavior.
5. Validates a well-formed `WorkloadLineSchema` object.
6. Rejects out-of-range share values (`repeatedPrefixShare > 1`).

## Latest Verification Run

- Date: `2026-12-20`
- Result: `Test Files 3 passed (3) | Tests 14 passed (14)`
