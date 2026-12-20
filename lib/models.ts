import type { ModelSpec, ProviderId } from "./types";

/**
 * Human-readable display names for supported LLM providers.
 */
export const PROVIDER_LABELS: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Llama on Groq",
};

/**
 * Published API model catalog and per-1M-token pricing (USD), snapshot: December 2026.
 *
 * Pricing notes:
 * - OpenAI: Short-context rates (<= 272K input tokens). Prompt cache writes reflect the
 *   30-minute TTL surcharge (1.25x input). Batch API offers 50% off standard token rates.
 * - Anthropic: 5-minute TTL cache writes (1.25x input); cache reads are 0.05x on Opus/Sonnet
 *   and 0.1x on Haiku (<= 100K standard rate). Batch API offers 50% off and stacks with caching.
 * - Google (Gemini): Standard paid-tier rates (<= 200K input for Pro). Context caching reads
 *   are ~90% off input (storage billed separately per hour). Batch API offers 50% off.
 * - Mistral: Standard global API rates (EU data residency adds ~10%). Cached inputs receive
 *   ~90% discount; asynchronous Batch API offers 50% off.
 * - DeepSeek: Off-peak rates shown (peak hours Mon-Fri 01:00-04:00 & 06:00-10:00 UTC are 2x).
 *   Automatic context caching provides steep cache-hit discounts. No separate batch endpoint;
 *   DeepSeek currently ships two core API tiers (V4 Pro flagship and V4.1 Flash small/fast).
 * - Groq (Meta Llama): On-demand LPU inference pricing. Batch API offers 50% off; prompt
 *   caching is not published for these Llama weights on Groq.
 */
