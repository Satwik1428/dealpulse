# Reddit Article Sharing Guide

## Recommended Subreddits (Pick One)
- https://reddit.com/r/llmdevs (Recommended — high signal for engineering write-ups)
- https://reddit.com/r/aiagents
- https://reddit.com/r/aimemory
- https://reddit.com/r/sideproject

## Post Type
- Submit as a **Link Post** pointing directly to your published public article URL (Medium / Dev.to / Hashnode / Substack).
- Follow the chosen subreddit's self-promotion and formatting rules.
- Do not mention any hackathon or competition.

## Suggested Title
`I gave every B2B sales deal an isolated Hindsight memory bank (Next.js + TypeScript + SQLite)`

## Suggested First Comment / Context Note (Optional if allowed by subreddit)
```text
I wrote up the architecture behind DealPulse, a B2B sales workspace where each opportunity gets an isolated Hindsight memory bank (`dealpulse-deal-<id>`) instead of a shared vector store.

Key implementation notes covered in the post:
- Separating relational CRM state (SQLite) from semantic memory (`retain()`, `recall()`, `reflect()`).
- Ensuring local interaction saves never masquerade as confirmed memory retentions when API calls fail.
- Benchmarking memory-grounded recommendations against an isolated ephemeral stateless bank using the same `reflect()` engine.

Happy to answer questions on per-entity bank isolation or failure/retry handling.
```
