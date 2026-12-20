"use client";

import { Calculator, Database, Plus, Trash2 } from "lucide-react";
import { PROVIDER_LABELS, getModelById, getModelsByProvider } from "@/lib/models";
import { formatCurrency } from "@/lib/sample-workloads";
import {
  ProviderIdSchema,
  QualityRequirementSchema,
  TaskTypeSchema,
  type ProviderId,
  type QualityRequirement,
  type TaskType,
  type WorkloadLine,
} from "@/lib/types";

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / Support",
  classification: "Classification / Tagging",
  summarization: "Summarization",
  code: "Code Generation / Review",
  rag: "RAG / Q&A",
  agentic: "Agentic / Tool Use",
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Frontier (highest quality)",
  balanced: "Balanced (quality + cost)",
  cheapest: "Cheapest (good enough)",
};

interface WorkloadFormProps {
  lines: WorkloadLine[];
  onChangeLine: (id: string, patch: Partial<WorkloadLine>, clearedField?: string) => void;
  onAddLine: () => void;
  onRemoveLine: (id: string) => void;
  onLoadSample: () => void;
  onCalculate: () => void;
}

function InferredBadge() {
  return (
    <span className="ml-1.5 inline-flex items-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900">
      Inferred
    </span>
  );
}

function estimateLineListCost(line: WorkloadLine): number {
  const model = getModelById(line.modelId);
  if (!model) return 0;
  const inputCost =
    ((line.requestsPerMonth * line.avgInputTokens) / 1_000_000) *
    model.inputPricePer1M;
  const outputCost =
    ((line.requestsPerMonth * line.avgOutputTokens) / 1_000_000) *
    model.outputPricePer1M;
  return inputCost + outputCost;
}

