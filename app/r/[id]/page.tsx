import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Gauge, Sparkles, TrendingDown } from "lucide-react";
import { LeverSavingsChart } from "@/components/LeverSavingsChart";
import { getReportById } from "@/lib/db";
import { PROVIDER_LABELS, getModelById } from "@/lib/models";
import { formatCurrency } from "@/lib/sample-workloads";

interface ReportPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { id } = await params;
  const record = await getReportById(id);

  if (!record) {
    return {
      title: "Report Not Found | TokenTrim by Meterline",
      description: "This TokenTrim LLM cost optimization report could not be found.",
    };
  }

  const annual = formatCurrency(record.report.totalAnnualSavings);
  const current = formatCurrency(record.report.currentMonthlyCost);
  const optimized = formatCurrency(record.report.optimizedMonthlyCost);
  const title = `${annual}/yr LLM Savings Report | TokenTrim by Meterline`;
  const description = `Monthly spend drops from ${current} to ${optimized} across ${record.lines.length} ${record.lines.length === 1 ? "workload" : "workloads"}. Powered by Meterline.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      siteName: "TokenTrim by Meterline",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

async function PublicReportContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const record = await getReportById(id);

  if (!record) {
    notFound();
  }

  const { report } = record;
  const pctReduction =
    report.currentMonthlyCost > 0
      ? Math.round((report.totalMonthlySavings / report.currentMonthlyCost) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Shared Cost Optimization Audit
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {formatCurrency(report.totalAnnualSavings)}/yr projected savings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Deterministic breakdown across {report.lines.length}{" "}
            {report.lines.length === 1 ? "workload" : "workloads"} using published
            per-1M-token pricing. Generated{" "}
            {new Date(record.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
            .
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
        >
          Run your own audit
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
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

      {/* Savings by Lever Chart */}
      <LeverSavingsChart leverSavings={report.leverSavings} />

      {/* Per-Line Breakdown Cards */}
      <section aria-labelledby="public-breakdown-heading" className="space-y-4">
        <h2
          id="public-breakdown-heading"
          className="text-xl font-semibold text-slate-950"
        >
          Per-Workload Breakdown
        </h2>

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
                  <h3 className="text-base font-semibold text-slate-950">
                    {line.lineName}
                  </h3>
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
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Top 3 Compatible Model Comparison (List Price)
                </h4>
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
      </section>

      {/* Bottom CTA */}
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-slate-950 p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div>
          <h2 className="text-xl font-semibold">
            Want to model your own LLM workloads?
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Free, no signup required, deterministic pricing across 6 providers.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          Run your own audit
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default function PublicReportPage({ params }: ReportPageProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/95 text-white backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
              <Gauge className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight">TokenTrim</span>
            <span className="hidden rounded-full border border-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-300 sm:inline-flex">
              by Meterline
            </span>
          </Link>

          <Link
            href="/"
            className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Run your own audit
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
              Loading savings report...
            </div>
          }
        >
          <PublicReportContent params={params} />
        </Suspense>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-sm text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <p>
            <span className="font-semibold text-slate-900">TokenTrim</span> —
            built for Meterline.
          </p>
          <p className="text-xs text-slate-600">
            Personal lead details are never shown on public report links.
          </p>
        </div>
      </footer>
    </div>
  );
}
