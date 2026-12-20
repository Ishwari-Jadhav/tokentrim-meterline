import { describe, expect, it } from "vitest";
import {
  CACHE_WRITE_REFRESH_SHARE,
  COMMITTED_CAPACITY_DISCOUNT_RATE,
  calculateLineCost,
  calculateWorkloadReport,
} from "../lib/cost-engine";
import { getModelById } from "../lib/models";
import type { WorkloadLine } from "../lib/types";

describe("cost-engine", () => {
  it("calculates baseline monthly cost accurately from published model prices", () => {
    const line: WorkloadLine = {
      id: "wl-baseline",
      name: "Coding copilot",
      provider: "anthropic",
      modelId: "claude-opus-5-5",
      requestsPerMonth: 100_000,
      avgInputTokens: 2_000, // 200M input tokens/mo
      avgOutputTokens: 500, // 50M output tokens/mo
      taskType: "code",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0.4,
      batchEligibleShare: 0.1,
    };

    const result = calculateLineCost(line);
    // Claude Opus 5.5: $4.00/1M input, $20.00/1M output
    // 200 * 4 + 50 * 20 = 800 + 1000 = $1,800
    expect(result.currentMonthlyCost).toBeCloseTo(1800, 6);
    expect(result.totalAnnualSavings).toBeCloseTo(
      result.totalMonthlySavings * 12,
      6,
    );
  });

  it("never double-counts savings across all 5 optimization levers", () => {
    const line: WorkloadLine = {
      id: "wl-no-double-count",
      name: "Enterprise RAG assistant",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 500_000,
      avgInputTokens: 3_000,
      avgOutputTokens: 600,
      taskType: "rag",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0.6,
      batchEligibleShare: 0.35,
    };

    const result = calculateLineCost(line);
    const { downgrade, caching, batch, routing, committedCapacity } =
      result.leverSavings;
    const sumOfLevers =
      downgrade + caching + batch + routing + committedCapacity;

    expect(downgrade).toBeGreaterThanOrEqual(0);
    expect(caching).toBeGreaterThanOrEqual(0);
    expect(batch).toBeGreaterThanOrEqual(0);
    expect(routing).toBeGreaterThanOrEqual(0);
    expect(committedCapacity).toBeGreaterThanOrEqual(0);

    expect(result.currentMonthlyCost - sumOfLevers).toBeCloseTo(
      result.optimizedMonthlyCost,
      8,
    );
    expect(result.totalMonthlySavings).toBeCloseTo(sumOfLevers, 8);
    expect(result.top3Alternatives).toHaveLength(3);
    expect(result.assumptions.routingNote).toContain("30%");
    expect(result.assumptions.committedCapacityNote).toContain("20%");
  });

  it("returns already_efficient and does not invent technical savings for optimal small setup", () => {
    const line: WorkloadLine = {
      id: "wl-efficient",
      name: "Simple ticket tagger",
      provider: "groq",
      modelId: "llama-3.1-8b-instant",
      requestsPerMonth: 100_000,
      avgInputTokens: 500, // 50M input tokens -> $2.50
      avgOutputTokens: 100, // 10M output tokens -> $0.80
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    };

    const result = calculateLineCost(line);

    expect(result.currentMonthlyCost).toBeCloseTo(3.3, 6);
    expect(result.recommendedModelId).toBe("llama-3.1-8b-instant");
    expect(result.leverSavings.downgrade).toBe(0);
    expect(result.leverSavings.caching).toBe(0);
    expect(result.leverSavings.batch).toBe(0);
    expect(result.leverSavings.routing).toBe(0);
    expect(result.leverSavings.committedCapacity).toBeCloseTo(
      3.3 * COMMITTED_CAPACITY_DISCOUNT_RATE,
      6,
    );
    expect(result.summaryTier).toBe("already_efficient");
  });

  it("returns high_savings when monthly savings exceed $1,000", () => {
    const line: WorkloadLine = {
      id: "wl-high-savings",
      name: "Large-scale agent workflow",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 4_000,
      avgOutputTokens: 800,
      taskType: "agentic",
      qualityRequirement: "balanced",
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0.25,
    };

    const result = calculateLineCost(line);

    expect(result.totalMonthlySavings).toBeGreaterThan(1_000);
    expect(result.summaryTier).toBe("high_savings");
    expect(result.recommendedModelId).not.toBe("gpt-6.3-astra");
  });

  it("computes prompt caching using the recommended model pricing, not the original model", () => {
    // Frontier code workload on GPT-6.3 Astra ($8/$40, cache $10 write / $0.40 read)
    // should downgrade to DeepSeek V4 Pro ($0.66/$1.98, cache read $0.022, no write fee).
    const line: WorkloadLine = {
      id: "wl-cache-recommended",
      name: "PR code review",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 2_000, // 2,000M input tokens/mo
      avgOutputTokens: 200,
      taskType: "code",
      qualityRequirement: "frontier",
      repeatedPrefixShare: 0.5, // 1,000M cached input tokens
      batchEligibleShare: 0,
    };

    const result = calculateLineCost(line);
    const recommended = getModelById(result.recommendedModelId);
    const original = getModelById(line.modelId);

    expect(recommended).toBeDefined();
    expect(original).toBeDefined();
    expect(result.recommendedModelId).toBe("deepseek-v4-pro");

    const cachedUnitsInM =
      (line.requestsPerMonth * line.avgInputTokens * line.repeatedPrefixShare) /
      1_000_000;
    const expectedRecCacheRate =
      recommended!.cacheWritePer1M !== undefined
        ? recommended!.cacheWritePer1M * CACHE_WRITE_REFRESH_SHARE +
          recommended!.cacheReadPer1M! * (1 - CACHE_WRITE_REFRESH_SHARE)
        : recommended!.cacheReadPer1M!;
    const expectedRecCachingSavings =
      cachedUnitsInM * (recommended!.inputPricePer1M - expectedRecCacheRate);

    const wrongOriginalCacheRate =
      original!.cacheWritePer1M! * CACHE_WRITE_REFRESH_SHARE +
      original!.cacheReadPer1M! * (1 - CACHE_WRITE_REFRESH_SHARE);
    const wrongOriginalCachingSavings =
      cachedUnitsInM * (original!.inputPricePer1M - wrongOriginalCacheRate);

    expect(result.leverSavings.caching).toBeCloseTo(
      expectedRecCachingSavings,
      6,
    );
    expect(result.leverSavings.caching).toBeLessThan(
      wrongOriginalCachingSavings,
    );

    // Also confirm caching becomes 0 if the recommended model has no cache support
    const noCacheRecLine: WorkloadLine = {
      id: "wl-cache-unsupported-rec",
      name: "Intent classifier",
      provider: "openai",
      modelId: "gpt-6.3-astra",
      requestsPerMonth: 200_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 50,
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixShare: 0.8,
      batchEligibleShare: 0,
    };
    const noCacheResult = calculateLineCost(noCacheRecLine);
    expect(noCacheResult.recommendedModelId).toBe("llama-3.1-8b-instant");
    expect(noCacheResult.recommendedProvider).toBe("groq");
    expect(noCacheResult.leverSavings.caching).toBe(0);
  });

  it("aggregates multi-line workload reports to exactly match the sum of individual lines", () => {
    const lines: WorkloadLine[] = [
      {
        id: "wl-1",
        name: "Customer chat",
        provider: "openai",
        modelId: "gpt-6.2-sol",
        requestsPerMonth: 300_000,
        avgInputTokens: 1_500,
        avgOutputTokens: 300,
        taskType: "chat",
        qualityRequirement: "balanced",
        repeatedPrefixShare: 0.5,
        batchEligibleShare: 0,
      },
      {
        id: "wl-2",
        name: "Nightly doc summarization",
        provider: "anthropic",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 80_000,
        avgInputTokens: 6_000,
        avgOutputTokens: 500,
        taskType: "summarization",
        qualityRequirement: "balanced",
        repeatedPrefixShare: 0.2,
        batchEligibleShare: 1.0,
      },
      {
        id: "wl-3",
        name: "Fast spam filter",
        provider: "groq",
        modelId: "llama-3.1-8b-instant",
        requestsPerMonth: 200_000,
        avgInputTokens: 300,
        avgOutputTokens: 20,
        taskType: "classification",
        qualityRequirement: "cheapest",
        repeatedPrefixShare: 0,
        batchEligibleShare: 0.5,
      },
    ];

    const individual = lines.map((l) => calculateLineCost(l));
    const report = calculateWorkloadReport(lines);

    expect(report.lines).toHaveLength(3);
    expect(report.currentMonthlyCost).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.currentMonthlyCost, 0),
      8,
    );
    expect(report.optimizedMonthlyCost).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.optimizedMonthlyCost, 0),
      8,
    );
    expect(report.totalMonthlySavings).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.totalMonthlySavings, 0),
      8,
    );
    expect(report.totalAnnualSavings).toBeCloseTo(
      report.totalMonthlySavings * 12,
      8,
    );

    expect(report.leverSavings.downgrade).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.leverSavings.downgrade, 0),
      8,
    );
    expect(report.leverSavings.caching).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.leverSavings.caching, 0),
      8,
    );
    expect(report.leverSavings.batch).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.leverSavings.batch, 0),
      8,
    );
    expect(report.leverSavings.routing).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.leverSavings.routing, 0),
      8,
    );
    expect(report.leverSavings.committedCapacity).toBeCloseTo(
      individual.reduce((sum, r) => sum + r.leverSavings.committedCapacity, 0),
      8,
    );

    const totalLevers =
      report.leverSavings.downgrade +
      report.leverSavings.caching +
      report.leverSavings.batch +
      report.leverSavings.routing +
      report.leverSavings.committedCapacity;
    expect(report.currentMonthlyCost - totalLevers).toBeCloseTo(
      report.optimizedMonthlyCost,
      8,
    );
  });
});
