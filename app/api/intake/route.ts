import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { IntakeResponseSchema } from "@/lib/intake-schema";
import { MODELS, getModelById } from "@/lib/models";
import { SAMPLE_WORKLOADS } from "@/lib/sample-workloads";
import {
  ProviderIdSchema,
  QualityRequirementSchema,
  TaskTypeSchema,
} from "@/lib/types";

const MAX_DESCRIPTION_LENGTH = 1_000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const RATE_LIMIT_WINDOW_MS = 60_000;
const DAILY_CALL_CAP = 500;
const GEMINI_TIMEOUT_MS = 10_000;
const GEMINI_MODEL = "gemini-2.5-flash";

// In-memory rate limit and daily spend guard state (resets on cold start).
const ipRequestTimestamps = new Map<string, number[]>();
let dailyCounter = {
  date: new Date().toISOString().slice(0, 10),
  count: 0,
};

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
  const recent = (ipRequestTimestamps.get(ip) ?? []).filter(
    (ts) => ts > windowStart,
  );

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000),
    );
    ipRequestTimestamps.set(ip, recent);
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  ipRequestTimestamps.set(ip, recent);

  // Opportunistic cleanup to keep the map small.
  if (ipRequestTimestamps.size > 500) {
    for (const [key, timestamps] of ipRequestTimestamps.entries()) {
      const pruned = timestamps.filter((ts) => ts > windowStart);
      if (pruned.length === 0) {
        ipRequestTimestamps.delete(key);
      } else {
        ipRequestTimestamps.set(key, pruned);
      }
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

function consumeDailyCap(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyCounter.date !== today) {
    dailyCounter = { date: today, count: 0 };
  }
  if (dailyCounter.count >= DAILY_CALL_CAP) {
    return false;
  }
  dailyCounter.count += 1;
  return true;
}

const intakeJsonSchema = {
  type: "object",
  properties: {
    workloads: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "string" },
          name: { type: "string" },
          provider: {
            type: "string",
            enum: [...ProviderIdSchema.options],
          },
          modelId: { type: "string" },
          requestsPerMonth: { type: "integer" },
          avgInputTokens: { type: "number" },
          avgOutputTokens: { type: "number" },
          taskType: {
            type: "string",
            enum: [...TaskTypeSchema.options],
          },
          qualityRequirement: {
            type: "string",
            enum: [...QualityRequirementSchema.options],
          },
          repeatedPrefixShare: { type: "number" },
          batchEligibleShare: { type: "number" },
          inferredFields: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: [
          "id",
          "name",
          "provider",
          "modelId",
          "requestsPerMonth",
          "avgInputTokens",
          "avgOutputTokens",
          "taskType",
          "qualityRequirement",
          "repeatedPrefixShare",
          "batchEligibleShare",
          "inferredFields",
        ],
      },
    },
    inferredFields: {
      type: "array",
      items: { type: "string" },
    },
    assumptions: {
      type: "array",
      items: { type: "string" },
    },
    warnings: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: ["workloads", "inferredFields"],
} as const;

function buildSystemInstruction(): string {
  const modelCatalogLines = MODELS.map(
    (m) =>
      `- ${m.provider} | ${m.id} (${m.name}, tier: ${m.tier}, $${m.inputPricePer1M}/1M in, $${m.outputPricePer1M}/1M out)`,
  ).join("\n");

  return [
    "You are TokenTrim's workload parser for Meterline.",
    "Convert the user's plain-English description of their LLM workloads into structured JSON matching the provided schema.",
    "Only use valid provider and modelId values from the catalog below:",
    modelCatalogLines,
    "",
    "Mapping guidance:",
    '- "GPT-4-class" or flagship OpenAI -> openai / gpt-6.3-astra (or gpt-6.2-sol for general-purpose)',
    '- "Claude Opus" -> anthropic / claude-opus-5-5; "Claude Sonnet" -> claude-sonnet-5-5; "Haiku" -> claude-haiku-5-5',
    '- "Gemini Pro" -> google / gemini-3.1-pro-preview; "Gemini Flash" -> google / gemini-3.8-flash',
    '- "Mistral Large" -> mistral / mistral-large-4',
    '- "DeepSeek" -> deepseek / deepseek-v4-pro (or deepseek-flash)',
    '- "Llama" / "Groq" -> groq / llama-3.3-70b-versatile (or meta-llama/llama-4-scout-17b-16e-instruct / llama-3.1-8b-instant)',
    "- Every field you estimate or assume (not explicitly stated by the user) MUST be listed by exact camelCase field name in that workload's `inferredFields` array (e.g. `provider`, `modelId`, `requestsPerMonth`, `avgInputTokens`, `avgOutputTokens`, `taskType`, `qualityRequirement`, `repeatedPrefixShare`, `batchEligibleShare`).",
    "- Also union all inferred field names into the top-level `inferredFields` array.",
    "- Use sensible realistic defaults when unspecified (e.g. chats: ~1500 input / 300 output tokens; classification/tagging: ~800 input / 60 output tokens; nightly/offline jobs: batchEligibleShare = 1.0; long system prompts: repeatedPrefixShare = 0.6).",
    "- Keep shares strictly in [0, 1]. Use positive numbers for requests and token counts.",
  ].join("\n");
}

