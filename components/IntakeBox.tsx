"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import type { WorkloadLine } from "@/lib/types";

const MAX_LENGTH = 1_000;
const PLACEHOLDER =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

interface IntakeApiResponse {
  fallback?: boolean;
  error?: string;
  lines?: WorkloadLine[];
  inferredFields?: string[];
  assumptions?: string[];
  warnings?: string[];
}

interface IntakeBoxProps {
  onParsed: (lines: WorkloadLine[], meta: { assumptions: string[]; warnings: string[] }) => void;
  onUseFallbackLines: (lines: WorkloadLine[]) => void;
}

export function IntakeBox({ onParsed, onUseFallbackLines }: IntakeBoxProps) {
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [fallbackLines, setFallbackLines] = useState<WorkloadLine[] | null>(null);
  const [successSummary, setSuccessSummary] = useState<{
    count: number;
    inferredCount: number;
    assumptions: string[];
    warnings: string[];
  } | null>(null);

  const remaining = MAX_LENGTH - description.length;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = description.trim();
    setErrorBanner(null);
    setFallbackLines(null);
    setSuccessSummary(null);

    if (!trimmed) {
      setErrorBanner(
        "Describe at least one LLM workload, or use the manual form below.",
      );
      return;
    }

    if (trimmed.length > MAX_LENGTH) {
      setErrorBanner(
        `Please keep your description under ${MAX_LENGTH} characters.`,
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const data = (await response.json()) as IntakeApiResponse;

      if (!response.ok) {
        setErrorBanner(
          data.error ??
            "Could not parse your description right now. Please enter your workload manually below.",
        );
        return;
      }

      if (data.fallback) {
        setErrorBanner(
          data.error ??
            "AI parsing is unavailable right now. Use the manual form below to estimate your savings.",
        );
        if (Array.isArray(data.lines) && data.lines.length > 0) {
          setFallbackLines(data.lines);
        }
        return;
      }

      if (Array.isArray(data.lines) && data.lines.length > 0) {
        const assumptions = data.assumptions ?? [];
        const warnings = data.warnings ?? [];
        const inferredSet = new Set<string>(data.inferredFields ?? []);
        for (const line of data.lines) {
          for (const field of line.inferredFields ?? []) {
            inferredSet.add(field);
          }
        }
        setSuccessSummary({
          count: data.lines.length,
          inferredCount: inferredSet.size,
          assumptions,
          warnings,
        });
        onParsed(data.lines, { assumptions, warnings });
      } else {
        setErrorBanner(
          "No workloads could be extracted from that text. Try mentioning your model, monthly volume, and task type — or use the manual form below.",
        );
      }
    } catch {
      setErrorBanner(
        "Network error while contacting the AI parser. The manual workload form below is ready to use.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      id="intake"
      aria-labelledby="intake-heading"
      className="relative z-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-950/5 sm:p-8"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Plain-English AI Intake
          </div>
          <h2
            id="intake-heading"
            className="text-xl font-semibold tracking-tight text-slate-950"
          >
            Describe your LLM stack in a sentence
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            We will extract structured workload lines for you to review and edit
            before calculating savings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDescription(PLACEHOLDER);
            setErrorBanner(null);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Use example prompt
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="workload-description" className="sr-only">
            Plain-English workload description
          </label>
          <textarea
            id="workload-description"
            name="description"
            rows={3}
            maxLength={MAX_LENGTH}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={PLACEHOLDER}
            className="w-full resize-y rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-500 transition focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span
              className={`text-xs font-medium ${
                remaining < 100 ? "text-amber-800" : "text-slate-600"
              }`}
            >
              {description.length} / {MAX_LENGTH} characters
            </span>

            <button
              type="submit"
              disabled={isLoading}
              aria-busy={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Parsing workload...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Parse Workload
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {errorBanner && (
        <div
          role="alert"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p>{errorBanner}</p>
          </div>
          {fallbackLines && (
            <button
              type="button"
              onClick={() => {
                onUseFallbackLines(fallbackLines);
                setFallbackLines(null);
              }}
              className="shrink-0 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
            >
              Load starter sample
            </button>
          )}
        </div>
      )}

      {successSummary && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <p className="font-medium">
                Extracted {successSummary.count}{" "}
                {successSummary.count === 1 ? "workload line" : "workload lines"}
                {successSummary.inferredCount > 0
                  ? ` — review fields marked "Inferred" below before clicking Calculate Savings.`
                  : " — review below before clicking Calculate Savings."}
              </p>
              {successSummary.assumptions.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-5 text-xs text-emerald-900">
                  {successSummary.assumptions.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              )}
              {successSummary.warnings.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-5 text-xs text-amber-900">
                  {successSummary.warnings.map((warning, idx) => (
                    <li key={idx}>{warning}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
