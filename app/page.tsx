import { Gauge } from "lucide-react";
import { OptimizerClient } from "@/components/OptimizerClient";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/95 text-white backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a
            href="#"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950">
              <Gauge className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-base font-bold tracking-tight">TokenTrim</span>
            <span className="hidden rounded-full border border-slate-700 px-2 py-0.5 text-[11px] font-medium text-slate-300 sm:inline-flex">
              by Meterline
            </span>
          </a>

          <nav aria-label="Primary" className="flex items-center gap-5 text-sm font-medium text-slate-300">
            <a
              href="#intake"
              className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
            >
              Intake
            </a>
            <a
              href="#workloads"
              className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
            >
              Workloads
            </a>
            <a
              href="#results"
              className="transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
            >
              Results
            </a>
          </nav>
        </div>
      </header>

      {/* Dark Hero Band */}
      <section className="relative overflow-hidden bg-slate-950 pb-14 pt-14 text-white sm:pb-16 sm:pt-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(16,185,129,0.16),_transparent_60%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-3xl">
            <p className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              Free • No login required • Powered by Meterline
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
              Stop overpaying for frontier LLMs
            </h1>
            <p className="mt-4 text-lg leading-relaxed text-slate-300">
              Compare your workloads across OpenAI, Anthropic, Google Gemini,
              Mistral, DeepSeek, and Llama on Groq using published per-1M-token
              pricing, prompt caching, batch discounts, and smart routing — with
              transparent, zero-double-counting math.
            </p>
          </div>
        </div>
      </section>

      {/* Main Interactive Workspace */}
      <main className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        <OptimizerClient />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-sm text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <p>
            <span className="font-semibold text-slate-900">TokenTrim</span> —
            built for Meterline.
          </p>
          <p className="text-xs text-slate-600">
            Pricing snapshot: published per-1M-token rates (December 2026). All
            savings math runs deterministically in your browser.
          </p>
        </div>
      </footer>
    </div>
  );
}
