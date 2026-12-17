# Screen Recording Shot List (1080p Minimum)

## Pre-Recording Preparation
1. Set display resolution to **1920×1080** (1080p) or record a 1920×1080 browser + editor window.
2. Close unrelated browser tabs, Slack/mail notifications, and system popups.
3. Increase VS Code / terminal font size to at least `15px–16px` so code and CLI output are readable on mobile.
4. Ensure `.env.local` has a valid `HINDSIGHT_API_KEY`, run `npm run seed`, and start the app cleanly with `npm run dev` (or `npm run build && npm run start`).
5. **Security check:** Never open `.env.local` on screen during recording!

## Shot List

| # | Time | Screen / File / Route | Action to Perform |
|---|---|---|---|
| 1 | 0:00 – 0:15 | `http://localhost:3000/` | Show landing page hero and Live Comparison Preview card. |
| 2 | 0:15 – 0:30 | `http://localhost:3000/workspace` | Click **Open Deal Workspace**; pan across 4 KPI metrics & 3 deals table. |
| 3 | 0:30 – 1:00 | `http://localhost:3000/deals/deal-helios-grid` | Scroll through Interactions 1, 2, and 3; highlight Objections & Competitors strips. |
| 4 | 1:00 – 1:25 | Editor (`lib/hindsight/banks.ts`, `lib/hindsight/retain.ts`) + Terminal | Briefly show `ensureDealBank()` & `retainInteractionMemory()`, then run `npm run test:live`. |
| 5 | 1:25 – 1:55 | `http://localhost:3000/interactions?dealId=deal-helios-grid` | Submit a new interaction note and highlight the two-stage SQLite + Hindsight confirmation banner. |
| 6 | 1:55 – 2:20 | `http://localhost:3000/memory?dealId=deal-helios-grid` | Click *"What has this prospect objected to so far?"*, inspect returned snippets & Audit Log table. |
| 7 | 2:20 – 2:50 | `http://localhost:3000/intelligence?dealId=deal-helios-grid` | Run **Before / After Comparison**; compare Left (Stateless) vs Right (With Hindsight) + Signal Matrix. |
| 8 | 2:50 – 3:05 | `http://localhost:3000/intelligence` (Tabs) | Switch to **Follow-up Generator** or **Objection Analysis** and trigger live generation. |
| 9 | 3:05 – 3:30 | `http://localhost:3000/workspace` | Wrap up on Overview dashboard showing updated retained count and memory operation logs. |

## Publishing Checklist
- [ ] Review full 1080p recording for audio clarity and confirm no secrets appeared on screen.
- [ ] Confirm live Hindsight `retain()`, `recall()`, and `reflect()` are shown running genuinely.
- [ ] Generate 16:9 YouTube thumbnail in Google Nano Banana (`submission/video/thumbnail-prompt.md`) using a real team photograph.
- [ ] Upload to YouTube as a **Public** video (do not submit only a Google Drive link).
- [ ] Verify the public YouTube URL in an incognito browser window.
