import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET as chatGet, POST as chatPost } from "@/app/api/chat/route";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as dealsGet, POST as dealsPost } from "@/app/api/deals/route";
import { PATCH as dealPatch } from "@/app/api/deals/[id]/route";
import { POST as interactionsPost } from "@/app/api/interactions/route";
import { POST as retryPost } from "@/app/api/interactions/[id]/retry/route";
import { POST as recallPost } from "@/app/api/memory/recall/route";
import { POST as comparePost } from "@/app/api/intelligence/compare/route";
import { seedDemoScenarios } from "@/data/seed-deals";
import { resetDbForTests } from "@/lib/server/db/sqlite";
import {
  setHindsightClientForTests,
  type HindsightClientLike,
} from "@/lib/server/hindsight/client";
import { HindsightServiceError, sanitizeErrorMessage } from "@/lib/server/hindsight/errors";
import { recallDealMemories } from "@/lib/server/hindsight/recall";
import { retainInteractionMemory } from "@/lib/server/hindsight/retain";
import {
  runBeforeAfterComparison,
  runSalesIntelligenceTool,
} from "@/lib/server/orchestration/dealpulse-agent";
import { deriveDealBankId } from "@/lib/server/repositories/activity.repository";
import {
  createDeal,
  getDealById,
  updateDeal,
} from "@/lib/server/repositories/deals.repository";
import {
  createInteraction,
  getInteractionById,
  listInteractionsForDeal,
} from "@/lib/server/repositories/interactions.repository";
import { listMemoryOperations } from "@/lib/server/repositories/memory-operations.repository";
import {
  createDealSchema,
  createInteractionSchema,
} from "@/lib/server/validation/schemas";

interface MockMemoryStore {
  banks: Set<string>;
  docs: Map<string, Array<{ id: string; content: string }>>;
  retainCalls: Array<{ bankId: string; documentId?: string; operationId?: string }>;
  deletedBanks: string[];
}

