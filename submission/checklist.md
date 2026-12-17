# DealPulse Final Submission Checklist

## 1. Product & Functionality
- [x] Landing page (`app/page.tsx`) renders editorial overview and links to workspace
- [x] Overview dashboard (`app/workspace/page.tsx`) computes real metrics from SQLite
- [x] Deal creation, search, filter, and detail workspace (`app/deals/page.tsx`, `app/deals/[id]/page.tsx`)
- [x] Stakeholder management (`app/api/deals/[id]/stakeholders/route.ts`)
- [x] Interaction logger (`app/interactions/page.tsx`) separates SQLite save from Hindsight retention
- [x] Memory Intelligence Inspector (`app/memory/page.tsx`) with manual `recall()` and operation audit table
- [x] Before-vs-After comparison & 5 Sales Intelligence tools (`app/intelligence/page.tsx`)
- [x] Activity timeline and SQLite persistence across restarts (`./data/dealpulse.db`)

## 2. Hindsight Integration & Live Verification
- [x] Official `@vectorize-io/hindsight-client` (`1.3.2`) initialized server-side only (`lib/hindsight/client.ts`)
- [x] Per-deal isolated banks (`dealpulse-deal-<id>`) verified via `getBankConfig()` / `createBank()`
- [x] `retain()`, `recall()`, `reflect()`, error classification, and safe retry implemented
- [x] Ephemeral isolated baseline bank used for stateless side of Before/After comparison
- [x] **Verified:** `HINDSIGHT_API_KEY` configured in `.env.local` (git-ignored)
- [x] **Verified:** `npm run test:live` exited `0` (API `v1.3.0`, `retain`, `recall`, cross-deal isolation `0` leaks, `reflect`)
- [x] **Verified:** `npm run seed` retained all 6 sample interactions across 3 isolated banks (`retainedCount: 6, failedCount: 0`)
- [x] **Verified:** Captured live screenshots in `submission/content/assets/` showing live Sales Chat, Memory Recall (`32` snippets / `19` entities), and Before/After `reflect()` comparison (`32` citations)

## 3. Technical Quality Checks
- [x] TypeScript (`npx tsc --noEmit`) passes with 0 errors
- [x] Unit & API integration tests (`npm test`) pass (7/7 tests)
- [x] ESLint (`npm run lint`) passes with 0 errors/warnings
- [x] Production build (`npm run build`) succeeds
- [x] Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`375×812`) Playwright checks pass with 0 console errors and 0 horizontal overflow
- [x] `.gitignore` excludes `.env*` (except `.env.example`) and local `data/*.db`

## 4. Band Desktop Requirement
- [x] Band Desktop `v0.6.3` daemon running & signed in (`@mohithreddyjee`)
- [ ] **Manual User Action:** Attach a coding provider (`band provider install` / `band plugin install`), run a DealPulse review in a Band room, and update `submission/BAND_DESKTOP_CHECKLIST.md`

## 5. Content & Publishing Deliverables (Per Member + Team Video)
- [x] 20 article title ideas (`submission/content/article-title-ideas.md`) — all include "Hindsight", <= 10 words, no hackathon mention
- [x] Technical article draft (`submission/content/article.md`) — 1,200–1,500 words, real code snippets, no hackathon mention
- [x] LinkedIn post draft (`submission/content/linkedin-post.md`) — under 800 chars, no hackathon mention
- [x] LinkedIn comment plan (`submission/content/linkedin-comments.md`)
- [x] Reddit sharing instructions (`submission/content/reddit-sharing.md`)
- [x] Team demo video script, shot list, 5 titles, YouTube description, and Nano Banana thumbnail prompt (`submission/video/*`)
- [ ] **Manual User Action:** Publish article publicly (Medium / Dev.to / Hashnode / Substack / LinkedIn Articles) and tag `Code.in`
- [ ] **Manual User Action:** Share article as a link post on Reddit
- [ ] **Manual User Action:** Publish LinkedIn post with GitHub URL, then add article URL as comment 1 and Hindsight GitHub URL as comment 2
- [ ] **Manual User Action:** Record 2–5 min 1080p demo video, generate 16:9 thumbnail in Google Nano Banana with real team photo, upload publicly to YouTube
