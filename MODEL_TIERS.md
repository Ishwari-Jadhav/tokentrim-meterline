# Model Quality Tiers — TokenTrim

TokenTrim classifies every model in [`lib/models.ts`](lib/models.ts) into one of three quality capability tiers per task type:

- **`frontier`** — Suitable for high-stakes, complex, or multi-step reasoning tasks where accuracy dominates cost.
- **`balanced`** — Strong quality-to-price ratio for production workloads with moderate ambiguity.
- **`cheapest`** — Cost-optimized tier best suited for constrained extraction, routing, tagging, or low-risk drafts.

A model satisfies a workload's `qualityRequirement` when its tier rank meets or exceeds the requested rank (`frontier` > `balanced` > `cheapest`).

## Full Matrix (`taskQualityTiers`)

| Model | Provider | Chat | Classification | Summarization | Code | RAG | Agentic |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GPT-6.3 Astra | OpenAI | frontier | frontier | frontier | frontier | frontier | frontier |
| GPT-6.2 Sol | OpenAI | frontier | frontier | frontier | balanced | balanced | balanced |
| GPT-6 Luna | OpenAI | balanced | balanced | balanced | cheapest | cheapest | cheapest |
| Claude Opus 5.5 | Anthropic | frontier | frontier | frontier | frontier | frontier | frontier |
| Claude Sonnet 5.5 | Anthropic | frontier | frontier | frontier | frontier | balanced | balanced |
| Claude Haiku 5.5 | Anthropic | balanced | balanced | balanced | cheapest | cheapest | cheapest |
| Gemini 3.1 Pro | Google | frontier | frontier | frontier | frontier | frontier | frontier |
| Gemini 3.8 Flash | Google | balanced | frontier | balanced | balanced | balanced | balanced |
| Gemini 3.1 Flash-Lite | Google | cheapest | balanced | cheapest | cheapest | cheapest | cheapest |
| Mistral Large 4 | Mistral | balanced | frontier | frontier | balanced | balanced | balanced |
| Mistral 5 Flash | Mistral | balanced | balanced | balanced | cheapest | balanced | cheapest |
| Mistral 5 Nano | Mistral | cheapest | cheapest | cheapest | cheapest | cheapest | cheapest |
| DeepSeek V4 Pro | DeepSeek | frontier | frontier | frontier | frontier | balanced | balanced |
| DeepSeek V4.1 Flash | DeepSeek | balanced | balanced | balanced | balanced | cheapest | cheapest |
| Llama 3.3 70B Versatile | Groq | balanced | frontier | balanced | balanced | balanced | balanced |
| Llama 4 Scout 17B | Groq | balanced | balanced | balanced | cheapest | cheapest | cheapest |
| Llama 3.1 8B Instant | Groq | cheapest | cheapest | cheapest | cheapest | cheapest | cheapest |

## Reference Signals Used

Rather than inventing synthetic numeric scores, tier assignments synthesize qualitative positioning from public evaluation sources and provider capability documentation:

- **Chatbot Arena / LMSYS & Arena-style preference rankings** — informs `chat` and `summarization` conversational quality tiers.
- **SWE-bench Verified / LiveCodeBench-style coding evaluations** — informs `code` tiers (where mid-tier coding specialists like Claude Sonnet 5.5 and DeepSeek V4 Pro match flagship reliability).
- **Tool-calling & multi-step planning benchmarks (BFCL / Tau-bench-style)** — informs `agentic` and `rag` tiers, where small models degrade faster on long-horizon reliability and citation faithfulness.
- **Provider documentation & recommended use cases** — OpenAI, Anthropic, Google AI Studio, Mistral, DeepSeek, and Groq docs explicitly distinguish high-volume classification/extraction models from reasoning-heavy flagship models.

## Where Engineering Judgment Was Applied

1. **Task-specific asymmetry:** Smaller and mid-tier models are intentionally rated *higher* on `classification` and `summarization` than on `code`, `rag`, and `agentic`. For example, `gemini-3.8-flash` and `llama-3.3-70b-versatile` are rated `frontier` for structured classification where deterministic output schemas narrow error modes, yet `balanced` for agentic workflows.
2. **Conservative `rag` and `agentic` grading:** Only flagship models from OpenAI, Anthropic, and Google receive `frontier` for `rag` and `agentic` because multi-turn tool errors and subtle hallucinations carry higher business risk than in single-shot classification.
3. **Price-disruptive flagships (`deepseek-v4-pro`):** DeepSeek V4 Pro is rated `frontier` for `chat`, `classification`, `summarization`, and `code` based on strong public coding/reasoning performance, even though its off-peak pricing undercuts Western mid-tier models. Teams with strict data-residency or peak-SLA policies should review the **Top 3 Compatible Model Comparison** table before switching.
4. **No automated quality eval substitute:** TokenTrim explicitly warns users via trade-off notes that quality tiers are directional screening rules; teams should always run a golden-set eval before migrating production traffic.
