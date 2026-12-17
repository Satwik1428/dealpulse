# DealPulse

> **Every deal has a memory. Every conversation moves it forward.**

DealPulse is a persistent-memory B2B sales intelligence workspace built with Next.js App Router, TypeScript, SQLite (`node:sqlite`), and the official [Hindsight](https://github.com/vectorize-io/hindsight) TypeScript SDK (`@vectorize-io/hindsight-client`).

Each sales deal receives its own dedicated Hindsight memory bank (`dealpulse-deal-<id>`). As meetings, pricing objections, security reviews, and commitments accumulate, DealPulse retains them in Hindsight, retrieves verified evidence with `recall()`, generates grounded strategy with `reflect()`, and proves side-by-side how historical memory improves recommendations over a stateless baseline.

---

## The Business Problem

B2B sales representatives manage dozens of multi-month opportunities concurrently. Critical context gets fragmented across meeting notes, email threads, security questionnaires, and pricing redlines:

- Earlier budget caps and seat constraints get forgotten before the next proposal.
- Security gatekeepers (SOC 2 Type II, SAML SSO, regional data residency) surface weeks before executive sign-off and derail deals when missed.
- Stateless AI assistants treat meeting five like meeting one, producing generic advice because they have no durable memory of the account.

DealPulse solves this by pairing a relational operational database with isolated, evolving Hindsight memory banks per deal.

---

## Key Features

- **Chat-First Memory Workspace (`/workspace`):** Focused two-column interface pairing **DealPulse Sales Chat** (with 6 quick-action prompts, Ask vs. Log & Retain mode switching, and an inline Before/After Memory Proof drawer) with a live **Hindsight Memory Inspector** that updates immediately after recall, chat, retention, or retry operations.
- **Full Pipeline & Deal Management (`/deals`, `/deals/[id]`):** Manage active opportunities, stages, deal values, stakeholders, next actions, and per-deal Hindsight bank status.
- **Interaction Logger (`/interactions`):** Record structured calls, pricing discussions, security reviews, and email threads. Separates local SQLite persistence from confirmed Hindsight `retain()` synchronization, with explicit failure and retry states.
- **Memory Intelligence Inspector (`/memory`):** Inspect each deal's Hindsight bank ID, last retain/recall timestamps, operation audit logs, entity observations, and run manual `recall()` queries.
- **Before-vs-After Memory Comparison (`/intelligence`):** Side-by-side evaluation comparing an isolated stateless baseline bank (fed only the latest interaction) against the deal's persistent Hindsight bank, plus a signal coverage table showing what the stateless agent missed.
- **Five Memory-Grounded Sales Intelligence Tools (`/intelligence`):**
  1. **Deal Briefing**
  2. **Objection Analysis**
  3. **Follow-up Generator**
  4. **Competitor Intelligence**
  5. **Next Best Action**
- **Activity Timeline & Observability:** Tracks every `bank_verify`, `retain`, `recall`, `reflect`, and `baseline_reflect` operation in SQLite (`memory_operations` and `activity_events`).

---

## Technology Stack

- **Framework:** Next.js 16.5.3 (App Router, Turbopack, React 19.3)
- **Language:** TypeScript (strict mode)
- **Styling & Icons:** Tailwind CSS v4, Lucide React
- **Validation:** Zod v4
- **Persistent App Database:** SQLite via Node.js built-in `node:sqlite` (`DatabaseSync` with WAL mode)
- **Persistent AI Memory:** Official `@vectorize-io/hindsight-client` (`v1.3.2`)
- **Testing:** Vitest (`vitest run`) + live Hindsight smoke/isolation script (`tsx scripts/test-hindsight-live.ts`)

---

## Architecture Overview

```mermaid
flowchart TD
    Rep["Sales Representative (Browser)"]
    UI["Chat-First Workspace (components/workspace/*)"]
    API["Server API Routes (/api/chat, /api/deals, /api/interactions, /api/memory, /api/intelligence)"]
    Services["Server Services & Orchestration (lib/server/services/*, lib/server/orchestration/*)"]
    LLM["Server LLM Provider Abstraction (lib/server/llm/*)"]
    DB[("SQLite Repositories (lib/server/db/sqlite.ts, lib/server/repositories/*)")]
    HS["Server-Only Hindsight Layer (lib/server/hindsight/*)"]
    Cloud["Hindsight Cloud API"]
    DealBank[("Per-Deal Bank: dealpulse-deal-<id>")]
    BaselineBank[("Ephemeral Baseline Bank: dealpulse-baseline-<uuid>")]

    Rep --> UI
    UI --> API
    API --> Services
    Services --> DB
    Services --> LLM
    Services --> HS
    LLM --> HS
    HS --> Cloud
    Cloud --> DealBank
    Cloud --> BaselineBank
    DealBank --> HS
    BaselineBank --> HS
    HS --> DB
    Services --> UI
```

---

## Application Database vs. Hindsight Responsibilities

| Layer | Responsibility |
|---|---|
| **SQLite (`lib/server/db/sqlite.ts`)** | Deal records, stages, values, stakeholders, interaction metadata, chat message history (`chat_messages`), memory bank ID mappings (`hindsight_bank_id`), `memory_sync_status`, `memory_operations` audit logs, `recommendations` history, and `activity_events`. |
| **Hindsight (`lib/server/hindsight/*`)** | Persistent semantic memory (`retain()`), multi-strategy retrieval (`recall()`), entity observation synthesis, and memory-grounded generation (`reflect()`). |

---

## Hindsight Memory Architecture & Isolation

### 1. Server-Only Initialization (`lib/server/config/env.ts`, `lib/server/hindsight/client.ts`)
- Environment variables are validated centrally with Zod inside `lib/server/config/env.ts` (`import "server-only"`).
- `HindsightClient` is instantiated lazily once on the server using `HINDSIGHT_API_URL` and `HINDSIGHT_API_KEY`.
- Client components (`components/**`) never import `lib/server/*`, `@vectorize-io/hindsight-client`, `node:sqlite`, or `process.env`.
- `lib/server/hindsight/errors.ts` redacts any credential patterns before returning error details to the UI.

### 2. Per-Deal Memory Bank Isolation (`lib/server/hindsight/banks.ts`)
- Every deal maps deterministically to a unique bank: `dealpulse-deal-<id>`.
- `ensureDealBank()` verifies bank existence via `getBankConfig(bankId)` before creating it with `createBank(bankId, { reflectMission, retainMission, enableObservations: true })`.
- `retainInteractionMemory()` and `recallDealMemories()` always resolve the bank ID from SQLite on the server—never trusting client-supplied bank IDs.

### 3. Retain Workflow (`lib/server/hindsight/retain.ts`)
1. Validates the request with Zod (`lib/server/validation/schemas.ts`).
2. Persists the interaction in SQLite with `memory_sync_status = 'unsynced'`.
3. Formats structured interaction fields (notes, objections, pricing constraints, competitors, stakeholders, commitments, outcome, next action).
4. Calls `client.retain(bankId, content, { documentId, operationId, updateMode: "replace", metadata, tags })`.
5. Only marks `memory_sync_status = 'synced'` when Hindsight confirms `result.success === true`. Failures transition the interaction to `failed` or `retry_required` and preserve user input for safe retry via `POST /api/interactions/[id]/retry`.

### 4. Recall, Chat & Reflect Workflows (`lib/server/services/chat.service.ts`, `lib/server/llm/provider.ts`)
- `POST /api/chat` distinguishes user questions from interaction logging: questions execute `recall()` + `SalesIntelligenceProvider.generate()` (defaulting to `HindsightReflectProvider`, with optional `ExternalOpenAICompatibleProvider` fallback when `LLM_API_KEY` is set) without retaining questions as deal facts.
- `recallDealMemories()` calls `client.recall(bankId, query, { budget, maxTokens, includeEntities: true, includeSourceFacts: true })` and logs latency, result count, and operation status.
- `reflectWithDealMemory()` calls `client.reflect(bankId, query, { context, budget, includeFacts: true })` and preserves `based_on.memories` citations.

### 5. Before-vs-After Methodology (`lib/server/orchestration/dealpulse-agent.ts`)
- **Left (Without Memory):** Provisions a fresh ephemeral bank (`dealpulse-baseline-<id>-<uuid>`), executes `client.reflect()` with **only** the single selected interaction in `context`, and deletes the ephemeral bank in a `finally` block.
- **Right (With Hindsight Memory):** Executes `client.recall()` and `client.reflect()` against the persistent `dealpulse-deal-<id>` bank containing all previously retained interactions.
- Both paths use the exact same `reflect()` engine and query structure for an apples-to-apples comparison.

---

## Environment Configuration

Copy `.env.example` to `.env.local` and supply your Hindsight Cloud API key:

```bash
cp .env.example .env.local
```

```env
HINDSIGHT_API_URL=https://api.hindsight.vectorize.io
HINDSIGHT_API_KEY=

DATABASE_URL=./data/dealpulse.db
```

> **Security:** Never commit `.env.local`, print `HINDSIGHT_API_KEY`, or expose credentials via `NEXT_PUBLIC_*` variables.

---

## Local Setup, Seeding & Testing

### 1. Install dependencies
```bash
npm install
```

### 2. Seed illustrative demo deals
The SQLite schema is initialized automatically on first access (`lib/database/db.ts`). Run the repeatable seed script:
```bash
npm run seed
```
This creates three illustrative B2B deals (marked `Illustrative` in the UI):
1. **Helios Grid Analytics** (`deal-helios-grid`) — Primary acceptance scenario with 3 interactions:
   - *Interaction 1 (Pricing):* Rejected $225k/yr package; hard $165k/yr board cap; requested 40-seat phased tier.
   - *Interaction 2 (Security & Competitors):* Evaluating Snowflake Cortex & Databricks LakehouseIQ; CISO Arjun Mehta requires SOC 2 Type II, Okta SAML SSO, and EU/India residency.
   - *Interaction 3 (Revised Proposal):* Short email requesting a revised proposal for Thursday's Q1 executive committee.
2. **Vanguard BioLabs** (`deal-vanguard-biolabs`) — Clinical trial informatics deal with HIPAA BAA & Veeva Vault constraints.
3. **Northstar Freight Systems** (`deal-northstar-freight`) — Fleet telemetry pilot with `<120ms` webhook SLA & Q2 IT freeze.

If `HINDSIGHT_API_KEY` is configured in `.env.local`, `npm run seed` also retains all 6 sample interactions into their isolated Hindsight banks. If unconfigured, interactions remain honestly labeled `Not Retained` until synced.

### 3. Run the application
```bash
npm run dev
```
Open `http://localhost:3000`.

### 4. Run automated checks
```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

### 5. Run the live Hindsight smoke & cross-deal isolation test
Requires `HINDSIGHT_API_KEY` in `.env.local` or shell environment:
```bash
npm run test:live
```
`scripts/test-hindsight-live.ts` creates two isolated test banks (`bankA` and `bankB`), retains a unique synthetic fact into `bankA`, polls `recall()` until retrievable, verifies `bankB` returns zero facts from `bankA`, verifies `reflect()`, and cleans up both test banks.

---

## Band Desktop Usage

See [`submission/BAND_DESKTOP_CHECKLIST.md`](submission/BAND_DESKTOP_CHECKLIST.md) for verified local daemon/CLI diagnostics and per-member completion tracking.

---

## Known Limitations

- **Hosted SQLite Persistence:** Local SQLite (`./data/dealpulse.db`) is durable across local restarts and ideal for local/VPS execution, but ephemeral serverless deployments (without a persistent volume) do not preserve local filesystem writes across cold restarts.
- **Live Hindsight Credential Requirement:** When `HINDSIGHT_API_KEY` is absent, DealPulse intentionally refuses to fabricate memories or mock `reflect()` answers; live retention, recall, and before/after comparisons require valid Hindsight Cloud credentials (and a configured LLM provider on the Hindsight account for `reflect()`).