function createMockHindsight(options?: {
  failRetain?: boolean;
  failReflect?: boolean;
}): { client: HindsightClientLike; store: MockMemoryStore } {
  const store: MockMemoryStore = {
    banks: new Set<string>(),
    docs: new Map(),
    retainCalls: [],
    deletedBanks: [],
  };

  const client: HindsightClientLike = {
    getVersion: vi.fn(async () => ({
      api_version: "1.0.0-mock",
      features: { observations: true },
    })) as unknown as HindsightClientLike["getVersion"],

    getBankConfig: vi.fn(async (bankId: string) => {
      if (!store.banks.has(bankId)) {
        const err = new Error("Not found") as Error & { statusCode?: number };
        err.statusCode = 404;
        throw err;
      }
      return { bank_id: bankId, config: {}, overrides: {} };
    }) as unknown as HindsightClientLike["getBankConfig"],

    createBank: vi.fn(async (bankId: string) => {
      store.banks.add(bankId);
      if (!store.docs.has(bankId)) {
        store.docs.set(bankId, []);
      }
      return { bank_id: bankId, name: bankId };
    }) as unknown as HindsightClientLike["createBank"],

    deleteBank: vi.fn(async (bankId: string) => {
      store.banks.delete(bankId);
      store.docs.delete(bankId);
      store.deletedBanks.push(bankId);
    }) as unknown as HindsightClientLike["deleteBank"],

    retain: vi.fn(
      async (
        bankId: string,
        content: string | unknown[],
        opts?: {
          documentId?: string;
          operationId?: string;
        },
      ) => {
        store.retainCalls.push({
          bankId,
          documentId: opts?.documentId,
          operationId: opts?.operationId,
        });
        if (options?.failRetain) {
          const err = new Error("Hindsight service temporarily unavailable") as Error & {
            statusCode?: number;
          };
          err.statusCode = 503;
          throw err;
        }
        const list = store.docs.get(bankId) ?? [];
        list.push({
          id: opts?.documentId ?? `doc-${list.length + 1}`,
          content: typeof content === "string" ? content : JSON.stringify(content),
        });
        store.docs.set(bankId, list);
        return {
          success: true,
          bank_id: bankId,
          items_count: 1,
          async: false,
        };
      },
    ) as unknown as HindsightClientLike["retain"],

    recall: vi.fn(async (bankId: string, query: string) => {
      const list = store.docs.get(bankId) ?? [];
      const qLower = query.toLowerCase();
      const matched = list.filter(
        (doc) =>
          qLower.includes("budget") ||
          qLower.includes("object") ||
          qLower.includes("competitor") ||
          qLower.includes("prepare") ||
          qLower.includes("all") ||
          doc.content.toLowerCase().includes(qLower.slice(0, 6)),
      );
      const selected = matched.length > 0 ? matched : list;
      return {
        results: selected.map((doc) => ({
          id: `mem-${doc.id}`,
          text: doc.content,
          type: "world",
          document_id: doc.id,
          entities: ["Helios Grid"],
          scores: { final: 0.91 },
        })),
        entities: {},
      };
    }) as unknown as HindsightClientLike["recall"],

    reflect: vi.fn(
      async (bankId: string, _query: string, opts?: { context?: string }) => {
        if (options?.failReflect) {
          const err = new Error("LLM provider API key not configured") as Error & {
            statusCode?: number;
          };
          err.statusCode = 400;
          throw err;
        }
        const list = store.docs.get(bankId) ?? [];
        if (list.length === 0) {
          return {
            text: `Stateless recommendation based only on current context: ${
              opts?.context?.slice(0, 120) ?? "none"
            }. Send standard pricing deck.`,
            based_on: { memories: [] },
            usage: { input_tokens: 50, output_tokens: 30, total_tokens: 80 },
          };
        }
        const summaryFacts = list.map((d) => d.content).join("\n");
        return {
          text: `Memory-grounded recommendation recalling history (${list.length} retained items): respect $165,000 cap, 40-seat phased pricing, SOC 2 Type II + SAML SSO for CISO Arjun, and differentiate against Snowflake Cortex & Databricks LakehouseIQ.\n\nContext summary:\n${summaryFacts.slice(0, 180)}`,
          based_on: {
            memories: list.map((d) => ({
              id: `mem-${d.id}`,
              text: d.content,
              type: "world",
              document_id: d.id,
            })),
          },
          usage: { input_tokens: 180, output_tokens: 90, total_tokens: 270 },
        };
      },
    ) as unknown as HindsightClientLike["reflect"],
  };

  return { client, store };
}

function collectTsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

beforeEach(() => {
  process.env.DEALPULSE_DB_PATH = ":memory:";
  delete process.env.HINDSIGHT_API_KEY;
  delete process.env.LLM_API_KEY;
  setHindsightClientForTests(undefined);
  resetDbForTests();
});

