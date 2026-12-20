import { z } from "zod";
import {
  ProviderIdSchema,
  QualityRequirementSchema,
  TaskTypeSchema,
} from "./types";

/**
 * Upper bounds applied to structured JSON returned by the Gemini plain-English
 * intake endpoint to prevent hallucinated or extreme values entering the cost engine.
 */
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

export type IntakeWorkloadLine = z.infer<typeof IntakeWorkloadLineSchema>;

/**
 * Zod schema validating the full structured JSON output from the Gemini
 * plain-English workload intake parser.
 */
export const IntakeResponseSchema = z.object({
  workloads: z
    .array(IntakeWorkloadLineSchema)
    .min(1)
    .max(MAX_WORKLOADS_PER_INTAKE),
  inferredFields: z.array(z.string().min(1).max(64)).max(50),
  assumptions: z.array(z.string().min(1).max(300)).max(20).optional(),
  warnings: z.array(z.string().min(1).max(300)).max(20).optional(),
});

export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;
