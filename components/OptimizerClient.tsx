"use client";

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { IntakeBox } from "@/components/IntakeBox";
import { ResultsDashboard } from "@/components/ResultsDashboard";
import { WorkloadForm } from "@/components/WorkloadForm";
import {
  calculateWorkloadReport,
  type WorkloadReport,
} from "@/lib/cost-engine";
import { getModelById } from "@/lib/models";
import {
  SAMPLE_WORKLOADS,
  createEmptyWorkloadLine,
} from "@/lib/sample-workloads";
import { WorkloadLineSchema, type WorkloadLine } from "@/lib/types";

const STORAGE_KEY = "tokentrim:workloads:v1";
const StoredWorkloadsSchema = z.array(WorkloadLineSchema).min(1);

function sanitizeStoredLines(raw: string | null): WorkloadLine[] | null {
  if (!raw) return null;
  try {
    const parsed = StoredWorkloadsSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const valid = parsed.data.filter((line) => Boolean(getModelById(line.modelId)));
    return valid.length > 0 ? valid : null;
  } catch {
    return null;
  }
}

export function OptimizerClient() {
  const [lines, setLines] = useState<WorkloadLine[]>(() => SAMPLE_WORKLOADS);
  const [report, setReport] = useState<WorkloadReport | null>(null);
  const [hasHydrated, setHasHydrated] = useState(false);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const saved = sanitizeStoredLines(window.localStorage.getItem(STORAGE_KEY));
    if (saved) {
      queueMicrotask(() => {
        setLines(saved);
        setHasHydrated(true);
      });
    } else {
      queueMicrotask(() => {
        setHasHydrated(true);
      });
    }
  }, []);

  useEffect(() => {
    if (!hasHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Ignore quota / private browsing errors cleanly.
    }
  }, [lines, hasHydrated]);

  function handleParsed(parsedLines: WorkloadLine[]) {
    setLines(parsedLines);
    setReport(null);
  }

  function handleChangeLine(
    id: string,
    patch: Partial<WorkloadLine>,
    clearedField?: string,
  ) {
    setLines((prev) =>
      prev.map((line) => {
        if (line.id !== id) return line;
        const nextInferred = clearedField
          ? (line.inferredFields ?? []).filter((f) => f !== clearedField)
          : line.inferredFields;
        return {
          ...line,
          ...patch,
          inferredFields: nextInferred,
        };
      }),
    );
  }

  function handleAddLine() {
    setLines((prev) => [...prev, createEmptyWorkloadLine(prev.length + 1)]);
  }

  function handleRemoveLine(id: string) {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((l) => l.id !== id)));
  }

  function handleLoadSample() {
    setLines(SAMPLE_WORKLOADS);
    setReport(null);
  }

  function handleCalculate() {
    const validLines = lines.filter((line) => Boolean(getModelById(line.modelId)));
    if (validLines.length === 0) return;
    const computed = calculateWorkloadReport(validLines);
    setReport(computed);
    requestAnimationFrame(() => {
      resultsAnchorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  return (
    <div className="space-y-8">
      <IntakeBox
        onParsed={handleParsed}
        onUseFallbackLines={(fallbackLines) => {
          setLines(fallbackLines);
          setReport(null);
        }}
      />

      <WorkloadForm
        lines={lines}
        onChangeLine={handleChangeLine}
        onAddLine={handleAddLine}
        onRemoveLine={handleRemoveLine}
        onLoadSample={handleLoadSample}
        onCalculate={handleCalculate}
      />

      <div ref={resultsAnchorRef} className="scroll-mt-20">
        {report && <ResultsDashboard report={report} lines={lines} />}
      </div>
    </div>
  );
}