export const MODELS: readonly ModelSpec[] = [
  // ---------------------------------------------------------------------------
  // OpenAI (https://openai.com/api/pricing)
  // ---------------------------------------------------------------------------
  {
    id: "gpt-6.3-astra",
    provider: "openai",
    name: "GPT-6.3 Astra",
    tier: "flagship",
    inputPricePer1M: 8.0,
    outputPricePer1M: 40.0,
    cacheWritePer1M: 10.0, // 1.25x input (30m TTL)
    cacheReadPer1M: 0.4, // 0.05x input
    batchDiscountPct: 50,
    contextWindow: 400_000,
    taskQualityTiers: {
      chat: "frontier",
      classification: "frontier",
      summarization: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
  },
  {
    id: "gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    tier: "mid",
    inputPricePer1M: 2.0,
    outputPricePer1M: 10.0,
    cacheWritePer1M: 2.5, // 1.25x input (30m TTL)
    cacheReadPer1M: 0.1, // 0.05x input
    batchDiscountPct: 50,
    contextWindow: 400_000,
    taskQualityTiers: {
      chat: "frontier",
      classification: "frontier",
      summarization: "frontier",
      code: "balanced",
      rag: "balanced",
      agentic: "balanced",
    },
  },
  {
    id: "gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    tier: "small",
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.5,
    cacheWritePer1M: 0.125, // 1.25x input (30m TTL)
    cacheReadPer1M: 0.01, // 0.1x input
    batchDiscountPct: 50,
    contextWindow: 400_000,
    taskQualityTiers: {
      chat: "balanced",
      classification: "balanced",
      summarization: "balanced",
      code: "cheapest",
      rag: "cheapest",
      agentic: "cheapest",
    },
  },

  // ---------------------------------------------------------------------------
  // Anthropic (https://docs.anthropic.com/en/docs/about-claude/pricing)
  // Note: Claude Fable 5.2 sits above Opus at $8/$40; Opus 5.5 is the core flagship.
  // ---------------------------------------------------------------------------
  {
    id: "claude-opus-5-5",
    provider: "anthropic",
    name: "Claude Opus 5.5",
    tier: "flagship",
    inputPricePer1M: 4.0,
    outputPricePer1M: 20.0,
    cacheWritePer1M: 5.0, // 1.25x input (5m TTL; 1h TTL is 2.0x)
    cacheReadPer1M: 0.2, // 0.05x input
    batchDiscountPct: 50,
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "frontier",
      classification: "frontier",
      summarization: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
  },
  {
    id: "claude-sonnet-5-5",
    provider: "anthropic",
    name: "Claude Sonnet 5.5",
    tier: "mid",
    inputPricePer1M: 2.0,
    outputPricePer1M: 10.0,
    cacheWritePer1M: 2.5, // 1.25x input (5m TTL)
    cacheReadPer1M: 0.1, // 0.05x input
    batchDiscountPct: 50,
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "frontier",
      classification: "frontier",
      summarization: "frontier",
      code: "frontier",
      rag: "balanced",
      agentic: "balanced",
    },
  },
  {
    id: "claude-haiku-5-5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    tier: "small",
    inputPricePer1M: 0.1, // <= 100K input tokens; > 100K is $0.50/$2.50
    outputPricePer1M: 0.5,
    cacheWritePer1M: 0.125, // 1.25x input (5m TTL)
    cacheReadPer1M: 0.01, // 0.1x input
    batchDiscountPct: 50,
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "balanced",
      classification: "balanced",
      summarization: "balanced",
      code: "cheapest",
      rag: "cheapest",
      agentic: "cheapest",
    },
  },

  // ---------------------------------------------------------------------------
  // Google Gemini (https://ai.google.dev/gemini-api/docs/pricing)
  // ---------------------------------------------------------------------------
  {
    id: "gemini-3.1-pro-preview",
    provider: "google",
    name: "Gemini 3.1 Pro",
    tier: "flagship",
    inputPricePer1M: 2.0, // <= 200K input tokens
    outputPricePer1M: 12.0,
    cacheReadPer1M: 0.2, // ~90% off input (context storage billed separately)
    batchDiscountPct: 50,
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "frontier",
      classification: "frontier",
      summarization: "frontier",
      code: "frontier",
      rag: "frontier",
      agentic: "frontier",
    },
  },
  {
    id: "gemini-3.8-flash",
    provider: "google",
    name: "Gemini 3.8 Flash",
    tier: "mid",
    inputPricePer1M: 0.75,
    outputPricePer1M: 3.75,
    cacheReadPer1M: 0.075, // ~90% off input
    batchDiscountPct: 50,
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "balanced",
      classification: "frontier",
      summarization: "balanced",
      code: "balanced",
      rag: "balanced",
      agentic: "balanced",
    },
  },
  {
    id: "gemini-3.1-flash-lite",
    provider: "google",
    name: "Gemini 3.1 Flash-Lite",
    tier: "small",
    inputPricePer1M: 0.1,
    outputPricePer1M: 0.4,
    cacheReadPer1M: 0.01, // ~90% off input
    batchDiscountPct: 50,
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "cheapest",
      classification: "balanced",
      summarization: "cheapest",
      code: "cheapest",
      rag: "cheapest",
      agentic: "cheapest",
    },
  },

  // ---------------------------------------------------------------------------
  // Mistral (https://mistral.ai/pricing)
  // ---------------------------------------------------------------------------
  {
    id: "mistral-large-4",
    provider: "mistral",
    name: "Mistral Large 4",
    tier: "flagship",
    inputPricePer1M: 0.7,
    outputPricePer1M: 2.1,
    cacheReadPer1M: 0.07, // 0.1x input
    batchDiscountPct: 50,
    contextWindow: 256_000,
    taskQualityTiers: {
      chat: "balanced",
      classification: "frontier",
      summarization: "frontier",
      code: "balanced",
      rag: "balanced",
      agentic: "balanced",
    },
  },
  {
    id: "mistral-5-flash",
    provider: "mistral",
    name: "Mistral 5 Flash",
    tier: "mid",
    inputPricePer1M: 0.21,
    outputPricePer1M: 0.6,
    cacheReadPer1M: 0.025,
    batchDiscountPct: 50,
    contextWindow: 256_000,
    taskQualityTiers: {
      chat: "balanced",
      classification: "balanced",
      summarization: "balanced",
      code: "cheapest",
      rag: "balanced",
      agentic: "cheapest",
    },
  },
  {
    id: "mistral-5-nano",
    provider: "mistral",
    name: "Mistral 5 Nano",
    tier: "small",
    inputPricePer1M: 0.105,
    outputPricePer1M: 0.3,
    cacheReadPer1M: 0.0125,
    batchDiscountPct: 50,
    contextWindow: 128_000,
    taskQualityTiers: {
      chat: "cheapest",
      classification: "cheapest",
      summarization: "cheapest",
      code: "cheapest",
      rag: "cheapest",
      agentic: "cheapest",
    },
  },

  // ---------------------------------------------------------------------------
  // DeepSeek (https://api-docs.deepseek.com/quick_start/pricing)
  // Off-peak rates shown; peak hours (Mon-Fri 01:00-04:00 & 06:00-10:00 UTC) are 2x.
  // DeepSeek offers two active API tiers (no separate mid-tier model currently listed).
  // ---------------------------------------------------------------------------
  {
    id: "deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro",
    tier: "flagship",
    inputPricePer1M: 0.66, // off-peak ($1.32 peak)
    outputPricePer1M: 1.98, // off-peak ($3.96 peak)
    cacheReadPer1M: 0.022, // off-peak ($0.044 peak)
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "frontier",
      classification: "frontier",
      summarization: "frontier",
      code: "frontier",
      rag: "balanced",
      agentic: "balanced",
    },
  },
  {
    id: "deepseek-flash",
    provider: "deepseek",
    name: "DeepSeek V4.1 Flash",
    tier: "small",
    inputPricePer1M: 0.15, // off-peak ($0.30 peak)
    outputPricePer1M: 0.6, // off-peak ($1.20 peak)
    cacheReadPer1M: 0.003, // off-peak ($0.006 peak) — 98% cache hit savings
    contextWindow: 1_000_000,
    taskQualityTiers: {
      chat: "balanced",
      classification: "balanced",
      summarization: "balanced",
      code: "balanced",
      rag: "cheapest",
      agentic: "cheapest",
    },
  },

  // ---------------------------------------------------------------------------
  // Meta Llama served on Groq (https://groq.com/pricing)
  // ---------------------------------------------------------------------------
  {
    id: "llama-3.3-70b-versatile",
    provider: "groq",
    name: "Llama 3.3 70B Versatile (Groq)",
    tier: "flagship",
    inputPricePer1M: 0.59,
    outputPricePer1M: 0.79,
    batchDiscountPct: 50,
    contextWindow: 131_072,
    taskQualityTiers: {
      chat: "balanced",
      classification: "frontier",
      summarization: "balanced",
      code: "balanced",
      rag: "balanced",
      agentic: "balanced",
    },
  },
  {
    id: "meta-llama/llama-4-scout-17b-16e-instruct",
    provider: "groq",
    name: "Llama 4 Scout 17B (Groq)",
    tier: "mid",
    inputPricePer1M: 0.11,
    outputPricePer1M: 0.34,
    batchDiscountPct: 50,
    contextWindow: 131_072,
    taskQualityTiers: {
      chat: "balanced",
      classification: "balanced",
      summarization: "balanced",
      code: "cheapest",
      rag: "cheapest",
      agentic: "cheapest",
    },
  },
  {
    id: "llama-3.1-8b-instant",
    provider: "groq",
    name: "Llama 3.1 8B Instant (Groq)",
    tier: "small",
    inputPricePer1M: 0.05,
    outputPricePer1M: 0.08,
    batchDiscountPct: 50,
    contextWindow: 131_072,
    taskQualityTiers: {
      chat: "cheapest",
      classification: "cheapest",
      summarization: "cheapest",
      code: "cheapest",
      rag: "cheapest",
      agentic: "cheapest",
    },
  },
];

export function getModelById(id: string): ModelSpec | undefined {
  return MODELS.find((model) => model.id === id);
}

export function getModelsByProvider(provider: ProviderId): ModelSpec[] {
  return MODELS.filter((model) => model.provider === provider);
}