describe("Security & server-only architecture boundaries", () => {
  it("ensures no component file imports server-only modules, Hindsight SDK, SQLite, or process.env", () => {
    const componentFiles = collectTsFiles(path.resolve(process.cwd(), "components"));
    expect(componentFiles.length).toBeGreaterThan(5);

    for (const file of componentFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toMatch(/@\/lib\/server\//);
      expect(content).not.toMatch(/@vectorize-io\/hindsight-client/);
      expect(content).not.toMatch(/node:sqlite/);
      expect(content).not.toMatch(/\bprocess\.env\b/);
      expect(content).not.toMatch(/NEXT_PUBLIC_.*KEY/);
    }
  });

  it("ensures /api/health returns only safe status booleans and never leaks secrets or URLs", async () => {
    process.env.HINDSIGHT_API_KEY = "hs_live_super_secret_should_never_leak";
    const { client } = createMockHindsight();
    setHindsightClientForTests(client);

    const res = await healthGet();
    expect(res.status).toBe(200);
    const bodyText = await res.text();
    expect(bodyText).not.toContain("hs_live_super_secret_should_never_leak");
    const parsed = JSON.parse(bodyText);
    expect(parsed.hindsight.configured).toBe(true);
    expect(parsed.hindsight.reachable).toBe(true);
    expect(parsed.hindsight.apiUrl).toBeUndefined();
  });
});

describe("DealPulse core database & validation", () => {
  it("validates deal and interaction payloads with Zod", () => {
    expect(() =>
      createDealSchema.parse({
        name: "A",
        company: "B",
        value: -10,
        primaryContactName: "C",
      }),
    ).toThrow();

    expect(() =>
      createInteractionSchema.parse({
        dealId: "deal-1",
        contactName: "Priya",
        interactionType: "pricing_call",
        interactionDate: "2026-12-17",
        meetingNotes: "short",
      }),
    ).toThrow();
  });

  it("creates, updates deals, and derives isolated per-deal bank IDs", () => {
    const dealA = createDeal({
      id: "deal-alpha",
      name: "Alpha Expansion",
      company: "Alpha Corp",
      value: 120000,
      primaryContactName: "Alex Kim",
    });
    const dealB = createDeal({
      id: "deal-beta",
      name: "Beta Pilot",
      company: "Beta Systems",
      value: 50000,
      primaryContactName: "Sam Patel",
    });

    expect(dealA.hindsightBankId).toBe(deriveDealBankId("deal-alpha"));
    expect(dealB.hindsightBankId).toBe(deriveDealBankId("deal-beta"));
    expect(dealA.hindsightBankId).not.toBe(dealB.hindsightBankId);

    const updated = updateDeal(dealA.id, { stage: "negotiation", status: "at_risk" });
    expect(updated?.stage).toBe("negotiation");
    expect(updated?.status).toBe("at_risk");
  });
});

describe("Hindsight retain, recall, chat orchestration, isolation, and error handling", () => {
  it("fails cleanly with MISSING_CREDENTIALS when HINDSIGHT_API_KEY is unset", async () => {
    const deal = createDeal({
      id: "deal-nocreds",
      name: "No Creds Deal",
      company: "TestCo",
      value: 10000,
      primaryContactName: "Taylor",
    });
    const interaction = createInteraction({
      dealId: deal.id,
      contactName: "Taylor",
      interactionType: "discovery_call",
      interactionDate: "2026-12-17",
      meetingNotes: "Discussed initial workflow requirements and timeline.",
    });

    await expect(retainInteractionMemory(deal, interaction)).rejects.toMatchObject({
      code: "MISSING_CREDENTIALS",
    });

    const refreshed = getInteractionById(interaction.id);
    expect(refreshed?.memorySyncStatus).toBe("failed");
    const ops = listMemoryOperations({ dealId: deal.id });
    expect(ops.some((o) => o.operationType === "retain" && o.status === "failed")).toBe(
      true,
    );
  });

  it("retains, retries safely without duplicating, and isolates memories per deal bank", async () => {
    const { client, store } = createMockHindsight({ failRetain: true });
    process.env.HINDSIGHT_API_KEY = "hs_test_dummy_key";
    setHindsightClientForTests(client);

    const deal1 = createDeal({
      id: "deal-one",
      name: "Deal One",
      company: "Helios",
      value: 165000,
      primaryContactName: "Priya",
    });
    const deal2 = createDeal({
      id: "deal-two",
      name: "Deal Two",
      company: "Vanguard",
      value: 96000,
      primaryContactName: "Marcus",
    });

    const i1 = createInteraction({
      dealId: deal1.id,
      contactName: "Priya",
      interactionType: "pricing_call",
      interactionDate: "2026-12-01",
      meetingNotes: "Budget strictly capped at $165,000/yr; rejected $225,000 proposal.",
      objections: "Budget cap $165,000/yr",
    });

    await expect(retainInteractionMemory(deal1, i1)).rejects.toBeInstanceOf(
      HindsightServiceError,
    );
    expect(getInteractionById(i1.id)?.memorySyncStatus).toBe("retry_required");

    const healthy = createMockHindsight();
    setHindsightClientForTests(healthy.client);
    const updatedInteraction = getInteractionById(i1.id)!;
    const retainRes = await retainInteractionMemory(deal1, updatedInteraction);
    expect(retainRes.itemsCount).toBe(1);
    expect(getInteractionById(i1.id)?.memorySyncStatus).toBe("synced");

    const secondRes = await retainInteractionMemory(deal1, getInteractionById(i1.id)!);
    expect(secondRes.operationId).toBe("already-synced");
    expect(healthy.store.retainCalls).toHaveLength(1);

    const recall1 = await recallDealMemories(deal1, "What budget cap was mentioned?");
    expect(recall1.memories.some((m) => m.text.includes("$165,000"))).toBe(true);

    const recall2 = await recallDealMemories(deal2, "What budget cap was mentioned?");
    expect(recall2.memories).toHaveLength(0);
    expect(store.retainCalls.length).toBeGreaterThan(0);
  });

  it("processes POST /api/chat via recall + reflect without retaining questions as deal memories", async () => {
    const { client, store } = createMockHindsight();
    process.env.HINDSIGHT_API_KEY = "hs_test_dummy_key";
    setHindsightClientForTests(client);

    await seedDemoScenarios({ syncToHindsight: true });
    const retainsBeforeChat = store.retainCalls.length;

    const chatRes = await chatPost(
      new NextRequest("http://localhost/api/chat", {
        method: "POST",
        body: JSON.stringify({
          dealId: "deal-helios-grid",
          message: "What should I prepare before the next meeting?",
        }),
      }),
    );
    expect(chatRes.status).toBe(200);
    const chatJson = await chatRes.json();

    expect(chatJson.assistantMessage.content).toContain("$165,000");
    expect(chatJson.memoryEvidence.length).toBeGreaterThan(0);
    expect(chatJson.provider).toBe("hindsight-reflect");
    // Asking a question must NOT retain the question into Hindsight deal memories
    expect(store.retainCalls.length).toBe(retainsBeforeChat);

    const historyRes = await chatGet(
      new NextRequest("http://localhost/api/chat?dealId=deal-helios-grid"),
    );
    expect(historyRes.status).toBe(200);
    const historyJson = await historyRes.json();
    expect(historyJson.messages).toHaveLength(2);
  });

  it("runs before-vs-after comparison with isolated baseline and runs all 5 intelligence tools", async () => {
    const { client, store } = createMockHindsight();
    process.env.HINDSIGHT_API_KEY = "hs_test_dummy_key";
    setHindsightClientForTests(client);

    const report = await seedDemoScenarios({ syncToHindsight: true });
    expect(report.dealsCreated).toBe(3);
    expect(report.retainedCount).toBe(6);

    const repeatReport = await seedDemoScenarios({ syncToHindsight: true });
    expect(repeatReport.dealsCreated).toBe(0);
    expect(repeatReport.interactionsCreated).toBe(0);

    const helios = getDealById("deal-helios-grid")!;
    const heliosInteractions = listInteractionsForDeal(helios.id);
    expect(heliosInteractions).toHaveLength(3);

    const comparison = await runBeforeAfterComparison({
      dealId: helios.id,
      interactionId: "int-helios-03-proposal",
    });

    expect(comparison.stateless.bankId).toContain("dealpulse-baseline-");
    expect(comparison.withMemory.bankId).toBe(helios.hindsightBankId);
    expect(store.deletedBanks).toContain(comparison.stateless.bankId);
    expect(comparison.stateless.text).not.toContain("Snowflake Cortex");
    expect(comparison.withMemory.text).toContain("$165,000");
    expect(comparison.withMemory.text).toContain("Snowflake Cortex");
    expect(comparison.recall.memories.length).toBeGreaterThan(0);

    const tools = [
      "deal_briefing",
      "objection_analysis",
      "follow_up",
      "competitor_intel",
      "next_best_action",
    ] as const;

    for (const toolType of tools) {
      const result = await runSalesIntelligenceTool({
        dealId: helios.id,
        toolType,
      });
      expect(result.hasHistory).toBe(true);
      expect(result.answer.length).toBeGreaterThan(20);
    }
  });

  it("surfaces LLM_PROVIDER_REQUIRED cleanly when Hindsight reflect reports missing LLM config", async () => {
    const { client } = createMockHindsight({ failReflect: true });
    process.env.HINDSIGHT_API_KEY = "hs_test_dummy_key";
    setHindsightClientForTests(client);

    await seedDemoScenarios({ syncToHindsight: true });
    await expect(
      runSalesIntelligenceTool({
        dealId: "deal-helios-grid",
        toolType: "deal_briefing",
      }),
    ).rejects.toMatchObject({
      code: "LLM_PROVIDER_REQUIRED",
    });
  });

  it("executes Next.js API routes cleanly and redacts credentials in error messages", async () => {
    const sanitized = sanitizeErrorMessage(
      new Error(
        "Request failed with Bearer hs_secret_abc12345 and apiKey=hs_secret_xyz987",
      ),
    );
    expect(sanitized).not.toContain("hs_secret_abc12345");
    expect(sanitized).not.toContain("hs_secret_xyz987");

    const dealRes = await dealsPost(
      new NextRequest("http://localhost/api/deals", {
        method: "POST",
        body: JSON.stringify({
          name: "API Route Integration Deal",
          company: "Apex Semiconductor",
          stage: "discovery",
          status: "active",
          value: 85000,
          currency: "USD",
          primaryContactName: "Rohan Verma",
          primaryContactEmail: "rohan@apexsemi.io",
        }),
      }),
    );
    expect(dealRes.status).toBe(201);
    const dealJson = await dealRes.json();
    const createdDealId = dealJson.deal.id as string;

    const patchRes = await dealPatch(
      new NextRequest(`http://localhost/api/deals/${createdDealId}`, {
        method: "PATCH",
        body: JSON.stringify({ stage: "proposal", status: "at_risk" }),
      }),
      { params: Promise.resolve({ id: createdDealId }) },
    );
    expect(patchRes.status).toBe(200);

    const intFailRes = await interactionsPost(
      new NextRequest("http://localhost/api/interactions", {
        method: "POST",
        body: JSON.stringify({
          dealId: createdDealId,
          contactName: "Rohan Verma",
          interactionType: "pricing_call",
          interactionDate: "2026-12-17",
          meetingNotes:
            "Rohan flagged a strict $85,000 budget cap and asked for ISO 27001 certification.",
          objections: "Budget cap $85,000",
          syncToHindsight: true,
        }),
      }),
    );
    expect(intFailRes.status).toBe(201);
    const intFailJson = await intFailRes.json();
    expect(intFailJson.hindsight.retained).toBe(false);
    expect(intFailJson.interaction.memorySyncStatus).toBe("failed");

    const { client } = createMockHindsight();
    process.env.HINDSIGHT_API_KEY = "hs_test_dummy_key";
    setHindsightClientForTests(client);

    const retryRes = await retryPost(
      new NextRequest(
        `http://localhost/api/interactions/${intFailJson.interaction.id}/retry`,
        {
          method: "POST",
        },
      ),
      { params: Promise.resolve({ id: intFailJson.interaction.id }) },
    );
    expect(retryRes.status).toBe(200);
    const retryJson = await retryRes.json();
    expect(retryJson.hindsight.retained).toBe(true);

    const recallRes = await recallPost(
      new NextRequest("http://localhost/api/memory/recall", {
        method: "POST",
        body: JSON.stringify({
          dealId: createdDealId,
          query: "What budget cap and security requirement came up?",
        }),
      }),
    );
    expect(recallRes.status).toBe(200);
    const recallJson = await recallRes.json();
    expect(recallJson.memories.length).toBeGreaterThan(0);

    const compareRes = await comparePost(
      new NextRequest("http://localhost/api/intelligence/compare", {
        method: "POST",
        body: JSON.stringify({ dealId: createdDealId }),
      }),
    );
    expect(compareRes.status).toBe(200);

    const listRes = await dealsGet(new NextRequest("http://localhost/api/deals"));
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.deals.length).toBe(1);
  });
});