function fallbackResponse(error: string) {
  return NextResponse.json(
    {
      fallback: true,
      error,
      lines: SAMPLE_WORKLOADS,
    },
    { status: 200 },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body. Expected { description: string }." },
      { status: 400 },
    );
  }

  const description =
    body &&
    typeof body === "object" &&
    "description" in body &&
    typeof (body as { description: unknown }).description === "string"
      ? (body as { description: string }).description.trim()
      : "";

  if (!description) {
    return NextResponse.json(
      { error: "Please enter a brief description of your LLM workloads." },
      { status: 400 },
    );
  }

  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return NextResponse.json(
      {
        error: `Description is too long (${description.length}/${MAX_DESCRIPTION_LENGTH} characters). Please keep it under ${MAX_DESCRIPTION_LENGTH} characters.`,
      },
      { status: 400 },
    );
  }

  const ip = getClientIp(request);
  const rateLimit = checkRateLimit(ip, Date.now());
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many requests from your connection. Please wait ${rateLimit.retryAfterSeconds}s and try again, or enter your workload manually below.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSeconds) },
      },
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return fallbackResponse(
      "AI intake is currently unavailable (missing GEMINI_API_KEY). You can edit the sample workload below or add your own lines manually.",
    );
  }

  if (!consumeDailyCap()) {
    return NextResponse.json(
      {
        error:
          "TokenTrim's daily AI parsing limit has been reached to keep this tool free. Please enter your workload manually below — the cost calculator works fully offline.",
      },
      { status: 429 },
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: description,
      config: {
        systemInstruction: buildSystemInstruction(),
        temperature: 0.1,
        responseMimeType: "application/json",
        responseJsonSchema: intakeJsonSchema,
        abortSignal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return fallbackResponse(
        "The AI parser returned an empty response. Please use the manual form below.",
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return fallbackResponse(
        "The AI parser returned malformed JSON. Please review and edit the manual form below.",
      );
    }

    const validated = IntakeResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      return fallbackResponse(
        "The parsed workload did not pass validation checks. Please use the manual form below.",
      );
    }

    // Ensure every returned modelId exists in our catalog and matches its provider.
    const warnings = [...(validated.data.warnings ?? [])];
    const sanitizedLines = validated.data.workloads.map((line, index) => {
      const matched = getModelById(line.modelId);
      if (matched) {
        return {
          ...line,
          id: line.id || `ai-${Date.now()}-${index}`,
          provider: matched.provider,
        };
      }
      const providerFallback =
        MODELS.find((m) => m.provider === line.provider && m.tier === "mid") ??
        MODELS.find((m) => m.provider === line.provider) ??
        MODELS[0];
      warnings.push(
        `Replaced unrecognized model "${line.modelId}" on "${line.name}" with ${providerFallback.name}.`,
      );
      return {
        ...line,
        id: line.id || `ai-${Date.now()}-${index}`,
        provider: providerFallback.provider,
        modelId: providerFallback.id,
        inferredFields: Array.from(
          new Set([...line.inferredFields, "modelId"]),
        ),
      };
    });

    return NextResponse.json({
      fallback: false,
      lines: sanitizedLines,
      inferredFields: validated.data.inferredFields,
      assumptions: validated.data.assumptions ?? [],
      warnings,
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    const message = isTimeout
      ? "AI parsing timed out after 10 seconds. Please try a shorter description or use the manual form below."
      : "AI parsing failed temporarily. You can use the manual workload form below right away.";
    return fallbackResponse(message);
  }
}
