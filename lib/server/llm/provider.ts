import "server-only";
import { getServerEnv } from "@/lib/server/config/env";
import { sanitizeErrorMessage } from "@/lib/server/hindsight/errors";
import { reflectWithDealMemory } from "@/lib/server/hindsight/reflect";
import type { Deal } from "@/types/deal";

export interface SalesIntelligenceInput {
  deal: Deal;
  message: string;
  dealContext: string;
  recalledMemories: string[];
}

export interface SalesIntelligenceOutput {
  text: string;
  providerName: string;
  reflectOperationId: string | null;
  basedOnFacts: Array<{
    id: string | null;
    text: string;
    type: string | null;
    context: string | null;
    documentId: string | null;
    occurredStart: string | null;
  }>;
}

export interface SalesIntelligenceProvider {
  generate(input: SalesIntelligenceInput): Promise<SalesIntelligenceOutput>;
}

export class HindsightReflectProvider implements SalesIntelligenceProvider {
  async generate(input: SalesIntelligenceInput): Promise<SalesIntelligenceOutput> {
    const memoryContextBlock =
      input.recalledMemories.length > 0
        ? `Recalled Deal Memories:\n${input.recalledMemories.map((m, idx) => `${idx + 1}. ${m}`).join("\n")}`
        : "No prior memories were recalled from this deal bank.";

    const combinedContext = `${input.dealContext}\n\n${memoryContextBlock}`;

    const result = await reflectWithDealMemory(input.deal, input.message, {
      context: combinedContext,
      budget: "mid",
    });

    return {
      text: result.text,
      providerName: "hindsight-reflect",
      reflectOperationId: result.operationId,
      basedOnFacts: result.basedOnFacts,
    };
  }
}

export class ExternalOpenAICompatibleProvider implements SalesIntelligenceProvider {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(params: { apiKey: string; baseUrl: string; model: string }) {
    this.apiKey = params.apiKey;
    this.baseUrl = params.baseUrl.replace(/\/+$/, "");
    this.model = params.model;
  }

  async generate(input: SalesIntelligenceInput): Promise<SalesIntelligenceOutput> {
    const memoryBlock =
      input.recalledMemories.length > 0
        ? input.recalledMemories.map((m, i) => `[${i + 1}] ${m}`).join("\n")
        : "None recalled.";

    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "You are DealPulse, a B2B sales intelligence assistant. Ground every recommendation strictly in the deal context and recalled Hindsight memories provided. Do not invent facts or promises.",
          },
          {
            role: "user",
            content: `Deal Context:\n${input.dealContext}\n\nRecalled Hindsight Memories:\n${memoryBlock}\n\nSales Representative Request:\n${input.message}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(
        sanitizeErrorMessage(
          `External LLM request failed (${res.status}): ${errText}`,
        ),
      );
    }

    const payload = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = payload.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error("External LLM provider returned an empty response.");
    }

    return {
      text,
      providerName: `external-llm:${this.model}`,
      reflectOperationId: null,
      basedOnFacts: [],
    };
  }
}

export function getSalesIntelligenceProvider(): SalesIntelligenceProvider {
  const env = getServerEnv();
  // Prefer Hindsight reflect by default; fall back/use external provider only when explicitly configured
  // and Hindsight reflect is bypassed or requested, or keep Hindsight reflect as primary.
  if (env.LLM_API_KEY && !env.HINDSIGHT_API_KEY) {
    return new ExternalOpenAICompatibleProvider({
      apiKey: env.LLM_API_KEY,
      baseUrl: env.LLM_BASE_URL ?? "https://api.groq.com/openai/v1",
      model: env.LLM_MODEL ?? "openai/gpt-oss-120b",
    });
  }
  return new HindsightReflectProvider();
}

export function getFallbackExternalLlmProvider(): ExternalOpenAICompatibleProvider | null {
  const env = getServerEnv();
  if (!env.LLM_API_KEY) return null;
  return new ExternalOpenAICompatibleProvider({
    apiKey: env.LLM_API_KEY,
    baseUrl: env.LLM_BASE_URL ?? "https://api.groq.com/openai/v1",
    model: env.LLM_MODEL ?? "openai/gpt-oss-120b",
  });
}
