"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  PhoneCall,
  Share2,
  TrendingDown,
} from "lucide-react";
import { LeverSavingsChart } from "@/components/LeverSavingsChart";
import type { WorkloadReport } from "@/lib/cost-engine";
import { PROVIDER_LABELS, getModelById } from "@/lib/models";
import { formatCurrency } from "@/lib/sample-workloads";
import type { WorkloadLine } from "@/lib/types";

const SPEND_BANDS = [
  "Under $1,000 / mo",
  "$1,000 – $10,000 / mo",
  "$10,000 – $50,000 / mo",
  "$50,000+ / mo",
];

interface ResultsDashboardProps {
  report: WorkloadReport;
  lines: WorkloadLine[];
}

export function ResultsDashboard({ report, lines }: ResultsDashboardProps) {
  const [alertEmail, setAlertEmail] = useState("");
  const [alertSubmitted, setAlertSubmitted] = useState(false);

  // Save & Share Report form state
  const [shareEmail, setShareEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    id: string;
    publicUrl: string;
    emailSent: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const pctReduction =
    report.currentMonthlyCost > 0
      ? Math.round((report.totalMonthlySavings / report.currentMonthlyCost) * 100)
      : 0;

  function handleNotifySubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!alertEmail.trim()) return;
    setAlertSubmitted(true);
  }

  async function handleSaveReport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError(null);
    setCopied(false);

    if (!shareEmail.trim()) {
      setSaveError("Please enter your email address.");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: shareEmail.trim(),
          companyName: companyName.trim() || undefined,
          role: role.trim() || undefined,
          spendBand: spendBand || undefined,
          lines,
          report,
        }),
      });

      const data = (await response.json()) as {
        id?: string;
        publicUrl?: string;
        emailSent?: boolean;
        error?: string;
      };

      if (!response.ok || !data.id || !data.publicUrl) {
        setSaveError(data.error ?? "Failed to save report. Please try again.");
        return;
      }

      setSavedResult({
        id: data.id,
        publicUrl: data.publicUrl,
        emailSent: Boolean(data.emailSent),
      });
    } catch {
      setSaveError("Network error while saving your report. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopyLink() {
    if (!savedResult) return;
    try {
      await navigator.clipboard.writeText(savedResult.publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="results"
      aria-labelledby="results-heading"
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="results-heading"
            className="text-2xl font-bold tracking-tight text-slate-950"
          >
            Savings Report
          </h2>
          <p className="text-sm text-slate-600">
            Deterministic calculation using published per-1M-token rates. Each
            optimization lever applies sequentially to the remaining spend with no
            double counting.
          </p>
        </div>
      </div>

      {/* Headline KPI Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Current Monthly Spend
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-950">
            {formatCurrency(report.currentMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {formatCurrency(report.currentMonthlyCost * 12)} / year at list rates
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Optimized Monthly Spend
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
              {pctReduction}% lower
            </span>
          </div>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-950">
            {formatCurrency(report.optimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Saves {formatCurrency(report.totalMonthlySavings)} / month
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-700 bg-emerald-900 p-6 text-white shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200">
            Projected Annual Savings
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-white">
            {formatCurrency(report.totalAnnualSavings)}
          </p>
          <p className="mt-1 text-xs text-emerald-100">
            Includes assumed 20% Meterline committed-use discount
          </p>
        </div>
      </div>

      {/* Summary Tier Conditional CTA */}
      {report.summaryTier === "high_savings" && (
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-950 p-6 text-white shadow-md sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-400">
              High Savings Opportunity (&gt;$1,000/mo)
            </p>
            <h3 className="mt-1 text-lg font-semibold">
              Book a call with Meterline to lock in 20% committed capacity
            </h3>
            <p className="mt-1 text-sm text-slate-300">
              Our infrastructure engineers can help roll out your model switches,
              prompt caching, and batch pipelines with zero downtime.
            </p>
          </div>
          <a
            href="#save-share"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            Book a Call
          </a>
        </div>
      )}

      {report.summaryTier === "already_efficient" && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-6 text-slate-900">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-sky-900">
                <CheckCircle2 className="h-4 w-4 text-sky-700" aria-hidden="true" />
                Already Efficient (&lt;$50/mo savings)
              </div>
              <h3 className="mt-1 text-lg font-semibold text-slate-950">
                Your current setup is already close to optimal
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                We won&apos;t invent savings where none exist. Leave your email and
                we&apos;ll alert you when providers cut prices or launch cheaper
                models matching your stack.
              </p>
            </div>

            {alertSubmitted ? (
              <div
                role="status"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Price-drop alerts noted for {alertEmail}.
              </div>
            ) : (
              <form
                onSubmit={handleNotifySubmit}
                className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
              >
                <label htmlFor="price-drop-email" className="sr-only">
                  Email address for price-drop alerts
                </label>
                <input
                  id="price-drop-email"
                  type="email"
                  required
                  value={alertEmail}
                  onChange={(e) => setAlertEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                  Notify me
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Savings by Lever Bar Chart */}
      <LeverSavingsChart leverSavings={report.leverSavings} />

      {/* Per-line Breakdown Cards */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-slate-950">
          Per-Workload Breakdown
        </h3>

        {report.lines.map((line) => {
          const currentModel = getModelById(line.currentModelId);
          const linePct =
            line.currentMonthlyCost > 0
              ? Math.round((line.totalMonthlySavings / line.currentMonthlyCost) * 100)
              : 0;

          return (
            <article
              key={line.lineId}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h4 className="text-base font-semibold text-slate-950">
                    {line.lineName}
                  </h4>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-900">
                      {currentModel?.name ?? line.currentModelId} (
                      {formatCurrency(line.currentMonthlyCost)}/mo)
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-900 ring-1 ring-emerald-200">
                      {line.recommendedModelName} (
                      {formatCurrency(line.optimizedMonthlyCost)}/mo)
                    </span>
                  </div>
                </div>

                <div className="shrink-0 text-left lg:text-right">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Monthly Savings
                  </p>
                  <p className="text-xl font-bold tabular-nums text-emerald-700">
                    {formatCurrency(line.totalMonthlySavings)}{" "}
                    <span className="text-sm font-semibold text-slate-600">
                      ({linePct}%)
                    </span>
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-800">
                {line.reason}
              </p>

              <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-700">
                <span className="rounded-full bg-slate-100 px-2.5 py-1">
                  Downgrade: {formatCurrency(line.leverSavings.downgrade)}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1">
                  Caching: {formatCurrency(line.leverSavings.caching)}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1">
                  Batch: {formatCurrency(line.leverSavings.batch)}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1">
                  Routing: {formatCurrency(line.leverSavings.routing)}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-900">
                  Meterline 20%: {formatCurrency(line.leverSavings.committedCapacity)}
                </span>
              </div>

              <div className="mt-5">
                <h5 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Top 3 Compatible Model Comparison (List Price)
                </h5>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                      <tr>
                        <th scope="col" className="px-4 py-2.5">
                          Model
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          Quality Tier
                        </th>
                        <th scope="col" className="px-4 py-2.5 text-right">
                          Monthly Cost
                        </th>
                        <th scope="col" className="px-4 py-2.5 text-right">
                          vs. Current
                        </th>
                        <th scope="col" className="px-4 py-2.5">
                          Trade-off
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {line.top3Alternatives.map((alt) => (
                        <tr
                          key={alt.modelId}
                          className={
                            alt.modelId === line.recommendedModelId
                              ? "bg-emerald-50/50"
                              : undefined
                          }
                        >
                          <td className="px-4 py-3 font-medium text-slate-950">
                            <div>{alt.name}</div>
                            <div className="text-xs font-normal text-slate-600">
                              {PROVIDER_LABELS[alt.provider]}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold capitalize text-slate-800">
                              {alt.qualityTier}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-950">
                            {formatCurrency(alt.monthlyListCost)}
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums text-emerald-800">
                            {alt.monthlySavingsVsCurrent > 0
                              ? `-${formatCurrency(alt.monthlySavingsVsCurrent)}`
                              : "$0"}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700">
                            {alt.tradeOffNote}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Save & Share Report Form */}
      <div
        id="save-share"
        className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="mb-5 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-800">
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Save &amp; Share Report
          </div>
          <h3 className="text-xl font-semibold text-slate-950">
            Get a shareable link &amp; email copy
          </h3>
          <p className="text-sm text-slate-600">
            Public report links include savings math and charts only — your email
            and company name are never shown on the shared page.
          </p>
        </div>

        {savedResult ? (
          <div
            role="status"
            className="space-y-4 rounded-xl border border-emerald-300 bg-emerald-50 p-5"
          >
            <div className="flex items-start gap-2.5 text-emerald-950">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  Report saved! Your shareable link is ready.
                </p>
                <p className="mt-0.5 text-sm text-emerald-900">
                  {savedResult.emailSent
                    ? `We also emailed a copy to ${shareEmail}.`
                    : "Email delivery is skipped in local mode (no RESEND_API_KEY configured), so copy the link below directly."}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="share-public-url" className="sr-only">
                Public shareable report URL
              </label>
              <input
                id="share-public-url"
                type="text"
                readOnly
                value={savedResult.publicUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Link
                  </>
                )}
              </button>
              <a
                href={`/r/${savedResult.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-400 bg-white px-4 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Open Shareable Report
              </a>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveReport} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="share-email"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Work Email <span className="text-red-700">*</span>
                </label>
                <input
                  id="share-email"
                  type="email"
                  required
                  value={shareEmail}
                  onChange={(e) => setShareEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="share-company"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Company Name <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="share-company"
                  type="text"
                  maxLength={120}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Corp"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="share-role"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Role <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <input
                  id="share-role"
                  type="text"
                  maxLength={120}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="VP Engineering"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="share-spend"
                  className="mb-1 block text-xs font-semibold text-slate-700"
                >
                  Monthly LLM Spend <span className="font-normal text-slate-500">(optional)</span>
                </label>
                <select
                  id="share-spend"
                  value={spendBand}
                  onChange={(e) => setSpendBand(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                >
                  <option value="">Select band...</option>
                  {SPEND_BANDS.map((band) => (
                    <option key={band} value={band}>
                      {band}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {saveError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                <p>{saveError}</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-600">
                By saving, you receive a permanent link at <code>/r/[id]</code>.
              </p>
              <button
                type="submit"
                disabled={isSaving}
                aria-busy={isSaving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Saving report...
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    Save &amp; Generate Share Link
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
