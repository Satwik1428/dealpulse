# DealPulse Demo Video Script (Target: ~3 minutes 30 seconds)

**Speaker:** Mohith Reddy Buthukuri (or designated team presenter)  
**Format:** 1080p screen recording + voiceover (optional webcam picture-in-picture)

---

## Segment 1 — Introduction (0:00 – 0:30)
**[Screen Cue]:** Open DealPulse landing page (`http://localhost:3000`) showing the headline *"Every deal has a memory. Every conversation moves it forward."* and then click **Open Deal Workspace** to land on `/workspace`.

**Narration:**
> "Hi, I'm Mohith. I built **DealPulse**, a persistent-memory B2B sales intelligence workspace powered by Hindsight.
>
> Sales reps juggle dozens of active deals over months, and critical details—budget caps, security requirements, competitor mentions, and promises made on earlier calls—get buried across notes. Stateless AI assistants treat meeting five like meeting one. DealPulse gives every deal its own isolated Hindsight memory bank so every conversation actually moves the deal forward."

---

## Segment 2 — The Problem Without Memory (0:30 – 1:00)
**[Screen Cue]:** Open `/deals/deal-helios-grid` (Helios Grid Analytics). Scroll briefly through the 3 interactions: Interaction 1 (Pricing Call: $165k cap), Interaction 2 (Security Review: Snowflake Cortex & Databricks LakehouseIQ, CISO Arjun Mehta's SOC 2 Type II & SAML SSO gate), and Interaction 3 (a short email asking for a revised proposal before Thursday's executive committee).

**Narration:**
> "Look at this enterprise deal—Helios Grid Analytics. Two weeks ago, Procurement rejected our $225,000 tier because their board capped annual spend at $165,000 and asked for a 40-seat phased rollout. Last week, their CISO Arjun Mehta told us legal won't even open redlines without SOC 2 Type II, SAML SSO, and EU/India data residency—and they're actively comparing Snowflake Cortex and Databricks LakehouseIQ.
>
> Today, our champion Priya sends a two-line email asking for the revised proposal before Thursday's executive committee. If you hand just that email to a stateless assistant, it forgets the budget cap, misses the CISO gate, and gives generic pricing advice."

---

## Segment 3 — Live Demo: Retain, Recall & Before/After (1:00 – 3:00)
**[Screen Cue 1 — Code & Bank Isolation (1:00 – 1:25)]:** Switch briefly to your editor showing `lib/hindsight/banks.ts` (`ensureDealBank`) and `lib/hindsight/retain.ts` (`retainInteractionMemory`), then run `npm run test:live` in terminal showing live `retain()`, `recall()`, cross-deal bank isolation, and `reflect()` passing.

**Narration:**
> "Under the hood, we keep operational CRM data in SQLite and semantic memory in Hindsight via `@vectorize-io/hindsight-client`. In `lib/hindsight/banks.ts`, every deal gets its own dedicated bank—`dealpulse-deal-helios-grid`—verified on the server so accounts can never leak context across deals.
>
> When I run `npm run test:live`, you can see our smoke test retaining a synthetic fact into Bank A, recalling it, and confirming Bank B returns zero leaked facts."

**[Screen Cue 2 — Interaction Logger & Retain (1:25 – 1:55)]:** Open `/interactions` in the browser. Fill in a quick follow-up note for Helios Grid Analytics (e.g., *"Priya confirmed Thursday's committee starts at 10 AM IST and asked for an explicit Snowflake Cortex deployment timeline comparison."*). Click **Save & Retain Interaction**. Point out the explicit two-step confirmation banner (`1. Application Database: Saved • 2. Hindsight Memory: Retained in dealpulse-deal-helios-grid`).

**Narration:**
> "In the Interaction Logger at `/interactions`, saving to SQLite and retaining to Hindsight are tracked separately. We never mark an interaction as retained unless `client.retain()` confirms success—and if the network fails, the form preserves your notes and lets you retry idempotently via `/api/interactions/[id]/retry`."

**[Screen Cue 3 — Memory Inspector & Recall (1:55 – 2:20)]:** Open `/memory?dealId=deal-helios-grid`. Click the preset button *"What has this prospect objected to so far?"* and show the live recalled snippets, document IDs, and the **Memory Operations Audit Log** table at the bottom.

**Narration:**
> "In the Memory Intelligence Inspector at `/memory`, we can query `dealpulse-deal-helios-grid` directly via `/api/memory/recall`. Hindsight returns the exact pricing objections, security requirements, and competitor facts along with source document IDs and full operation latency logs."

**[Screen Cue 4 — Before vs. After & Intelligence Tools (2:20 – 3:00)]:** Open `/intelligence?dealId=deal-helios-grid`. Click **Run Live Before / After Comparison**. Show the **Left — Without Memory** panel versus **Right — With Hindsight Memory**, scroll to the **Historical Signal Coverage** table showing what Stateless missed, then click the **Objection Analysis** or **Follow-up Generator** tab and run it.

**Narration:**
> "Now here's the real proof on `/intelligence`. Both columns use the exact same Hindsight `reflect()` engine via `/api/intelligence/compare`. On the left, an ephemeral empty bank sees only today's email—and gives generic proposal advice. On the right, the persistent deal bank recalls the $165,000 cap, the 40-seat phased request, CISO Arjun's SOC 2 Type II gate, and the Snowflake Cortex rivalry—and builds a concrete plan to clear Thursday's executive committee. We also wired the same recall-then-reflect pipeline into five sales intelligence tools like Objection Analysis and Follow-up Generator."

---

## Segment 4 — Key Takeaway (3:00 – 3:30)
**[Screen Cue]:** Return to `/workspace` overview showing all 3 deals and the `Retained Memories` counter.

**Narration:**
> "One thing that surprised me while building DealPulse is how much engineering discipline goes into making agent memory trustworthy: separating local database writes from confirmed `retain()` operations, isolating one memory bank per customer deal, and benchmarking against an isolated stateless baseline using the same reflection engine.
>
> Check out the DealPulse repo linked below, and take a look at Hindsight if you're building agents that need to remember across weeks of real work. Thanks for watching."
