import { MODELS, PROVIDER_LABELS, getModelById } from "./models";
import type {
  ModelSpec,
  ModelTier,
  ProviderId,
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "./types";

/**
 * Assumed fraction of cached-prefix tokens that incur a cache-write refresh fee
 * (for providers with separate cacheWritePer1M pricing). Remainder hits cacheReadPer1M.
 */
export const CACHE_WRITE_REFRESH_SHARE = 0.05;

/**
 * Assumed share of remaining requests eligible to be routed to the cheapest
 * compatible small model when the recommended model is not already small tier.
 */
export const SMART_ROUTING_SIMPLE_SHARE = 0.3;

/**
 * Flat assumed Meterline committed-capacity discount applied to the remaining
 * optimized list price after all technical levers.
 */
export const COMMITTED_CAPACITY_DISCOUNT_RATE = 0.2;

export const COMMITTED_CAPACITY_LABEL =
  "Assumed 20% Meterline committed-use discount";

export const SMART_ROUTING_ASSUMPTION_NOTE =
  "Assumes 30% of remaining non-cached/simple requests route to the cheapest compatible small model";

const QUALITY_RANK: Record<QualityRequirement, number> = {
  cheapest: 0,
  balanced: 1,
  frontier: 2,
};

export type SummaryTier = "high_savings" | "standard" | "already_efficient";

export interface LeverSavings {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number;
}

export interface ModelAlternative {
  modelId: string;
  provider: ProviderId;
  name: string;
  tier: ModelTier;
  qualityTier: QualityRequirement;
  monthlyListCost: number;
  monthlySavingsVsCurrent: number;
  tradeOffNote: string;
}

export interface LineCostResult {
  lineId: string;
  lineName: string;
  currentModelId: string;
  currentProvider: ProviderId;
  recommendedModelId: string;
  recommendedProvider: ProviderId;
  recommendedModelName: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  leverSavings: LeverSavings;
  reason: string;
  assumptions: {
    cachingNote: string;
    batchNote: string;
    routingNote: string;
    committedCapacityNote: string;
  };
  top3Alternatives: ModelAlternative[];
  summaryTier: SummaryTier;
  routingTargetModelId?: string;
}

export interface WorkloadReport {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  leverSavings: LeverSavings;
  lines: LineCostResult[];
  summaryTier: SummaryTier;
}

function getSummaryTier(totalMonthlySavings: number): SummaryTier {
  if (totalMonthlySavings > 1_000) return "high_savings";
  if (totalMonthlySavings >= 50) return "standard";
  return "already_efficient";
}

function calculateListMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): number {
  const monthlyInputTokens = requestsPerMonth * avgInputTokens;
  const monthlyOutputTokens = requestsPerMonth * avgOutputTokens;
  return (
    (monthlyInputTokens / 1_000_000) * model.inputPricePer1M +
    (monthlyOutputTokens / 1_000_000) * model.outputPricePer1M
  );
}

function meetsQualityRequirement(
  model: ModelSpec,
  taskType: TaskType,
  required: QualityRequirement,
): boolean {
  return QUALITY_RANK[model.taskQualityTiers[taskType]] >= QUALITY_RANK[required];
}

function buildTradeOffNote(
  candidate: ModelSpec,
  current: ModelSpec,
  taskType: TaskType,
): string {
  const quality = candidate.taskQualityTiers[taskType];
  const providerLabel = PROVIDER_LABELS[candidate.provider];
  if (candidate.id === current.id) {
    return `Current model (${quality} quality for ${taskType}).`;
  }
  const cachingInfo =
    candidate.cacheReadPer1M !== undefined
      ? "supports prompt caching"
      : "no prompt caching";
  const batchInfo =
    candidate.batchDiscountPct !== undefined
      ? `${candidate.batchDiscountPct}% batch discount`
      : "no batch discount";
  return `${providerLabel} ${candidate.tier} tier (${quality} for ${taskType}); ${cachingInfo}, ${batchInfo}.`;
}

