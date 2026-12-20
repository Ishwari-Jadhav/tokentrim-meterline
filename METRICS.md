# Metrics & Instrumentation — TokenTrim (Meterline)

## North Star Metric

**Qualified High-Savings Audits Completed per Week** — defined as the weekly count of unique audits where `summaryTier === "high_savings"` (projected savings `> $1,000/month`) *and* the user either saves the report (`/api/reports`) or clicks the Meterline call CTA.

**Why this (and not DAU):** A free calculator is a *periodic, high-intent* tool, not a daily habit product. Optimizing for DAU rewards novelty traffic and vanity re-clicks from students or casual browsers spending `$10/mo` on APIs. Qualified High-Savings Audits Completed/week directly measures whether TokenTrim is attracting Meterline's exact Series A/B buyer persona and delivering enough verified dollar value to drive committed-capacity revenue.

## 3 Input Metrics That Drive It

1. **Audit Completion Rate (`calculate_clicked / landing_view`):** Measures whether the hero, plain-English intake, and one-click sample workflow reduce friction enough for visitors to actually run numbers. Target: **>= 35%**.
2. **Intake Edit-and-Verify Rate (`inferred_field_edited / intake_parsed`):** Tracks whether users trust and refine the AI-extracted workloads instead of bouncing on confusing defaults or `"Inferred"` badges. Target: **>= 60%** of parsed audits confirmed with >= 1 edit or immediate calculate.
3. **Report Save & Share Rate (`report_saved / audit_completed`) & Referral Clicks (`public_report_viewed`):** Measures whether outputs feel credible enough to paste into an internal `#engineering` or `#finance` Slack channel — powering TokenTrim's viral loop. Target: **>= 15%** save rate and **>= 2.0** external views per shared link.

## First Events to Instrument

Log these minimal, privacy-safe events (no raw prompt text, no email strings in analytics):

1. `landing_viewed` (referrer, UTM source/campaign)
2. `intake_submitted` (`char_length`, `used_example_prompt`)
3. `intake_result` (`status: "ok" | "fallback" | "rate_limited" | "error"`, `latency_ms`, `workload_count`)
4. `sample_loaded` (`source: "button" | "fallback"`)
5. `audit_calculated` (`workload_count`, `summary_tier`, `total_monthly_savings_bucket`)
6. `report_saved` (`summary_tier`, `has_company_name`, `has_spend_band`)
7. `share_link_copied` & `public_report_viewed` (`report_id`, `referrer`)
8. `high_savings_cta_clicked` & `price_drop_alert_submitted`

## What Number Would Trigger a Pivot

- **After 200 completed audits:** If **`report_saved / audit_completed < 5%`** (people calculate once and never share/save), the output either lacks credibility or misses a key buyer objection — pivot the Results Dashboard toward exportable PDF/CSV CFO memos and custom eval snippets before investing in more traffic.
- **After 300 audits:** If **high-savings share is `< 15%`** (almost everyone spends `< $500/mo`), our GTM channels are attracting hobbyists instead of Series A/B teams — shift distribution away from general subreddits toward CTO Slacks, VC portfolio newsletters, and outbound founder audits.
- **Intake fallback rate `> 20%`:** Indicates latency/rate-limit/prompt fragility — upgrade intake error handling and switch to distributed Upstash rate limiting immediately.
