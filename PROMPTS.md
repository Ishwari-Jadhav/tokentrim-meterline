# Prompts & Structured Output Schema — TokenTrim

TokenTrim uses an LLM in exactly one place: [`app/api/intake/route.ts`](app/api/intake/route.ts), which converts a user's plain-English workload description into structured JSON for review *before* any cost math runs.

## Model Configuration

- **Model:** `gemini-2.5-flash` via `@google/genai`
- **Temperature:** `0.1` (favors consistent, reproducible extraction)
- **Output mode:** `responseMimeType: "application/json"` with `responseJsonSchema`
- **Timeout:** `AbortSignal.timeout(10_000)` (10 seconds)
- **Input limit:** `1,000` characters max

## Exact System Prompt (`app/api/intake/route.ts`)

Generated dynamically by `buildSystemInstruction()` so the catalog list stays synchronized with [`lib/models.ts`](lib/models.ts):

```text
You are TokenTrim's workload parser for Meterline.
Convert the user's plain-English description of their LLM workloads into structured JSON matching the provided schema.
Only use valid provider and modelId values from the catalog below:
${MODELS.map(m => `- ${m.provider} | ${m.id} (${m.name}, tier: ${m.tier}, $${m.inputPricePer1M}/1M in, $${m.outputPricePer1M}/1M out)`).join("\n")}

Mapping guidance:
- "GPT-4-class" or flagship OpenAI -> openai / gpt-6.3-astra (or gpt-6.2-sol for general-purpose)
- "Claude Opus" -> anthropic / claude-opus-5-5; "Claude Sonnet" -> claude-sonnet-5-5; "Haiku" -> claude-haiku-5-5
- "Gemini Pro" -> google / gemini-3.1-pro-preview; "Gemini Flash" -> google / gemini-3.8-flash
- "Mistral Large" -> mistral / mistral-large-4
- "DeepSeek" -> deepseek / deepseek-v4-pro (or deepseek-flash)
- "Llama" / "Groq" -> groq / llama-3.3-70b-versatile (or meta-llama/llama-4-scout-17b-16e-instruct / llama-3.1-8b-instant)
- Every field you estimate or assume (not explicitly stated by the user) MUST be listed by exact camelCase field name in that workload's `inferredFields` array (e.g. `provider`, `modelId`, `requestsPerMonth`, `avgInputTokens`, `avgOutputTokens`, `taskType`, `qualityRequirement`, `repeatedPrefixShare`, `batchEligibleShare`).
- Also union all inferred field names into the top-level `inferredFields` array.
- Use sensible realistic defaults when unspecified (e.g. chats: ~1500 input / 300 output tokens; classification/tagging: ~800 input / 60 output tokens; nightly/offline jobs: batchEligibleShare = 1.0; long system prompts: repeatedPrefixShare = 0.6).
- Keep shares strictly in [0, 1]. Use positive numbers for requests and token counts.
```

## Exact Zod Validation Schema (`lib/intake-schema.ts`)

```ts
export const MAX_WORKLOADS_PER_INTAKE = 50;
export const MAX_REQUESTS_PER_MONTH = 1_000_000_000;
export const MAX_AVG_INPUT_TOKENS = 2_000_000;
export const MAX_AVG_OUTPUT_TOKENS = 500_000;

export const IntakeWorkloadLineSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(120),
  provider: ProviderIdSchema,
  modelId: z.string().min(1).max(120),
  requestsPerMonth: z.number().int().positive().max(MAX_REQUESTS_PER_MONTH),
  avgInputTokens: z.number().positive().max(MAX_AVG_INPUT_TOKENS),
  avgOutputTokens: z.number().positive().max(MAX_AVG_OUTPUT_TOKENS),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixShare: z.number().min(0).max(1),
  batchEligibleShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string().min(1).max(64)).max(20),
});

export const IntakeResponseSchema = z.object({
  workloads: z
    .array(IntakeWorkloadLineSchema)
    .min(1)
    .max(MAX_WORKLOADS_PER_INTAKE),
  inferredFields: z.array(z.string().min(1).max(64)).max(50),
  assumptions: z.array(z.string().min(1).max(300)).max(20).optional(),
  warnings: z.array(z.string().min(1).max(300)).max(20).optional(),
});
```

## Design Rationale

- **Dynamic catalog injection:** Generating the allowed model list directly from `MODELS` guarantees the prompt never drifts out of sync with `lib/models.ts`.
- **Explicit `inferredFields` contract:** Forces the model to distinguish user-stated facts from estimated defaults, enabling the amber **"Inferred"** badges in `WorkloadForm.tsx` so users never mistake an assumption for ground truth.
- **Defense-in-depth validation:** We combine Gemini's `responseJsonSchema`, Zod `safeParse()` upper/lower bounds, AND a post-validation catalog lookup that swaps any unrecognized `modelId` to a valid provider fallback while appending a warning.
- **Low temperature (`0.1`):** Reduces variance across repeated parses of identical descriptions.

## What Didn't Work in Earlier Iterations

1. **Free-form model names without explicit mapping guidance:** A naive prompt given `"We run a support bot on GPT-4-class models"` returned strings like `"gpt-4o"` or `"gpt-4-turbo"` that weren't in `lib/models.ts`, causing hard validation failures. Adding explicit mapping guidance and a post-parse fallback sanitizer eliminated those failures.
2. **Implicit percentage vs. decimal confusion:** Without `"Keep shares strictly in [0, 1]"` plus Zod `.min(0).max(1)` validation, early drafts risked returning `60` instead of `0.6` for `"long system prompt"`, which would distort caching math by 100×.
3. **Unbounded token/request guesses:** Vague prompts like `"millions of requests"` risked producing `0`, negative numbers, or absurdly large integers. Adding explicit `positive().max(...)` bounds in `IntakeResponseSchema` guarantees invalid values trigger a clean fallback banner rather than corrupting the calculator.
