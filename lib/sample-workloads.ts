import type { WorkloadLine } from "./types";

/**
 * Starter sample workloads used by the "Load Sample Workload" button
 * and as a safe fallback when plain-English AI parsing is unavailable.
 */
export const SAMPLE_WORKLOADS: WorkloadLine[] = [
  {
    id: "sample-support-bot",
    name: "Customer Support Copilot",
    provider: "openai",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 120_000,
    avgInputTokens: 2_400,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixShare: 0.65,
    batchEligibleShare: 0,
    inferredFields: [],
  },
  {
    id: "sample-ticket-triage",
    name: "Nightly Ticket Tagging",
    provider: "anthropic",
    modelId: "claude-sonnet-5-5",
    requestsPerMonth: 250_000,
    avgInputTokens: 900,
    avgOutputTokens: 80,
    taskType: "classification",
    qualityRequirement: "balanced",
    repeatedPrefixShare: 0.4,
    batchEligibleShare: 1,
    inferredFields: [],
  },
  {
    id: "sample-pr-review",
    name: "Automated PR Code Review",
    provider: "anthropic",
    modelId: "claude-opus-5-5",
    requestsPerMonth: 45_000,
    avgInputTokens: 4_500,
    avgOutputTokens: 600,
    taskType: "code",
    qualityRequirement: "frontier",
    repeatedPrefixShare: 0.35,
    batchEligibleShare: 0.25,
    inferredFields: [],
  },
];

export function formatCurrency(value: number, maximumFractionDigits = 0): string {
  const abs = Math.abs(value);
  const digits =
    abs > 0 && abs < 10 && maximumFractionDigits === 0
      ? 2
      : maximumFractionDigits;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function createEmptyWorkloadLine(index: number): WorkloadLine {
  return {
    id: `wl-${Date.now()}-${index}`,
    name: `Workload ${index}`,
    provider: "openai",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 50_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 250,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixShare: 0.3,
    batchEligibleShare: 0,
    inferredFields: [],
  };
}
