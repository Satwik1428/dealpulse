# Article Review Checklist

## Compliance Checklist
- [x] Title mentions `Hindsight` and is 10 words or fewer (`I gave every B2B deal an isolated Hindsight memory bank` — 10 words)
- [x] Word count verified within 1,200–1,500 words (checked via `wc -w`)
- [x] Zero mentions of "hackathon" in title, body, or headings
- [x] Opens with concrete engineering hook and real B2B sales problem
- [x] Explains DealPulse architecture and separation of SQLite state vs Hindsight memory
- [x] Includes 3 real code snippets from `lib/hindsight/banks.ts`, `lib/hindsight/retain.ts`, and `lib/agent/orchestrator.ts`
- [x] Includes concrete before/after scenario (Helios Grid Analytics)
- [x] Includes natural markdown links to:
  - `https://github.com/vectorize-io/hindsight`
  - `https://hindsight.vectorize.io/`
  - `https://vectorize.io/what-is-agent-memory`
- [x] Includes honest lessons learned and SQLite deployment limitation

## Visual Assets Captured in `submission/content/assets/`
- [x] `dashboard-workspace.png` — Main DealPulse Overview dashboard
- [x] `deal-detail-helios.png` — Helios Grid Analytics detail workspace
- [x] `interaction-logger.png` — Interaction logger with SQLite vs Hindsight status separation
- [x] `before-after-intelligence.png` — Before-vs-After comparison & 5 Sales Intelligence tools
- [x] `memory-inspector.png` — Memory Intelligence Inspector

## Manual Pre-Publish Steps
1. Configure `HINDSIGHT_API_KEY` in `.env.local`, run `npm run seed`, and capture updated screenshots showing live Hindsight `retain()`, `recall()`, and side-by-side `reflect()` output populated in `before-after-intelligence.png` and `memory-inspector.png`.
2. Add an optional architecture diagram export (from the Mermaid diagram in `README.md`) or team photo if desired.
3. Publish on Medium / Dev.to / Hashnode / Substack / LinkedIn Articles (public, linkable URL) and tag **Code.in** where supported.
4. Record the live article URL for LinkedIn Comment #1 and Reddit link sharing.
