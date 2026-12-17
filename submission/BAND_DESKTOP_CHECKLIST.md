# Band Desktop Verification & Team Checklist

Official setup references:
- Product: https://www.band.ai/
- Overview: https://docs.band.ai/band-desktop
- Install guide: https://docs.band.ai/band-desktop/install

---

## Observed Local Environment Status (Verified via CLI)

Verified on macOS workspace `/Users/buthukurimohithreddy/hack_with_hyderabad`:

| Check | Command | Observed Result |
|---|---|---|
| Band CLI binary | `which band` | Installed at `/Users/buthukurimohithreddy/.local/bin/band` (`v0.6.3`) |
| Band Daemon | `band daemon status` | `daemon running (v0.6.3)` |
| Band Account | `band whoami` | Signed in as `MOHITH REDDY BUTHUKURI @mohithreddyjee <mohithreddyjee@gmail.com>` |
| Band Diagnostics | `band doctor` | `[ok] daemon reachable (v0.6.3)`, `[ok] 1 account(s) default → https://app.band.ai`, `[ok] deployment app.band.ai` |
| Band Preflight | `band preflight` | Band `0.6.3`, daemon & account OK; `[FAIL] Claude Code integration: not installed` |
| ACP Providers | `band provider list` | All ACP coding providers (`antigravity-acp`, `claude-acp`, `codex-acp`, etc.) show `Not installed` |
| Band Rooms | `band room list` | `(no rooms)` |

---

## Action Needed to Complete Coding-Agent Room Collaboration

Because no ACP coding provider or Claude Code plugin is currently attached to Band Desktop on this machine, live room-based agent delegation has **not** been fabricated or marked complete.

To complete the Band Desktop requirement before final submission:

1. Open **Band Desktop** on macOS and confirm you are signed in as `@mohithreddyjee`.
2. Connect a coding provider/agent:
   - For Google Antigravity ACP: `band provider install antigravity-acp` (or install your preferred provider from `band provider list`), or
   - For Claude Code: `band plugin install` and `band onboard --json`.
3. Create a project room named **DealPulse** in Band Desktop.
4. Delegate a concrete review task (e.g., reviewing `lib/hindsight/retain.ts` and `lib/agent/orchestrator.ts` for memory isolation and retry safety) and save the resulting room link or exported notes in `submission/assets/`.

---

## Per-Team-Member Checklist

> Only mark items `[x]` once personally verified with evidence.

### Member 1: Mohith Reddy Buthukuri (`@mohithreddyjee`)
- [x] Downloaded Band Desktop (`v0.6.3` CLI/daemon present)
- [x] Installed Band Desktop (`/Users/buthukurimohithreddy/.local/bin/band`)
- [x] Signed in (`MOHITH REDDY BUTHUKURI @mohithreddyjee <mohithreddyjee@gmail.com>`)
- [ ] Coding agent connected (`band preflight` / `band provider list` pending provider install)
- [ ] Successfully used in DealPulse project room for architectural/QA review
- Evidence location: *(Attach Band room URL or screenshot in `submission/assets/` once completed)*

### Additional Team Members (Template — Fill if Team Size > 1)
- **Member 2 Name:** `[FILL_MEMBER_NAME]`
  - [ ] Downloaded
  - [ ] Installed
  - [ ] Signed in
  - [ ] Coding agent connected
  - [ ] Successfully used
  - Evidence location: `[FILL_EVIDENCE_PATH_OR_LINK]`