function buildLineReason(
  line: WorkloadLine,
  currentModel: ModelSpec,
  recommendedModel: ModelSpec,
  leverSavings: LeverSavings,
  routingTarget?: ModelSpec,
): string {
  const parts: string[] = [];

  if (recommendedModel.id !== currentModel.id && leverSavings.downgrade > 0) {
    parts.push(
      `Switch from ${currentModel.name} to ${recommendedModel.name} (${recommendedModel.taskQualityTiers[line.taskType]} quality for ${line.taskType})`,
    );
  } else {
    parts.push(`${currentModel.name} is already the lowest-cost compatible model`);
  }

  const secondary: string[] = [];
  if (leverSavings.caching > 0) secondary.push("prompt caching");
  if (leverSavings.batch > 0) secondary.push("batch pricing");
  if (leverSavings.routing > 0 && routingTarget) {
    secondary.push(`30% smart routing to ${routingTarget.name}`);
  }
  if (leverSavings.committedCapacity > 0) {
    secondary.push("assumed 20% Meterline committed capacity");
  }

  if (secondary.length === 0) {
    return `${parts[0]}.`;
  }

  const last = secondary[secondary.length - 1];
  const listText =
    secondary.length === 1
      ? last
      : `${secondary.slice(0, -1).join(", ")} and ${last}`;

  if (recommendedModel.id !== currentModel.id && leverSavings.downgrade > 0) {
    return `${parts[0]}, then layer ${listText}.`;
  }
  return `${parts[0]}; capture further savings via ${listText}.`;
}

/**
 * Pure deterministic cost calculation for a single workload line.
 * Applies the 5 optimization levers sequentially on remaining cost so savings
 * never double-count.
 */
