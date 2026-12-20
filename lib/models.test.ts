import { describe, expect, it } from "vitest";
import { MODELS, getModelById, getModelsByProvider } from "./models";
import {
  ModelSpecSchema,
  ProviderIdSchema,
  WorkloadLineSchema,
} from "./types";

describe("model catalog", () => {
  it("validates every model against ModelSpecSchema", () => {
    for (const model of MODELS) {
      const parsed = ModelSpecSchema.safeParse(model);
      expect(parsed.success, `Invalid model ${model.id}`).toBe(true);
    }
  });

  it("has unique model IDs", () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("covers all 6 providers with flagship and small tiers", () => {
    for (const provider of ProviderIdSchema.options) {
      const models = getModelsByProvider(provider);
      expect(models.length, `Expected models for ${provider}`).toBeGreaterThanOrEqual(2);
      expect(models.some((m) => m.tier === "flagship")).toBe(true);
      expect(models.some((m) => m.tier === "small")).toBe(true);
    }
  });

  it("looks up models by id", () => {
    const opus = getModelById("claude-opus-5-5");
    expect(opus?.provider).toBe("anthropic");
    expect(getModelById("non-existent-model")).toBeUndefined();
  });
});

describe("WorkloadLineSchema", () => {
  it("accepts a valid workload line", () => {
    const result = WorkloadLineSchema.safeParse({
      id: "wl-1",
      name: "Support triage",
      provider: "openai",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 250_000,
      avgInputTokens: 1_200,
      avgOutputTokens: 180,
      taskType: "classification",
      qualityRequirement: "balanced",
      repeatedPrefixShare: 0.65,
      batchEligibleShare: 0.2,
      inferredFields: ["repeatedPrefixShare"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects out-of-range share values", () => {
    const result = WorkloadLineSchema.safeParse({
      id: "wl-bad",
      name: "Invalid share",
      provider: "openai",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 100,
      taskType: "chat",
      qualityRequirement: "balanced",
      repeatedPrefixShare: 1.5,
      batchEligibleShare: 0,
    });
    expect(result.success).toBe(false);
  });
});
