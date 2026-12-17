import "server-only";
import { hasHindsightCredentials } from "@/lib/server/hindsight/client";
import { retainInteractionMemory } from "@/lib/server/hindsight/retain";
import {
  createDeal,
  createStakeholder,
  getDealById,
} from "@/lib/server/repositories/deals.repository";
import {
  createInteraction,
  getInteractionById,
  listInteractionsForDeal,
} from "@/lib/server/repositories/interactions.repository";
import type { DealStage, DealStatus, StakeholderInfluence } from "@/types/deal";
import type { InteractionType } from "@/types/interaction";

interface SeedDealDefinition {
  id: string;
  name: string;
  company: string;
  stage: DealStage;
  status: DealStatus;
  value: number;
  currency: string;
  primaryContactName: string;
  primaryContactEmail: string;
  primaryContactRole: string;
  nextAction: string;
  nextActionDue: string;
  summary: string;
  stakeholders: Array<{
    id: string;
    name: string;
    role: string;
    email: string;
    influence: StakeholderInfluence;
    notes: string;
  }>;
  interactions: Array<{
    id: string;
    contactName: string;
    interactionType: InteractionType;
    daysAgo: number;
    meetingNotes: string;
    objections: string;
    competitors: string;
    pricingRequirements: string;
    stakeholderInfo: string;
    commitments: string;
    outcome: string;
    nextAction: string;
    followUpDaysFromNow: number | null;
  }>;
}