export function WorkloadForm({
  lines,
  onChangeLine,
  onAddLine,
  onRemoveLine,
  onLoadSample,
  onCalculate,
}: WorkloadFormProps) {
  const totalEstimatedMonthly = lines.reduce(
    (sum, line) => sum + estimateLineListCost(line),
    0,
  );

  function isInferred(line: WorkloadLine, field: string): boolean {
    return Boolean(line.inferredFields?.includes(field));
  }

  return (
    <section
      id="workloads"
      aria-labelledby="workloads-heading"
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2
            id="workloads-heading"
            className="text-xl font-semibold tracking-tight text-slate-950"
          >
            Workload Lines ({lines.length})
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Fine-tune your models, volumes, caching, and batch flexibility. Changes
            are saved automatically in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Database className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            Load Sample Workload
          </button>
          <button
            type="button"
            onClick={onAddLine}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Workload
          </button>
        </div>
      </div>

      <div className="space-y-5">
        {lines.map((line, index) => {
          const providerModels = getModelsByProvider(line.provider);
          const lineMonthlyEst = estimateLineListCost(line);
          const prefix = `wl-${line.id}`;

          return (
            <fieldset
              key={line.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
            >
              <legend className="sr-only">
                Workload line {index + 1}: {line.name}
              </legend>

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <label htmlFor={`${prefix}-name`} className="sr-only">
                      Workload {index + 1} name
                    </label>
                    <input
                      id={`${prefix}-name`}
                      type="text"
                      value={line.name}
                      onChange={(e) =>
                        onChangeLine(line.id, { name: e.target.value }, "name")
                      }
                      className="w-full max-w-sm rounded-lg border border-transparent bg-transparent px-2 py-1 text-base font-semibold text-slate-950 transition hover:border-slate-300 hover:bg-white focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                    Est. {formatCurrency(lineMonthlyEst)}/mo
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveLine(line.id)}
                    disabled={lines.length === 1}
                    aria-label={`Remove workload ${line.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor={`${prefix}-provider`}
                    className="mb-1 flex items-center text-xs font-semibold text-slate-700"
                  >
                    Provider
                    {isInferred(line, "provider") && <InferredBadge />}
                  </label>
                  <select
                    id={`${prefix}-provider`}
                    value={line.provider}
                    onChange={(e) => {
                      const nextProvider = e.target.value as ProviderId;
                      const firstModel = getModelsByProvider(nextProvider)[0];
                      onChangeLine(
                        line.id,
                        {
                          provider: nextProvider,
                          modelId: firstModel?.id ?? line.modelId,
                        },
                        "provider",
                      );
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  >
                    {ProviderIdSchema.options.map((provider) => (
                      <option key={provider} value={provider}>
                        {PROVIDER_LABELS[provider]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`${prefix}-model`}
                    className="mb-1 flex items-center text-xs font-semibold text-slate-700"
                  >
                    Current Model
                    {isInferred(line, "modelId") && <InferredBadge />}
                  </label>
                  <select
                    id={`${prefix}-model`}
                    value={line.modelId}
                    onChange={(e) =>
                      onChangeLine(
                        line.id,
                        { modelId: e.target.value },
                        "modelId",
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  >
                    {providerModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.name} (${model.inputPricePer1M}/${model.outputPricePer1M})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`${prefix}-task`}
                    className="mb-1 flex items-center text-xs font-semibold text-slate-700"
                  >
                    Task Type
                    {isInferred(line, "taskType") && <InferredBadge />}
                  </label>
                  <select
                    id={`${prefix}-task`}
                    value={line.taskType}
                    onChange={(e) =>
                      onChangeLine(
                        line.id,
                        { taskType: e.target.value as TaskType },
                        "taskType",
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  >
                    {TaskTypeSchema.options.map((task) => (
                      <option key={task} value={task}>
                        {TASK_LABELS[task]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`${prefix}-quality`}
                    className="mb-1 flex items-center text-xs font-semibold text-slate-700"
                  >
                    Quality Requirement
                    {isInferred(line, "qualityRequirement") && <InferredBadge />}
                  </label>
                  <select
                    id={`${prefix}-quality`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      onChangeLine(
                        line.id,
                        {
                          qualityRequirement: e.target.value as QualityRequirement,
                        },
                        "qualityRequirement",
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  >
                    {QualityRequirementSchema.options.map((quality) => (
                      <option key={quality} value={quality}>
                        {QUALITY_LABELS[quality]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`${prefix}-requests`}
                    className="mb-1 flex items-center text-xs font-semibold text-slate-700"
                  >
                    Requests / Month
                    {isInferred(line, "requestsPerMonth") && <InferredBadge />}
                  </label>
                  <input
                    id={`${prefix}-requests`}
                    type="number"
                    min={1}
                    max={1_000_000_000}
                    step={1000}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      onChangeLine(
                        line.id,
                        {
                          requestsPerMonth: Math.max(
                            0,
                            Math.round(Number(e.target.value) || 0),
                          ),
                        },
                        "requestsPerMonth",
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${prefix}-input`}
                    className="mb-1 flex items-center text-xs font-semibold text-slate-700"
                  >
                    Avg Input Tokens
                    {isInferred(line, "avgInputTokens") && <InferredBadge />}
                  </label>
                  <input
                    id={`${prefix}-input`}
                    type="number"
                    min={1}
                    max={2_000_000}
                    step={50}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      onChangeLine(
                        line.id,
                        {
                          avgInputTokens: Math.max(0, Number(e.target.value) || 0),
                        },
                        "avgInputTokens",
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${prefix}-output`}
                    className="mb-1 flex items-center text-xs font-semibold text-slate-700"
                  >
                    Avg Output Tokens
                    {isInferred(line, "avgOutputTokens") && <InferredBadge />}
                  </label>
                  <input
                    id={`${prefix}-output`}
                    type="number"
                    min={1}
                    max={500_000}
                    step={50}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      onChangeLine(
                        line.id,
                        {
                          avgOutputTokens: Math.max(0, Number(e.target.value) || 0),
                        },
                        "avgOutputTokens",
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor={`${prefix}-cache`}
                      className="mb-1 flex flex-wrap items-center text-xs font-semibold text-slate-700"
                    >
                      Prefix Cache %
                      {isInferred(line, "repeatedPrefixShare") && (
                        <InferredBadge />
                      )}
                    </label>
                    <input
                      id={`${prefix}-cache`}
                      type="number"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(line.repeatedPrefixShare * 100)}
                      onChange={(e) => {
                        const pct = Math.min(
                          100,
                          Math.max(0, Number(e.target.value) || 0),
                        );
                        onChangeLine(
                          line.id,
                          { repeatedPrefixShare: pct / 100 },
                          "repeatedPrefixShare",
                        );
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`${prefix}-batch`}
                      className="mb-1 flex flex-wrap items-center text-xs font-semibold text-slate-700"
                    >
                      24h Batch %
                      {isInferred(line, "batchEligibleShare") && (
                        <InferredBadge />
                      )}
                    </label>
                    <input
                      id={`${prefix}-batch`}
                      type="number"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(line.batchEligibleShare * 100)}
                      onChange={(e) => {
                        const pct = Math.min(
                          100,
                          Math.max(0, Number(e.target.value) || 0),
                        );
                        onChangeLine(
                          line.id,
                          { batchEligibleShare: pct / 100 },
                          "batchEligibleShare",
                        );
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
                    />
                  </div>
                </div>
              </div>
            </fieldset>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col items-stretch justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center">
        <div className="text-sm text-slate-700">
          Estimated baseline spend:{" "}
          <span className="font-semibold tabular-nums text-slate-950">
            {formatCurrency(totalEstimatedMonthly)}/mo
          </span>{" "}
          <span className="text-slate-600">
            ({formatCurrency(totalEstimatedMonthly * 12)}/yr)
          </span>
        </div>

        <button
          type="button"
          onClick={onCalculate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          Calculate Savings
        </button>
      </div>
    </section>
  );
}
