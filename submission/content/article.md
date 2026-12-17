# I gave every B2B deal an isolated Hindsight memory bank

Stateless AI sales assistants suffer from acute amnesia: they treat your fifth negotiation call with an enterprise buyer like the first cold intro. Last month, I built **DealPulse**, a Next.js and TypeScript workspace where every sales opportunity owns an isolated [Hindsight](https://github.com/vectorize-io/hindsight) memory bank, and the difference in output quality changed how I design stateful agents.

## The business problem hiding in plain sight

In B2B sales, deals rarely die from a single bad slide. They stall because context evaporates between calls. Over a 60-day cycle, a prospect tells an account executive in week one that their board capped annual tooling spend at $165,000. In week three, their CISO jumps onto a security review, mentions they are also testing Snowflake Cortex and Databricks LakehouseIQ, and refuses to enter legal redlines without a SOC 2 Type II report, SAML 2.0 SSO, and regional data residency. In week five, your champion sends a two-line email: *"We got a slot at Thursday's executive committee. Can you send the revised proposal?"*

Paste that email into a standard stateless LLM prompt and you get polite, dangerous advice: send your standard enterprise deck, offer a discovery call, and highlight broad product value. You blow past the $165,000 ceiling, ignore the security gatekeeper, and miss the competitive framing entirely.

That is the exact gap [agent memory](https://vectorize.io/what-is-agent-memory) is meant to close—not as a generic chat history dump, but as structured, retrievable operational knowledge.

## What DealPulse does and how the stack hangs together

DealPulse is a B2B deal intelligence workspace built with Next.js 16 (App Router), TypeScript, Tailwind CSS, Zod, SQLite (`node:sqlite`), and the official `@vectorize-io/hindsight-client` TypeScript SDK.

Early in the architecture, I made a strict separation of concerns between **operational state** and **semantic memory**:

- **SQLite (`lib/database/db.ts`)** owns structured CRM state: deal records, deal values, stages, stakeholders, raw interaction metadata, `memory_sync_status` flags, and an audit table (`memory_operations`) logging every memory call.
- **Hindsight (`lib/hindsight/*`)** owns semantic memory: extracting facts from unstructured meeting notes, consolidating entity observations, retrieving relevant evidence with `recall()`, and synthesizing grounded recommendations with `reflect()`.

Why not stuff everything into one vector database or keep everything in SQLite? Because relational tables excel at exact filtering, foreign-key integrity, and operational status tracking, whereas [Hindsight documentation](https://hindsight.vectorize.io/) shows how a dedicated memory engine handles temporal facts, entity resolution, and multi-strategy retrieval without you hand-rolling chunking and reranking pipelines.

## Engineering decision 1: One memory bank per deal, verified on the server

A tempting shortcut with memory APIs is putting every customer inside a single shared bank and filtering by metadata tags at query time. I deliberately rejected that design. In B2B sales, leaking a competitor discount or security exception from Customer A into Customer B's follow-up email is a fireable offense.

Instead, DealPulse derives a deterministic bank identifier from each deal's internal ID (`dealpulse-deal-<id>`) and stores that mapping in SQLite. Client requests never supply arbitrary bank IDs; every API route resolves the deal first on the server and passes its verified bank ID into `lib/hindsight/banks.ts`:

```ts
export async function ensureDealBank(deal: Deal): Promise<{
  bankId: string;
  created: boolean;
}> {
  const client = getHindsightClient();
  const op = createMemoryOperation({
    dealId: deal.id,
    bankId: deal.hindsightBankId,
    operationType: "bank_verify",
    querySummary: `Verify or provision isolated bank ${deal.hindsightBankId}`,
    status: "processing",
  });

  try {
    try {
      await client.getBankConfig(deal.hindsightBankId);
      markDealBankVerified(deal.id, true);
      return { bankId: deal.hindsightBankId, created: false };
    } catch (lookupErr) {
      const classified = classifyHindsightError("bank", lookupErr);
      if (classified.code !== "BANK_NOT_FOUND") throw classified;
    }

    await client.createBank(deal.hindsightBankId, {
      name: `DealPulse: ${deal.company} — ${deal.name}`,
      reflectMission:
        `You are DealPulse's persistent B2B sales memory analyst for ${deal.company} (${deal.name}).`,
      retainMission:
        `Extract buyer objections, budget caps, pricing terms, competitor mentions, security requirements, and commitments for ${deal.company}.`,
      enableObservations: true,
    });
    markDealBankVerified(deal.id, true);
    return { bankId: deal.hindsightBankId, created: true };
  } catch (err) {
    markDealBankVerified(deal.id, false);
    throw classifyHindsightError("bank", err);
  }
}
```

Checking `getBankConfig()` before calling `createBank()` avoids blindly overwriting bank missions on every request, while setting `retainMission` steers fact extraction toward the exact commercial signals a sales rep cares about.

## Engineering decision 2: Never confuse a local save with a retained memory

One subtle failure mode in AI apps is optimistic UI status. If a rep logs a meeting note, your database write succeeds, and the remote memory call times out, marking the interaction as "synced" silently creates blind spots later.

In `lib/hindsight/retain.ts`, DealPulse persists the interaction in SQLite first with `memory_sync_status = 'unsynced'`. Only after `client.retain()` returns `result.success === true` does it flip the record to `'synced'`:

```ts
const result = await client.retain(deal.hindsightBankId, content, {
  timestamp: interaction.interactionDate,
  context: `DealPulse ${interaction.interactionType} for ${deal.company} (${deal.name})`,
  documentId: interaction.id,
  operationId,
  updateMode: "replace",
  metadata: {
    deal_id: deal.id,
    interaction_id: interaction.id,
    interaction_type: interaction.interactionType,
    source: "dealpulse",
  },
  tags: [`deal:${deal.id}`, `type:${interaction.interactionType}`],
});

