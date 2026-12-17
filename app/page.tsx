import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Database,
  GitCompare,
  Lock,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { DealPulseWordmark } from "@/components/layout/wordmark";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F2] text-[#171916]">
      <header className="border-b border-[#DDE0D7] bg-[#F7F7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <DealPulseWordmark href="/" />
          <nav aria-label="Landing Navigation" className="flex items-center gap-4 sm:gap-6">
            <Link
              href="/intelligence"
              className="hidden sm:inline-block text-sm text-[#595F56] hover:text-[#171916] transition-colors"
            >
              Before / After Demo
            </Link>
            <Link
              href="/memory"
              className="hidden sm:inline-block text-sm text-[#595F56] hover:text-[#171916] transition-colors"
            >
              Memory Inspector
            </Link>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 border border-[#171916] bg-[#C7F36B] px-4 py-2 text-sm font-semibold text-[#171916] rounded-xs hover:bg-[#b8e858] transition-colors"
            >
              <span>Enter Workspace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero */}
        <section className="border-b border-[#DDE0D7]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 border border-[#DDE0D7] bg-[#EAECE5] px-3 py-1 rounded-xs">
                <span className="h-2 w-2 rounded-full bg-[#237A52]" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider text-[#171916]">
                  Persistent B2B Deal Memory • Powered by Hindsight
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.06] tracking-tight text-[#171916] font-semibold">
                Every deal has a memory.{" "}
                <span className="font-[family-name:var(--font-instrument-serif)] italic font-normal">
                  Every conversation moves it forward.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#595F56] max-w-2xl leading-relaxed">
                Sales reps juggle dozens of active opportunities across calls, security
                reviews, and procurement threads. Stateless AI assistants treat meeting
                number five like meeting number one. DealPulse gives every opportunity an
                isolated Hindsight memory bank that retains objections, budget ceilings,
                competitors, and commitments—and proves how recommendations sharpen over
                time.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-2 border border-[#171916] bg-[#C7F36B] px-5 py-3 text-sm font-semibold text-[#171916] rounded-xs hover:bg-[#b8e858] transition-colors"
                >
                  <span>Open Deal Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/intelligence"
                  className="inline-flex items-center gap-2 border border-[#171916] bg-white px-5 py-3 text-sm font-semibold text-[#171916] rounded-xs hover:bg-[#EAECE5] transition-colors"
                >
                  <GitCompare className="h-4 w-4" aria-hidden="true" />
                  <span>Inspect Before vs. After Memory</span>
                </Link>
              </div>

              <dl className="pt-6 border-t border-[#DDE0D7] grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <dt className="font-mono text-xs uppercase tracking-wider text-[#595F56]">
                    Isolation Model
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#171916]">
                    1 dedicated Hindsight bank per deal
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-xs uppercase tracking-wider text-[#595F56]">
                    Memory Pipeline
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#171916]">
                    Retain → Recall → Grounded Reflect
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-xs uppercase tracking-wider text-[#595F56]">
                    Observability
                  </dt>
                  <dd className="mt-1 text-sm font-medium text-[#171916]">
                    Full operation logs &amp; evidence citations
                  </dd>
                </div>
              </dl>
            </div>

            {/* Product Preview Panel */}
            <div className="lg:col-span-5 border border-[#171916] bg-white rounded-xs">
              <div className="border-b border-[#DDE0D7] bg-[#EAECE5] px-4 py-2.5 flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-[#171916]">
                  LIVE COMPARISON PREVIEW • HELIOS GRID ANALYTICS
                </span>
                <span className="font-mono text-[11px] border border-[#DDE0D7] bg-[#F7F7F2] px-2 py-0.5 rounded-xs">
                  Illustrative
                </span>
              </div>

              <div className="p-4 space-y-4">
                <div className="border border-[#DDE0D7] bg-[#F7F7F2] p-3 rounded-xs">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[#595F56]">
                    Interaction 3 (Current Prompt Only)
                  </p>
                  <p className="mt-1 text-sm text-[#171916]">
                    &ldquo;We secured a slot at Thursday&apos;s Q1 executive committee.
                    Can you send the revised proposal and next steps?&rdquo;
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="border border-[#C34B43]/35 bg-[#C34B43]/5 p-3 rounded-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A13730]">
                        Without Memory (Stateless)
                      </span>
                      <ShieldAlert className="h-3.5 w-3.5 text-[#A13730]" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 text-xs text-[#171916] leading-relaxed">
                      Suggests sending standard enterprise pricing deck and scheduling a
                      generic intro call. Misses the $165k board cap, 40-seat request,
                      Snowflake Cortex bake-off, and CISO&apos;s SOC 2 Type II gate.
                    </p>
                  </div>

                  <div className="border border-[#237A52]/40 bg-[#C7F36B]/20 p-3 rounded-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1D6644]">
                        With Hindsight Memory
                      </span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1D6644]" aria-hidden="true" />
                    </div>
                    <p className="mt-1.5 text-xs text-[#171916] leading-relaxed">
                      Recalls the strict <strong>$165,000/yr cap</strong> &amp; 40-seat
                      phased schedule, attaches <strong>SOC 2 Type II + SAML SSO</strong>{" "}
                      for CISO Arjun Mehta, provisions the promised sandbox, and frames
                      deployment speed against <strong>Snowflake Cortex</strong> &amp;{" "}
                      <strong>Databricks LakehouseIQ</strong>.
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#DDE0D7] pt-3 flex items-center justify-between text-xs text-[#595F56] font-mono">
                  <span>Bank: dealpulse-deal-helios-grid</span>
                  <Link href="/intelligence?dealId=deal-helios-grid" className="underline text-[#171916] font-semibold">
                    Run live →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Architecture Flow */}
        <section className="border-b border-[#DDE0D7] bg-[#EAECE5]/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
            <div className="max-w-2xl mb-8">
              <p className="font-mono text-xs uppercase tracking-wider text-[#595F56]">
                System Architecture
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">
                Persistent deal memory separated cleanly from CRM state
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <article className="border border-[#DDE0D7] bg-[#F7F7F2] p-5 rounded-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-wider text-[#595F56]">
                    01 / Retain
                  </span>
                  <Database className="h-4 w-4 text-[#171916]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-base font-semibold">
                  Capture structured interaction context
                </h3>
                <p className="mt-2 text-sm text-[#595F56] leading-relaxed">
                  Every meeting note, pricing constraint, objection, competitor mention,
                  and rep commitment is saved to SQLite and retained in that deal&apos;s
                  isolated Hindsight bank with operation-level status tracking.
                </p>
              </article>

              <article className="border border-[#DDE0D7] bg-[#F7F7F2] p-5 rounded-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-wider text-[#595F56]">
                    02 / Recall
                  </span>
                  <Brain className="h-4 w-4 text-[#171916]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-base font-semibold">
                  Retrieve verifiable deal evidence
                </h3>
                <p className="mt-2 text-sm text-[#595F56] leading-relaxed">
                  Before any briefing or proposal, DealPulse queries Hindsight{" "}
                  <code className="font-mono text-xs bg-[#EAECE5] px-1">recall()</code>{" "}
                  strictly scoped to the selected deal bank—never leaking context across
                  accounts.
                </p>
              </article>

              <article className="border border-[#DDE0D7] bg-[#F7F7F2] p-5 rounded-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-wider text-[#595F56]">
                    03 / Reflect
                  </span>
                  <Sparkles className="h-4 w-4 text-[#171916]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 text-base font-semibold">
                  Prove memory changes the decision
                </h3>
                <p className="mt-2 text-sm text-[#595F56] leading-relaxed">
                  Run side-by-side <code className="font-mono text-xs bg-[#EAECE5] px-1">reflect()</code>{" "}
                  comparisons against an isolated stateless baseline, plus five memory-grounded
                  sales intelligence workflows.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Footer CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#595F56]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Server-side Hindsight SDK • Per-deal bank isolation • Zero client key exposure</span>
            </div>
            <p className="mt-1 text-lg font-semibold">
              Inspect the live workspace, seed the three sample deals, and test memory recall.
            </p>
          </div>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-2 border border-[#171916] bg-[#171916] text-[#F7F7F2] px-5 py-3 text-sm font-semibold rounded-xs hover:bg-[#2c302a] transition-colors whitespace-nowrap"
          >
            <span>Launch DealPulse</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </main>
    </div>
  );
}
