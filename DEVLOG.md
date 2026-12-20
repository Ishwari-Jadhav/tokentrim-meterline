# DEVLOG — TokenTrim (Meterline Optimizer)

## December 20, 2026

### 1. MVP Build & Architecture
- Built the TokenTrim LLM cost optimizer using Next.js, TypeScript, Tailwind CSS, Recharts, and the Google Gemini API.
- Implemented a deterministic cost engine comparing LLM workloads across caching, batch APIs, model downgrades, and routing without hallucinated math.
- Added plain-English AI intake with graceful fallback to the manual workload form and shareable /r/[id] report links.

### 2. CI Pipeline Fix
- GitHub Actions Lint, Typecheck & Test failed on pp/layout.tsx(21,50): error TS2304: Cannot find name 'LayoutProps' because .next/types is not generated before 	sc --noEmit in CI.
- Replaced LayoutProps<"/"> with Readonly<{ children: React.ReactNode }>, committed (51a0bf4), and pushed. CI passed with a green checkmark.

### 3. Deployment & Documentation
- Deployed production app on Vercel and configured GEMINI_API_KEY and NEXT_PUBLIC_APP_URL (set as **Config**).
- Verified live app in browser; confirmed graceful fallback banner triggers when AI parsing fails temporarily.
- Recorded demo walkthrough video (docs/demo/demo.mp4), updated README.md, and added an honest outreach status note to CUSTOMER_CONVERSATIONS.md.
- Added this DEVLOG.md to complete all 14 required submission files at the repo root.