export function calculateLineCost(line: WorkloadLine): LineCostResult {
  const currentModel = getModelById(line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown modelId "${line.modelId}" in workload "${line.id}"`);
  }

  const requiredContext = line.avgInputTokens + line.avgOutputTokens;
  const monthlyInputTokens = line.requestsPerMonth * line.avgInputTokens;

  const currentMonthlyCost = calculateListMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );

  // -------------------------------------------------------------------------
  // Lever 1: Model Downgrade
  // Find cheapest models across all 6 providers meeting quality & context needs.
  // -------------------------------------------------------------------------
  const qualityEligible = MODELS.filter((m) =>
    meetsQualityRequirement(m, line.taskType, line.qualityRequirement),
  );
  const contextFitEligible = qualityEligible.filter(
    (m) => m.contextWindow >= requiredContext,
  );
  const candidatePool =
    contextFitEligible.length > 0 ? contextFitEligible : qualityEligible;

  const rankedCandidates = candidatePool
    .map((model) => ({
      model,
      monthlyListCost: calculateListMonthlyCost(
        model,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ),
    }))
    .sort((a, b) => {
      if (a.monthlyListCost !== b.monthlyListCost) {
        return a.monthlyListCost - b.monthlyListCost;
      }
      const rankDiff =
        QUALITY_RANK[b.model.taskQualityTiers[line.taskType]] -
        QUALITY_RANK[a.model.taskQualityTiers[line.taskType]];
      if (rankDiff !== 0) return rankDiff;
      return a.model.id.localeCompare(b.model.id);
    });

  const cheapestCandidate = rankedCandidates[0];
  // Never recommend a downgrade that costs more than the current model.
  const recommendedModel =
    cheapestCandidate && cheapestCandidate.monthlyListCost < currentMonthlyCost
      ? cheapestCandidate.model
      : currentModel;
  const recommendedListCost =
    recommendedModel.id === currentModel.id
      ? currentMonthlyCost
      : cheapestCandidate.monthlyListCost;

  const downgradeSavings = Math.max(0, currentMonthlyCost - recommendedListCost);
  const afterDowngrade = currentMonthlyCost - downgradeSavings;

  const top3Alternatives: ModelAlternative[] = rankedCandidates
    .slice(0, 3)
    .map(({ model, monthlyListCost }) => ({
      modelId: model.id,
      provider: model.provider,
      name: model.name,
      tier: model.tier,
      qualityTier: model.taskQualityTiers[line.taskType],
      monthlyListCost,
      monthlySavingsVsCurrent: Math.max(0, currentMonthlyCost - monthlyListCost),
      tradeOffNote: buildTradeOffNote(model, currentModel, line.taskType),
    }));

  // -------------------------------------------------------------------------
  // Lever 2: Prompt Caching (strictly on the *recommended* model)
  // -------------------------------------------------------------------------
  let cachingSavings = 0;
  let cachingNote = "Not applicable (0% repeated prefix share).";

  if (line.repeatedPrefixShare > 0) {
    if (recommendedModel.cacheReadPer1M !== undefined) {
      const effectiveCachePrice =
        recommendedModel.cacheWritePer1M !== undefined
          ? recommendedModel.cacheWritePer1M * CACHE_WRITE_REFRESH_SHARE +
            recommendedModel.cacheReadPer1M * (1 - CACHE_WRITE_REFRESH_SHARE)
          : recommendedModel.cacheReadPer1M;

      if (effectiveCachePrice < recommendedModel.inputPricePer1M) {
        const cachedInputTokens =
          monthlyInputTokens * line.repeatedPrefixShare;
        const rawInputCostForCached =
          (cachedInputTokens / 1_000_000) * recommendedModel.inputPricePer1M;
        const cachedInputCost =
          (cachedInputTokens / 1_000_000) * effectiveCachePrice;

        cachingSavings = Math.max(0, rawInputCostForCached - cachedInputCost);
        // Guard against any edge case exceeding remaining balance.
        cachingSavings = Math.min(cachingSavings, afterDowngrade);

        cachingNote =
          recommendedModel.cacheWritePer1M !== undefined
            ? `Applied to ${recommendedModel.name} at ${(line.repeatedPrefixShare * 100).toFixed(0)}% repeated prefix (${(CACHE_WRITE_REFRESH_SHARE * 100).toFixed(0)}% cache write @ $${recommendedModel.cacheWritePer1M}/1M, ${(100 - CACHE_WRITE_REFRESH_SHARE * 100).toFixed(0)}% cache read @ $${recommendedModel.cacheReadPer1M}/1M).`
            : `Applied to ${recommendedModel.name} at ${(line.repeatedPrefixShare * 100).toFixed(0)}% repeated prefix (cache read @ $${recommendedModel.cacheReadPer1M}/1M).`;
      } else {
        cachingNote = `Skipped: effective cache price on ${recommendedModel.name} does not undercut base input price.`;
      }
    } else {
      cachingNote = `Not supported on ${recommendedModel.name}.`;
    }
  }
  const afterCaching = afterDowngrade - cachingSavings;

  // -------------------------------------------------------------------------
  // Lever 3: Batch Pricing (on *remaining* cost after downgrade & caching)
  // -------------------------------------------------------------------------
  let batchSavings = 0;
  let batchNote = "Not applicable (0% batch-eligible traffic).";

  if (line.batchEligibleShare > 0) {
    if (
      recommendedModel.batchDiscountPct !== undefined &&
      recommendedModel.batchDiscountPct > 0
    ) {
      batchSavings =
        afterCaching *
        line.batchEligibleShare *
        (recommendedModel.batchDiscountPct / 100);
      batchNote = `Applied ${recommendedModel.batchDiscountPct}% batch discount on ${(line.batchEligibleShare * 100).toFixed(0)}% of remaining cost (${recommendedModel.name}).`;
    } else {
      batchNote = `Not supported on ${recommendedModel.name}.`;
    }
  }
  const afterBatch = afterCaching - batchSavings;

  // -------------------------------------------------------------------------
  // Lever 4: Smart Routing (on *remaining* cost after batch)
  // If recommended model is not already small tier, route 30% of remaining
  // simple requests to the cheapest compatible small model.
  // -------------------------------------------------------------------------
  let routingSavings = 0;
  let routingTarget: ModelSpec | undefined;
  let routingNote = `Skipped: ${recommendedModel.name} is already a small-tier model.`;

  if (recommendedModel.tier !== "small") {
    const smallModels = MODELS.filter(
      (m) => m.tier === "small" && m.contextWindow >= requiredContext,
    );
    const rankedSmall = smallModels
      .map((model) => ({
        model,
        monthlyListCost: calculateListMonthlyCost(
          model,
          line.requestsPerMonth,
          line.avgInputTokens,
          line.avgOutputTokens,
        ),
      }))
      .sort((a, b) => a.monthlyListCost - b.monthlyListCost);

    const cheapestSmall = rankedSmall[0];
    if (
      cheapestSmall &&
      recommendedListCost > 0 &&
      cheapestSmall.monthlyListCost < recommendedListCost
    ) {
      const relativeReduction =
        1 - cheapestSmall.monthlyListCost / recommendedListCost;
      routingSavings =
        afterBatch * SMART_ROUTING_SIMPLE_SHARE * relativeReduction;
      routingTarget = cheapestSmall.model;
      routingNote = `${SMART_ROUTING_ASSUMPTION_NOTE} (${cheapestSmall.model.name} for ${line.taskType}).`;
    } else {
      routingNote = `Skipped: no cheaper compatible small model available for ${line.taskType}.`;
    }
  }
  const afterRouting = afterBatch - routingSavings;

  // -------------------------------------------------------------------------
  // Lever 5: Meterline Committed Capacity (flat 20% off remaining list price)
  // -------------------------------------------------------------------------
  const committedCapacitySavings =
    afterRouting * COMMITTED_CAPACITY_DISCOUNT_RATE;
  const optimizedMonthlyCost = afterRouting - committedCapacitySavings;

  const leverSavings: LeverSavings = {
    downgrade: downgradeSavings,
    caching: cachingSavings,
    batch: batchSavings,
    routing: routingSavings,
    committedCapacity: committedCapacitySavings,
  };

  const totalMonthlySavings = currentMonthlyCost - optimizedMonthlyCost;
  const totalAnnualSavings = totalMonthlySavings * 12;

  return {
    lineId: line.id,
    lineName: line.name,
    currentModelId: currentModel.id,
    currentProvider: currentModel.provider,
    recommendedModelId: recommendedModel.id,
    recommendedProvider: recommendedModel.provider,
    recommendedModelName: recommendedModel.name,
    currentMonthlyCost,
    optimizedMonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    leverSavings,
    reason: buildLineReason(
      line,
      currentModel,
      recommendedModel,
      leverSavings,
      routingTarget,
    ),
    assumptions: {
      cachingNote,
      batchNote,
      routingNote,
      committedCapacityNote: `${COMMITTED_CAPACITY_LABEL} applied to remaining optimized list price.`,
    },
    top3Alternatives,
    summaryTier: getSummaryTier(totalMonthlySavings),
    routingTargetModelId: routingTarget?.id,
  };
}

/**
 * Pure deterministic aggregation across one or more workload lines.
 */
export function calculateWorkloadReport(lines: WorkloadLine[]): WorkloadReport {
  const lineResults = lines.map((line) => calculateLineCost(line));

  const leverSavings: LeverSavings = {
    downgrade: 0,
    caching: 0,
    batch: 0,
    routing: 0,
    committedCapacity: 0,
  };

  let currentMonthlyCost = 0;
  let optimizedMonthlyCost = 0;

  for (const result of lineResults) {
    currentMonthlyCost += result.currentMonthlyCost;
    optimizedMonthlyCost += result.optimizedMonthlyCost;
    leverSavings.downgrade += result.leverSavings.downgrade;
    leverSavings.caching += result.leverSavings.caching;
    leverSavings.batch += result.leverSavings.batch;
    leverSavings.routing += result.leverSavings.routing;
    leverSavings.committedCapacity += result.leverSavings.committedCapacity;
  }

  const totalMonthlySavings = currentMonthlyCost - optimizedMonthlyCost;
  const totalAnnualSavings = totalMonthlySavings * 12;

  return {
    currentMonthlyCost,
    optimizedMonthlyCost,
    totalMonthlySavings,
    totalAnnualSavings,
    leverSavings,
    lines: lineResults,
    summaryTier: getSummaryTier(totalMonthlySavings),
  };
}