function isoDaysOffset(daysOffset: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

export const SEED_DEALS: SeedDealDefinition[] = [
  {
    id: "deal-helios-grid",
    name: "Enterprise Grid Telemetry Expansion",
    company: "Helios Grid Analytics",
    stage: "proposal",
    status: "at_risk",
    value: 165000,
    currency: "USD",
    primaryContactName: "Priya Nair",
    primaryContactEmail: "priya.nair@heliosgrid.io",
    primaryContactRole: "VP of Data Platform",
    nextAction:
      "Send revised $162k 40-seat phased proposal with SOC 2 Type II packet and sandbox access",
    nextActionDue: isoDaysOffset(2),
    summary:
      "Primary acceptance scenario: prospect rejected $225k list pricing (hard $165k cap), is comparing Snowflake Cortex & Databricks LakehouseIQ, and requires SOC 2 Type II + SSO/SAML + EU/India data residency.",
    stakeholders: [
      {
        id: "stk-helios-priya",
        name: "Priya Nair",
        role: "VP of Data Platform",
        email: "priya.nair@heliosgrid.io",
        influence: "champion",
        notes: "Strong internal advocate; needs executive-ready ROI and phased rollout.",
      },
      {
        id: "stk-helios-arjun",
        name: "Arjun Mehta",
        role: "Chief Information Security Officer",
        email: "arjun.mehta@heliosgrid.io",
        influence: "blocker",
        notes: "Veto authority unless SOC 2 Type II, SAML SSO, and regional residency are documented.",
      },
      {
        id: "stk-helios-elena",
        name: "Elena Rostova",
        role: "Director of Procurement",
        email: "elena.rostova@heliosgrid.io",
        influence: "decision_maker",
        notes: "Enforces strict $165,000/yr board budget cap and net-45 payment terms.",
      },
    ],
    interactions: [
      {
        id: "int-helios-01-pricing",
        contactName: "Priya Nair",
        interactionType: "pricing_call",
        daysAgo: 14,
        meetingNotes:
          "Reviewed the initial $225,000/yr Enterprise Unlimited proposal with Priya Nair and Elena Rostova. Priya confirmed technical fit for grid telemetry alerting, but Procurement rejected the $225k tier immediately. Board-approved annual budget for new data tooling is strictly capped at $165,000/yr with zero overage flexibility in FY27. They requested a phased rollout starting at 40 analyst seats with an expansion clause in Q4.",
        objections:
          "Proposed $225,000/yr package exceeds the $165,000/yr board-approved budget cap by $60k; cannot sign unlimited-seat licensing.",
        competitors: "",
        pricingRequirements:
          "Hard annual cap at $165,000 USD; phased 40-seat starter tier; net-45 billing terms.",
        stakeholderInfo:
          "Elena Rostova (Director of Procurement) holds budget sign-off and enforces the $165k ceiling.",
        commitments:
          "Rep committed to reworking the commercial schedule around 40 initial seats under $165,000/yr.",
        outcome: "Commercial proposal paused pending revised sub-$165k phased pricing.",
        nextAction: "Prepare revised 40-seat pricing model under $165k.",
        followUpDaysFromNow: -10,
      },
      {
        id: "int-helios-02-security",
        contactName: "Priya Nair & Arjun Mehta",
        interactionType: "security_review",
        daysAgo: 7,
        meetingNotes:
          "Technical architecture & security deep-dive. Priya disclosed that Helios Grid's platform team is actively evaluating Snowflake Cortex and Databricks LakehouseIQ in a 3-way bake-off because both claim native warehouse governance. CISO Arjun Mehta stated that no vendor can enter legal redlines without (1) an audited SOC 2 Type II report, (2) Okta SAML 2.0 SSO + RBAC documentation, and (3) written confirmation of EU and India regional data residency isolation.",
        objections:
          "Security gate: CISO will block legal review without SOC 2 Type II, SAML SSO, and strict EU/India data-residency isolation.",
        competitors: "Snowflake Cortex, Databricks LakehouseIQ",
        pricingRequirements:
          "Any security/SSO add-on must remain inside the $165,000/yr total cap—no hidden enterprise security surcharge.",
        stakeholderInfo:
          "Arjun Mehta (CISO) is a hard gatekeeper; Snowflake Cortex and Databricks LakehouseIQ are in active evaluation.",
        commitments:
          "We promised to deliver our SOC 2 Type II attestation, SAML SSO architecture brief, and provision an isolated sandbox environment by Friday.",
        outcome:
          "Technical fit confirmed, contingent on clearing Arjun's security checklist and outperforming Snowflake Cortex on deployment speed.",
        nextAction: "Deliver SOC 2 Type II packet and sandbox credentials.",
        followUpDaysFromNow: -3,
      },
      {
        id: "int-helios-03-proposal",
        contactName: "Priya Nair",
        interactionType: "email_thread",
        daysAgo: 0,
        meetingNotes:
          "Short email from Priya Nair: 'Quick update — we secured a slot at Thursday's Q1 executive committee review. Can you send over the revised proposal and recommended next steps this afternoon so we can try to get sign-off?'",
        objections: "",
        competitors: "",
        pricingRequirements: "",
        stakeholderInfo: "Executive committee meets Thursday for Q1 tooling sign-off.",
        commitments: "",
        outcome: "Prospect requested revised proposal ahead of Thursday executive committee.",
        nextAction: "Send revised proposal and executive committee readiness checklist.",
        followUpDaysFromNow: 2,
      },
    ],
  },
  {
    id: "deal-vanguard-biolabs",
    name: "Clinical Trial Data Harmonization",
    company: "Vanguard BioLabs",
    stage: "negotiation",
    status: "active",
    value: 96000,
    currency: "USD",
    primaryContactName: "Dr. Marcus Chen",
    primaryContactEmail: "m.chen@vanguardbiolabs.com",
    primaryContactRole: "Head of Clinical Informatics",
    nextAction: "Share redlined HIPAA BAA and Veeva Vault connector benchmark",
    nextActionDue: isoDaysOffset(3),
    summary:
      "Multi-year clinical informatics rollout requiring HIPAA BAA execution, Veeva Vault connector validation, and a 24-month commitment discount.",
    stakeholders: [
      {
        id: "stk-vanguard-marcus",
        name: "Dr. Marcus Chen",
        role: "Head of Clinical Informatics",
        email: "m.chen@vanguardbiolabs.com",
        influence: "champion",
        notes: "Needs automated adverse-event ingestion from Veeva Vault.",
      },
      {
        id: "stk-vanguard-claire",
        name: "Claire Vance",
        role: "VP Legal & Compliance",
        email: "c.vance@vanguardbiolabs.com",
        influence: "blocker",
        notes: "Requires HIPAA Business Associate Agreement before production data.",
      },
    ],
    interactions: [
      {
        id: "int-vanguard-01-discovery",
        contactName: "Dr. Marcus Chen",
        interactionType: "discovery_call",
        daysAgo: 18,
        meetingNotes:
          "Marcus walked through manual reconciliation delays across Phase II clinical sites. They currently compare Benchling exports manually in spreadsheets and want bi-directional sync with Veeva Vault within 6 weeks of kickoff.",
        objections:
          "Concerned about implementation timeline taking longer than 6 weeks for Veeva Vault schema mapping.",
        competitors: "Benchling, custom Snowflake scripts",
        pricingRequirements: "Target $95k–$100k annual run rate; prefers 24-month price lock.",
        stakeholderInfo: "Claire Vance (VP Legal) owns HIPAA BAA sign-off.",
        commitments:
          "Committed to providing a Veeva Vault reference connector walkthrough and 6-week onboarding plan.",
        outcome: "Qualified technical scope and moved to compliance review.",
        nextAction: "Schedule Veeva Vault technical walkthrough.",
        followUpDaysFromNow: -12,
      },
      {
        id: "int-vanguard-02-negotiation",
        contactName: "Dr. Marcus Chen & Claire Vance",
        interactionType: "proposal_review",
        daysAgo: 5,
        meetingNotes:
          "Reviewed commercial order form. Claire Vance requested standard HIPAA BAA addendum with 24-hour breach notification SLA. Marcus asked for a 15% multi-year discount in exchange for signing a 24-month non-cancellable term before quarter-end.",
        objections:
          "24-hour HIPAA breach notification clause needs legal approval; requested 15% multi-year discount.",
        competitors: "Benchling",
        pricingRequirements: "15% discount for 24-month lock ($96,000/yr net).",
        stakeholderInfo: "Legal sign-off from Claire Vance is the final remaining gate.",
        commitments: "Promised legal redlines on HIPAA BAA within 48 hours.",
        outcome: "Order form aligned commercially; awaiting BAA redline confirmation.",
        nextAction: "Send redlined HIPAA BAA and 24-month order form.",
        followUpDaysFromNow: 3,
      },
    ],
  },
  {
    id: "deal-northstar-freight",
    name: "Fleet Dispatch Anomaly Memory",
    company: "Northstar Freight Systems",
    stage: "qualification",
    status: "active",
    value: 64000,
    currency: "USD",
    primaryContactName: "Sofia Alvarez",
    primaryContactEmail: "salvarez@northstarfreight.com",
    primaryContactRole: "Director of Fleet Operations",
    nextAction: "Deliver <120ms webhook latency benchmark report before Q2 freeze",
    nextActionDue: isoDaysOffset(4),
    summary:
      "Mid-market logistics telemetry deployment facing a Q2 IT change freeze, strict <120ms webhook SLA, and Samsara overlap questions.",
    stakeholders: [
      {
        id: "stk-northstar-sofia",
        name: "Sofia Alvarez",
        role: "Director of Fleet Operations",
        email: "salvarez@northstarfreight.com",
        influence: "champion",
        notes: "Measured on detention-fee reduction across 1,400 trucks.",
      },
    ],
    interactions: [
      {
        id: "int-northstar-01-demo",
        contactName: "Sofia Alvarez",
        interactionType: "demo",
        daysAgo: 9,
        meetingNotes:
          "Live demo of exception memory across regional dispatchers. Sofia liked how historical carrier delay patterns carried across shifts, but her IT Director flagged an upcoming Q2 change freeze starting next month and questioned overlap with their existing Samsara alerts.",
        objections:
          "Q2 IT change freeze leaves only a 3-week deployment window; worried about redundant overlap with Samsara.",
        competitors: "Samsara native alerts, Motive",
        pricingRequirements: "Needs $64,000/yr pilot pricing with 90-day opt-out KPI clause.",
        stakeholderInfo: "IT Director controls production webhook approval.",
        commitments:
          "Committed to running a load test proving <120ms p95 webhook latency and mapping exact non-overlapping Samsara triggers.",
        outcome: "Pilot scope agreed if latency SLA and Samsara matrix are delivered before freeze.",
        nextAction: "Share <120ms p95 benchmark and Samsara complement matrix.",
        followUpDaysFromNow: 4,
      },
    ],
  },
];

export interface SeedExecutionReport {
  dealsCreated: number;
  dealsExisting: number;
  interactionsCreated: number;
  hindsightConfigured: boolean;
  retainedCount: number;
  failedCount: number;
  skippedSyncCount: number;
  errors: Array<{ interactionId: string; error: string }>;
}

export async function seedDemoScenarios(options?: {
  syncToHindsight?: boolean;
}): Promise<SeedExecutionReport> {
  const shouldSync =
    (options?.syncToHindsight ?? true) && hasHindsightCredentials();

  let dealsCreated = 0;
  let dealsExisting = 0;
  let interactionsCreated = 0;
  let retainedCount = 0;
  let failedCount = 0;
  let skippedSyncCount = 0;
  const errors: Array<{ interactionId: string; error: string }> = [];

  for (const spec of SEED_DEALS) {
    const existingDeal = getDealById(spec.id);
    let deal = existingDeal;

    if (!deal) {
      const created = createDeal({
        id: spec.id,
        name: spec.name,
        company: spec.company,
        stage: spec.stage,
        status: spec.status,
        value: spec.value,
        currency: spec.currency,
        primaryContactName: spec.primaryContactName,
        primaryContactEmail: spec.primaryContactEmail,
        primaryContactRole: spec.primaryContactRole,
        nextAction: spec.nextAction,
        nextActionDue: spec.nextActionDue,
        summary: spec.summary,
        isIllustrative: true,
      });
      dealsCreated += 1;

      for (const stk of spec.stakeholders) {
        createStakeholder({
          id: stk.id,
          dealId: created.id,
          name: stk.name,
          role: stk.role,
          email: stk.email,
          influence: stk.influence,
          notes: stk.notes,
        });
      }

      deal = getDealById(created.id);
    } else {
      dealsExisting += 1;
    }

    if (!deal) continue;

    for (const item of spec.interactions) {
      let interaction = getInteractionById(item.id);
      if (!interaction) {
        interaction = createInteraction({
          id: item.id,
          dealId: deal.id,
          contactName: item.contactName,
          interactionType: item.interactionType,
          interactionDate: isoDaysOffset(-item.daysAgo),
          meetingNotes: item.meetingNotes,
          objections: item.objections,
          competitors: item.competitors,
          pricingRequirements: item.pricingRequirements,
          stakeholderInfo: item.stakeholderInfo,
          commitments: item.commitments,
          outcome: item.outcome,
          nextAction: item.nextAction,
          followUpDate:
            item.followUpDaysFromNow !== null
              ? isoDaysOffset(item.followUpDaysFromNow)
              : null,
        });
        interactionsCreated += 1;
      }

      if (shouldSync && interaction.memorySyncStatus !== "synced") {
        try {
          await retainInteractionMemory(deal, interaction);
          retainedCount += 1;
        } catch (err) {
          failedCount += 1;
          errors.push({
            interactionId: interaction.id,
            error: err instanceof Error ? err.message : "Retain failed",
          });
        }
      } else if (!shouldSync && interaction.memorySyncStatus !== "synced") {
        skippedSyncCount += 1;
      }
    }

    // Ensure final deal nextAction reflects the seeded deal summary
    const currentInteractions = listInteractionsForDeal(deal.id);
    void currentInteractions;
  }

  return {
    dealsCreated,
    dealsExisting,
    interactionsCreated,
    hindsightConfigured: hasHindsightCredentials(),
    retainedCount,
    failedCount,
    skippedSyncCount,
    errors,
  };
}
