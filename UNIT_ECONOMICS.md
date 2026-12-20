# Unit Economics — TokenTrim (by Meterline)

TokenTrim is a free top-of-funnel product-led growth (PLG) calculator designed to acquire **high-intent Meterline committed-capacity customers** at near-zero marginal cost.

## Value of a Converted Customer (LTV Assumptions)

Assuming Meterline sells managed LLM routing & committed-capacity contracts (with an assumed 20% discount passed through to customers while earning margin on wholesale volume commitments + platform fee):

- **Average target customer monthly LLM spend (pre-optimization):** `$15,000/mo`
- **Average optimized monthly spend (after TokenTrim levers):** `$8,000/mo` (`~$96,000/yr` gross throughput)
- **Meterline average contract value (ACV):** **`$24,000/yr`** (`$2,000/mo`, combining platform/routing fee + committed-capacity spread, roughly 25% of managed spend or equivalent fixed SaaS + usage tier)
- **Gross margin:** **75%** (`$18,000/yr` gross profit per customer after infra/support)
- **Average customer lifetime:** **24 months** (8–10% annual logo churn offset by token volume expansion inside AI-native SaaS accounts)
- **Estimated LTV (gross-profit basis):**

```text
LTV = $24,000 ACV × 75% gross margin × 2 years = $36,000
```

Even under a conservative Series A scenario (`$12,000/yr` ACV, 70% margin, 2-year life), LTV is **$16,800**.

## CAC by GTM Channel

TokenTrim's variable hosting cost per audit is tiny: `gemini-2.5-flash` intake costs roughly `$0.0005–$0.002` per parse (hard-capped below `$5/day` across 500 calls), and cost math runs free in the browser.

| Channel | Est. Cost / 1,000 Visits | Est. Fully Loaded CAC / Customer | Payback Period |
| --- | --- | --- | --- |
| Organic (Show HN, Reddit, X, SEO) | ~$0 ad spend (founder time) | **$150 – $400** (tooling + content time) | < 1 month |
| Shared Report Viral Loop (`/r/[id]`) | ~$0 (OG cards drive referral clicks) | **$50 – $150** | < 1 week |
| Targeted Newsletter / Dev Sponsorships | ~$1,500 – $3,000 | **$1,800 – $3,500** | ~2 months |
| Outbound Founder Audits (personalized `/r/[id]`) | ~$300 (data + SDR time) | **$2,000 – $4,000** | ~2.5 months |

Even in the most expensive channel (`$4,000` CAC), **LTV:CAC = 9:1** (`$36,000 / $4,000`), far above the healthy 3:1 SaaS benchmark.

## Required Conversion Funnel to Break Even & Profit

Assuming `$400` average CAC (blended organic + light content spend) and `$18,000/yr` gross profit per closed customer:

- **Completed Audit → Email / Saved Report (`/api/reports`):** **15%**
- **Saved Report → Qualified High-Savings (`>$1,000/mo`) Lead:** **40%** of saved reports (`6%` of all audits)
- **High-Savings Lead → Booked Call with Meterline:** **20%** (`1.2%` of all audits)
- **Booked Call → Paying Customer:** **25%** (**`0.3%` overall audit-to-customer**, or ~1 customer per 333 completed audits)

At `$2/1,000` audits in LLM intake costs plus `$25–$50/mo` baseline infra (Vercel + Supabase + Resend free/starter tiers), **a single converted customer covers ~18 months of TokenTrim operating costs**. Even at `$3,000` paid CAC per customer, TokenTrim only needs **`0.17%` audit-to-customer conversion** (1 customer per ~590 audits) to break even within Year 1.

## Concrete Math for $1M ARR in 18 Months

To generate **`$1,000,000` ARR** purely from TokenTrim-sourced pipeline at **`$24,000` ACV**:

```text
Customers needed = $1,000,000 / $24,000 ≈ 42 paying customers
```

Working backward through the funnel above:

- **Booked calls needed** (25% close rate): `42 / 0.25 = 168 calls` (~9.3 calls/month)
- **High-savings saved reports needed** (20% call rate): `168 / 0.20 = 840 reports` (~47/month)
- **Total saved reports needed** (40% high-savings share): `840 / 0.40 = 2,100 saved reports` (~117/month)
- **Completed audits needed** (15% save rate): `2,100 / 0.15 = 14,000 audits` (~780/month, or ~26/day)

If average ACV lands closer to `$15,000`, Meterline needs `67` customers (`~1,250` completed audits/month) — achievable through compounding SEO, `/r/[id]` sharing inside engineering teams, and Meterline's embedded spend-alert channel.