if (!result.success) {
  throw new Error("Hindsight retain endpoint did not confirm success.");
}
```

Notice two small details that save real headaches in production: passing `documentId: interaction.id` with `updateMode: "replace"`, and passing a caller-generated `operationId`. If a network error occurs and the rep clicks **Retry Hindsight Retain** (`/api/interactions/[id]/retry`), the retry is idempotent rather than duplicating memories. On failure, the interaction form also preserves the rep's unsaved notes and transitions the database status to `failed` or `retry_required` depending on whether the classified `HindsightServiceError` is retryable.

## Engineering decision 3: Proving memory works with an isolated baseline

Claims about "memory-enhanced agents" are easy to fake if the stateless baseline uses a weak prompt and the memory path uses a different model. To test whether Hindsight actually improves sales decisions, I built a side-by-side comparison in `lib/agent/orchestrator.ts` that runs **both** paths through the exact same `client.reflect()` engine:

```ts
const [recallResult, statelessResult, memoryResult] = await Promise.all([
  recallDealMemories(deal, recallQuery, { budget: "high", maxTokens: 3000 }),
  reflectStatelessBaseline(deal, singleInteractionContext, query),
  reflectWithDealMemory(deal, query, {
    context: `Latest interaction just received:\n${singleInteractionContext}`,
    budget: "high",
  }),
]);
```

For the left-hand stateless baseline (`reflectStatelessBaseline` in `lib/hindsight/reflect.ts`), DealPulse provisions a temporary, empty Hindsight bank (`dealpulse-baseline-<id>-<uuid>`), passes **only** the latest interaction in `context`, captures the response, and deletes the temporary bank in a `finally` block. For the right-hand memory path, it queries the deal's persistent `dealpulse-deal-<id>` bank containing all previously retained calls.

## Concrete before-and-after behavior

Take our primary reference scenario, **Helios Grid Analytics** (`deal-helios-grid`):

1. **Interaction 1 (Pricing Call):** Procurement rejects a $225,000/yr package, states a hard $165,000/yr board cap, and asks for a 40-seat phased starter tier.
2. **Interaction 2 (Security Review):** The team discloses active evaluations of Snowflake Cortex and Databricks LakehouseIQ, and CISO Arjun Mehta requires SOC 2 Type II, Okta SAML 2.0 SSO, and EU/India residency before legal redlines.
3. **Interaction 3 (Email):** Champion Priya Nair asks for a revised proposal before Thursday's executive committee.

When evaluating Interaction 3 alone, the stateless baseline produces generic next steps—suggesting standard packaging and broad discovery follow-ups—and misses the $165,000 cap, the 40-seat structure, the two named competitors, and CISO Arjun's security gate.

When querying the persistent deal bank, `recall()` surfaces the retained pricing, competitor, and security facts alongside `documentId` citations, and `reflect()` grounds the revised proposal around a sub-$165,000 40-seat schedule, attaches the SOC 2 Type II and SAML SSO packet for Arjun Mehta, and highlights deployment speed against Snowflake Cortex and Databricks LakehouseIQ. In the UI, a signal-coverage matrix highlights line-by-line which recalled facts appeared in the memory-grounded response versus what the stateless run missed.

## Lessons learned and honest limitations

Building DealPulse surfaced three practical realities worth sharing with other engineers:

1. **Separate local failure modes from memory-service failure modes.** Keeping a `memory_operations` audit table in SQLite made debugging trivial. When `HINDSIGHT_API_KEY` is missing or a bank is unreachable, the UI surfaces the exact failed operation (`bank`, `retain`, `recall`, or `reflect`) instead of silently falling back to fake data.
2. **Bank isolation simplifies privacy—at a small lifecycle cost.** Having one Hindsight bank per deal eliminates cross-account leakage risks by construction, and our automated test suite verifies that querying Deal B's bank returns zero facts retained in Deal A's bank. The tradeoff is managing bank provisioning and cleanup when running ephemeral baselines.
3. **SQLite WAL works great locally, not on ephemeral serverless hosts.** Using Node's built-in `node:sqlite` kept local setup zero-dependency and persistent across restarts, but deploying to ephemeral serverless containers requires attaching a persistent volume or swapping `lib/database/db.ts` to Postgres.

If you are building vertical agents where multi-week state determines whether a workflow succeeds or embarrasses your user, start by treating memory as an observable, per-entity subsystem rather than an afterthought in a prompt string. Explore [Hindsight on GitHub](https://github.com/vectorize-io/hindsight) to inspect the memory primitives directly.
