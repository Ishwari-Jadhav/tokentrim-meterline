# Landing Copy — TokenTrim (by Meterline)

## Hero

- **Headline (6 words):** Stop overpaying for frontier LLMs
- **Subheadline (24 words):** Compare workloads across six providers using real pricing, caching, batching, and routing — with transparent math and no signup required.
- **Eyebrow Badge:** Free • No login required • Powered by Meterline

## Primary CTA Copy

- **Primary (intake):** `Parse Workload`
- **Primary (calculator):** `Calculate Savings`
- **Secondary (sample):** `Load Sample Workload`
- **High-savings tier CTA:** `Book a call with Meterline to lock in 20% committed capacity`
- **Already-efficient tier CTA:** `Notify me when prices drop for my stack`

## Social Proof Block *(Mocked / Placeholder — Replace with Real Customers Before Launch)*

> **⚠️ Mocked Content:** The quotes and metrics below are illustrative placeholders for layout and messaging review. Replace with verified customer feedback before public launch.

- *"We dropped our monthly AI bill from \$14,200 to \$4,800 in a single afternoon by routing ticket tagging off a frontier model and turning on prompt caching."* — **Maya R., Head of Engineering, LedgerFlow (Series A)** *(mocked)*
- *"Every other calculator tossed out wild 90% guesses. TokenTrim showed exact per-1M-token rates and admitted one of our workflows was already optimal."* — **Devon K., Co-founder & CTO, Patchwork Ops** *(mocked)*
- *"I pasted the `/r/[id]` share link directly into our board prep Slack and got instant sign-off to switch providers."* — **Sora T., VP Engineering, Northbeam Labs** *(mocked)*

## Frequently Asked Questions (FAQ)

### 1. Is my data stored?

Not unless you choose to save a report. Your workload inputs live in your browser's `localStorage` so they persist across refreshes, and all cost calculations run locally in client-side TypeScript. If you use the optional Plain-English AI Intake box, only your short description (≤1,000 characters) is sent to Gemini (`gemini-2.5-flash`) to extract structured fields. When you submit the **Save & Share Report** form, we store the report snapshot and your contact info in our database; public `/r/[id]` links never display your email address or company name.

### 2. How accurate is this?

Baseline and per-model comparisons use published USD per-1M-token list prices across all 6 providers (documented in `PRICING_SOURCES.md`, checked `2026-12-20`), and every optimization lever applies sequentially to the *remaining* balance so discounts are never double-counted. Two levers rely on explicitly labeled assumptions: **Smart Routing** (assumes 30% of remaining requests can route to a small model when the recommended model isn't already small tier) and **Meterline Committed Capacity** (assumes a flat 20% discount off the remaining optimized list price). Always validate quality on your own golden dataset before migrating production traffic.

### 3. Does this work without AI or an API key?

Yes. TokenTrim degrades gracefully if `GEMINI_API_KEY` is unavailable or rate-limited — you can add, edit, or load sample workload lines directly in the manual form and run the full deterministic calculation with zero external calls.

### 4. Why do you sometimes tell me I have "already efficient" workloads?

We won't invent fake savings to push a sales call. If you're already running a low-cost small model with zero cache/batch headroom and total projected savings are under `$50/month`, TokenTrim tells you honestly and offers an optional price-drop alert instead of a booking CTA.

### 5. What should I check before switching models in production?

Check three things: (1) latency and rate-limit SLAs for the target provider, (2) data-residency or zero-retention compliance policies (especially for EU traffic or DeepSeek off-peak vs. peak hours), and (3) output accuracy on 100–200 real production prompts using the **Top 3 Compatible Model Comparison** table as your shortlist.
