import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { WorkloadReport } from "./cost-engine";
import type { WorkloadLine } from "./types";

export interface StoredReport {
  id: string;
  createdAt: string;
  email: string;
  companyName?: string;
  role?: string;
  spendBand?: string;
  lines: WorkloadLine[];
  report: WorkloadReport;
}

/**
 * Public-safe subset of StoredReport.
 * Private lead fields (email, companyName) MUST never appear here.
 */
export interface PublicReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
  report: WorkloadReport;
}

export interface SaveReportInput {
  id: string;
  email: string;
  companyName?: string;
  role?: string;
  spendBand?: string;
  lines: WorkloadLine[];
  report: WorkloadReport;
}

const LOCAL_STORE_PATH = path.join(os.tmpdir(), "tokentrim-reports.json");
const memoryStore = new Map<string, StoredReport>();

function getSupabaseConfig(): { url: string; serviceRoleKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

function readLocalStore(): Record<string, StoredReport> {
  try {
    if (!fs.existsSync(LOCAL_STORE_PATH)) return {};
    const raw = fs.readFileSync(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, StoredReport>;
    }
    return {};
  } catch {
    return {};
  }
}

function writeLocalStore(records: Record<string, StoredReport>): void {
  try {
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(records, null, 2), "utf8");
  } catch {
    // Keep in-memory store functioning even if filesystem writes fail.
  }
}

export function toPublicReport(record: StoredReport): PublicReport {
  return {
    id: record.id,
    createdAt: record.createdAt,
    lines: record.lines,
    report: record.report,
  };
}

/**
 * Saves a report to Supabase REST API when configured; falls back cleanly to
 * a local JSON file (/tmp/tokentrim-reports.json on Unix, os.tmpdir() on Windows)
 * plus an in-memory Map for local development and testing.
 */
export async function saveReport(input: SaveReportInput): Promise<{
  id: string;
  storage: "supabase" | "local";
}> {
  const record: StoredReport = {
    id: input.id,
    createdAt: new Date().toISOString(),
    email: input.email,
    companyName: input.companyName,
    role: input.role,
    spendBand: input.spendBand,
    lines: input.lines,
    report: input.report,
  };

  const supabase = getSupabaseConfig();
  if (supabase) {
    const response = await fetch(`${supabase.url}/rest/v1/reports`, {
      method: "POST",
      headers: {
        apikey: supabase.serviceRoleKey,
        Authorization: `Bearer ${supabase.serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        id: record.id,
        created_at: record.createdAt,
        email: record.email,
        company_name: record.companyName ?? null,
        role: record.role ?? null,
        spend_band: record.spendBand ?? null,
        lines: record.lines,
        report: record.report,
        current_monthly_cost: record.report.currentMonthlyCost,
        optimized_monthly_cost: record.report.optimizedMonthlyCost,
        total_annual_savings: record.report.totalAnnualSavings,
        summary_tier: record.report.summaryTier,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Supabase save failed (${response.status}): ${errorText.slice(0, 200)}`,
      );
    }

    return { id: record.id, storage: "supabase" };
  }

  memoryStore.set(record.id, record);
  const existing = readLocalStore();
  existing[record.id] = record;
  writeLocalStore(existing);
  return { id: record.id, storage: "local" };
}

/**
 * Fetches a report by ID and returns only the public-safe projection
 * (email and companyName are stripped before returning).
 */
export async function getReportById(id: string): Promise<PublicReport | null> {
  const safeId = id.trim();
  if (!safeId || !/^[a-zA-Z0-9_-]{4,64}$/.test(safeId)) {
    return null;
  }

  const supabase = getSupabaseConfig();
  if (supabase) {
    const query = new URLSearchParams({
      id: `eq.${safeId}`,
      select: "id,created_at,lines,report",
      limit: "1",
    });
    const response = await fetch(`${supabase.url}/rest/v1/reports?${query}`, {
      headers: {
        apikey: supabase.serviceRoleKey,
        Authorization: `Bearer ${supabase.serviceRoleKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const rows = (await response.json()) as Array<{
      id: string;
      created_at: string;
      lines: WorkloadLine[];
      report: WorkloadReport;
    }>;
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      createdAt: row.created_at,
      lines: row.lines,
      report: row.report,
    };
  }

  const fromMemory = memoryStore.get(safeId);
  if (fromMemory) return toPublicReport(fromMemory);

  const fromDisk = readLocalStore()[safeId];
  if (fromDisk) {
    memoryStore.set(safeId, fromDisk);
    return toPublicReport(fromDisk);
  }

  return null;
}
