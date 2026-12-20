# Pricing Sources — TokenTrim Model Catalog

All prices below reflect the exact published USD per-1M-token rates stored in [`lib/models.ts`](lib/models.ts).

**Last Checked:** `2026-12-20`

> **Note:** Prices are standard global API list rates. Regional data-residency surcharges (e.g., EU/US-only routing) and long-context tier multipliers are noted below where applicable. DeepSeek lists off-peak rates (peak hours Mon–Fri 01:00–04:00 & 06:00–10:00 UTC are 2×).

## OpenAI

- **Official pricing page:** https://openai.com/api/pricing
- **Notes:** Short-context rates (`<= 272K` input tokens). Prompt cache write reflects 30-minute TTL (`1.25×` input). Batch API offers 50% off standard token rates.

| Model ID | Name | Tier | Context Window | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `gpt-6.3-astra` | GPT-6.3 Astra | flagship | 400,000 | $8.00 | $40.00 | $10.00 | $0.40 | 50% |
| `gpt-6.2-sol` | GPT-6.2 Sol | mid | 400,000 | $2.00 | $10.00 | $2.50 | $0.10 | 50% |
| `gpt-6-luna` | GPT-6 Luna | small | 400,000 | $0.10 | $0.50 | $0.125 | $0.01 | 50% |

## Anthropic

- **Official pricing page:** https://docs.anthropic.com/en/docs/about-claude/pricing
- **Notes:** 5-minute TTL cache writes (`1.25×` input; 1-hour TTL is `2.0×`). Cache reads are `0.05×` on Opus/Sonnet and `0.1×` on Haiku (`<= 100K` standard rate; prompts `> 100K` on Haiku are `$0.50 / $2.50`). Batch API offers 50% off and stacks with prompt caching.

| Model ID | Name | Tier | Context Window | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `claude-opus-5-5` | Claude Opus 5.5 | flagship | 1,000,000 | $4.00 | $20.00 | $5.00 | $0.20 | 50% |
| `claude-sonnet-5-5` | Claude Sonnet 5.5 | mid | 1,000,000 | $2.00 | $10.00 | $2.50 | $0.10 | 50% |
| `claude-haiku-5-5` | Claude Haiku 5.5 | small | 1,000,000 | $0.10 | $0.50 | $0.125 | $0.01 | 50% |

## Google (Gemini)

- **Official pricing page:** https://ai.google.dev/gemini-api/docs/pricing
- **Notes:** Standard paid-tier rates (`<= 200K` input tokens for Pro). Context caching reads receive ~90% discount off input (storage billed separately per hour). Batch API offers 50% off.

| Model ID | Name | Tier | Context Window | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `gemini-3.1-pro-preview` | Gemini 3.1 Pro | flagship | 1,000,000 | $2.00 | $12.00 | — | $0.20 | 50% |
| `gemini-3.8-flash` | Gemini 3.8 Flash | mid | 1,000,000 | $0.75 | $3.75 | — | $0.075 | 50% |
| `gemini-3.1-flash-lite` | Gemini 3.1 Flash-Lite | small | 1,000,000 | $0.10 | $0.40 | — | $0.01 | 50% |

## Mistral

- **Official pricing page:** https://mistral.ai/pricing
- **Notes:** Standard global API rates (EU data residency adds ~10%). Cached inputs receive ~90% discount. Asynchronous Batch API offers 50% off.

| Model ID | Name | Tier | Context Window | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `mistral-large-4` | Mistral Large 4 | flagship | 256,000 | $0.70 | $2.10 | — | $0.07 | 50% |
| `mistral-5-flash` | Mistral 5 Flash | mid | 256,000 | $0.21 | $0.60 | — | $0.025 | 50% |
| `mistral-5-nano` | Mistral 5 Nano | small | 128,000 | $0.105 | $0.30 | — | $0.0125 | 50% |

## DeepSeek

- **Official pricing page:** https://api-docs.deepseek.com/quick_start/pricing
- **Notes:** Off-peak rates shown; peak hours (Mon–Fri 01:00–04:00 & 06:00–10:00 UTC, excluding Chinese public holidays) are 2×. DeepSeek currently exposes two active API tiers (V4 Pro flagship and V4.1 Flash small/fast) with no separate batch API discount.

| Model ID | Name | Tier | Context Window | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `deepseek-v4-pro` | DeepSeek V4 Pro | flagship | 1,000,000 | $0.66 | $1.98 | — | $0.022 | — |
| `deepseek-flash` | DeepSeek V4.1 Flash | small | 1,000,000 | $0.15 | $0.60 | — | $0.003 | — |

## Meta Llama on Groq

- **Official pricing page:** https://groq.com/pricing
- **Notes:** On-demand LPU inference pricing. Batch API offers 50% off. Prompt caching pricing is not published for these Meta Llama weights on Groq.

| Model ID | Name | Tier | Context Window | Input ($/1M) | Output ($/1M) | Cache Write ($/1M) | Cache Read ($/1M) | Batch Discount |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `llama-3.3-70b-versatile` | Llama 3.3 70B Versatile (Groq) | flagship | 131,072 | $0.59 | $0.79 | — | — | 50% |
| `meta-llama/llama-4-scout-17b-16e-instruct` | Llama 4 Scout 17B (Groq) | mid | 131,072 | $0.11 | $0.34 | — | — | 50% |
| `llama-3.1-8b-instant` | Llama 3.1 8B Instant (Groq) | small | 131,072 | $0.05 | $0.08 | — | — | 50% |

## Refresh Process

1. Re-verify provider pricing pages quarterly or whenever a major model generation ships.
2. Update [`lib/models.ts`](lib/models.ts) and this file together in the same commit.
3. Run `npm run test` to confirm `lib/models.test.ts` and `tests/cost-engine.test.ts` pass against updated rates.
