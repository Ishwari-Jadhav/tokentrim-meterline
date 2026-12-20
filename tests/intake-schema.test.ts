import { describe, expect, it } from "vitest";
import { IntakeResponseSchema } from "../lib/intake-schema";

const validPayload = {
  workloads: [
    {
      id: "wl-support-1",
      name: "Support ticket triage",
      provider: "openai",
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 250_000,
      avgInputTokens: 1_200,
      avgOutputTokens: 180,
      taskType: "classification",
      qualityRequirement: "balanced",
      repeatedPrefixShare: 0.6,
      batchEligibleShare: 0.25,
      inferredFields: ["repeatedPrefixShare", "batchEligibleShare"],
    },
  ],
  inferredFields: ["repeatedPrefixShare", "batchEligibleShare"],
  assumptions: ["Assumed 60% shared system prompt across tickets."],
  warnings: [],
};

describe("IntakeResponseSchema", () => {
  it("accepts valid structured LLM intake JSON", () => {
    const parsed = IntakeResponseSchema.safeParse(validPayload);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.workloads).toHaveLength(1);
      expect(parsed.data.inferredFields).toContain("repeatedPrefixShare");
    }
  });

  it("rejects malformed or out-of-bounds LLM intake JSON cleanly", () => {
    // Negative requestsPerMonth
    expect(
      IntakeResponseSchema.safeParse({
        ...validPayload,
        workloads: [{ ...validPayload.workloads[0], requestsPerMonth: -100 }],
      }).success,
    ).toBe(false);

    // Invalid provider enum
    expect(
      IntakeResponseSchema.safeParse({
        ...validPayload,
        workloads: [{ ...validPayload.workloads[0], provider: "cohere" }],
      }).success,
    ).toBe(false);

    // Share > 1
    expect(
      IntakeResponseSchema.safeParse({
        ...validPayload,
        workloads: [{ ...validPayload.workloads[0], repeatedPrefixShare: 1.2 }],
      }).success,
    ).toBe(false);

    // Missing required fields
    expect(
      IntakeResponseSchema.safeParse({
        inferredFields: [],
      }).success,
    ).toBe(false);

    // Empty workloads array
    expect(
      IntakeResponseSchema.safeParse({
        workloads: [],
        inferredFields: [],
      }).success,
    ).toBe(false);

    // Excessive requestsPerMonth beyond safety bound
    expect(
      IntakeResponseSchema.safeParse({
        ...validPayload,
        workloads: [
          { ...validPayload.workloads[0], requestsPerMonth: 10_000_000_000 },
        ],
      }).success,
    ).toBe(false);
  });
});
