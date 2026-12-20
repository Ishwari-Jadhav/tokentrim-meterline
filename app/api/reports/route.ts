import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { calculateWorkloadReport } from "@/lib/cost-engine";
import { saveReport } from "@/lib/db";
import { sendReportEmail } from "@/lib/email";
import { getModelById } from "@/lib/models";
import { WorkloadLineSchema } from "@/lib/types";

const RATE_LIMIT_MAX_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MS = 60_000;
const ipRequests = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim() || "unknown";
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function checkRateLimit(ip: string, now: number): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (ipRequests.get(ip) ?? []).filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000),
    );
    ipRequests.set(ip, recent);
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  ipRequests.set(ip, recent);
  return { allowed: true, retryAfterSeconds: 0 };
}

function generateShortId(): string {
  // 8 bytes -> 11 URL-safe base64url characters (no + / =)
  return crypto.randomBytes(8).toString("base64url");
}

function resolveAppUrl(request: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (envUrl) return envUrl;
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

const SaveReportRequestSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address.").max(254),
  companyName: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  spendBand: z.string().trim().max(80).optional(),
  lines: z.array(WorkloadLineSchema).min(1).max(50),
  report: z.unknown().optional(),
});

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(ip, Date.now());
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests. Please wait ${rateLimit.retryAfterSeconds}s and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const parsed = SaveReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Invalid report payload.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const { email, companyName, role, spendBand, lines } = parsed.data;

  // Verify all referenced modelIds exist in catalog before recomputing.
  const unknownModel = lines.find((line) => !getModelById(line.modelId));
  if (unknownModel) {
    return NextResponse.json(
      { error: `Unknown modelId "${unknownModel.modelId}" in workload "${unknownModel.name}".` },
      { status: 400 },
    );
  }

  // Always recompute deterministically server-side so stored figures cannot be tampered with.
  const computedReport = calculateWorkloadReport(lines);

  const id = generateShortId();
  const appUrl = resolveAppUrl(request);
  const publicUrl = `${appUrl}/r/${id}`;

  try {
    await saveReport({
      id,
      email,
      companyName: companyName || undefined,
      role: role || undefined,
      spendBand: spendBand || undefined,
      lines,
      report: computedReport,
    });
  } catch (err) {
    console.error("[TokenTrim saveReport error]:", err);
    return NextResponse.json(
      { error: "Could not save your report right now. Please try again." },
      { status: 500 },
    );
  }

  const emailResult = await sendReportEmail({
    to: email,
    publicUrl,
    annualSavings: computedReport.totalAnnualSavings,
    currentMonthlyCost: computedReport.currentMonthlyCost,
    optimizedMonthlyCost: computedReport.optimizedMonthlyCost,
  });

  // Intentionally strip email, companyName, role, and spendBand from the response.
  return NextResponse.json(
    {
      id,
      publicUrl,
      emailSent: emailResult.sent,
    },
    { status: 201 },
  );
}
