import { z } from "zod";

export const ProviderIdSchema = z.enum([
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
]);

export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const TaskTypeSchema = z.enum([
  "chat",
  "classification",
  "summarization",
  "code",
  "rag",
  "agentic",
]);

export type TaskType = z.infer<typeof TaskTypeSchema>;

export const QualityRequirementSchema = z.enum([
  "frontier",
  "balanced",
  "cheapest",
]);

export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

export const ModelTierSchema = z.enum(["flagship", "mid", "small"]);

export type ModelTier = z.infer<typeof ModelTierSchema>;

export const TaskQualityTiersSchema = z.object({
  chat: QualityRequirementSchema,
  classification: QualityRequirementSchema,
  summarization: QualityRequirementSchema,
  code: QualityRequirementSchema,
  rag: QualityRequirementSchema,
  agentic: QualityRequirementSchema,
});

export type TaskQualityTiers = z.infer<typeof TaskQualityTiersSchema>;

export const ModelSpecSchema = z.object({
  id: z.string().min(1),
  provider: ProviderIdSchema,
  name: z.string().min(1),
  tier: ModelTierSchema,
  inputPricePer1M: z.number().nonnegative(),
  outputPricePer1M: z.number().nonnegative(),
  cacheWritePer1M: z.number().nonnegative().optional(),
  cacheReadPer1M: z.number().nonnegative().optional(),
  batchDiscountPct: z.number().min(0).max(100).optional(),
  contextWindow: z.number().int().positive(),
  taskQualityTiers: TaskQualityTiersSchema,
});

export type ModelSpec = z.infer<typeof ModelSpecSchema>;

export const WorkloadLineSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  provider: ProviderIdSchema,
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().nonnegative(),
  avgInputTokens: z.number().nonnegative(),
  avgOutputTokens: z.number().nonnegative(),
  taskType: TaskTypeSchema,
  qualityRequirement: QualityRequirementSchema,
  repeatedPrefixShare: z.number().min(0).max(1),
  batchEligibleShare: z.number().min(0).max(1),
  inferredFields: z.array(z.string()).optional(),
});

export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;
