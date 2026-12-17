import "server-only";
import type { Deal } from "@/types/deal";
import type { Interaction } from "@/types/interaction";
import type { IntelligenceToolType } from "@/types/memory";

export function formatSingleInteractionContext(
  deal: Deal,
  interaction: Interaction,
): string {
  return [
    `Account: ${deal.company} (${deal.name})`,
    `Current Stage: ${deal.stage}`,
    `Contact: ${interaction.contactName}`,
    `Interaction Date: ${interaction.interactionDate}`,
    `Interaction Type: ${interaction.interactionType}`,
    `Notes from this interaction only:\n${interaction.meetingNotes}`,
    interaction.outcome ? `Outcome: ${interaction.outcome}` : "",
    interaction.nextAction ? `Stated Next Action: ${interaction.nextAction}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatDealContextSummary(
  deal: Deal,
  latestInteraction: Interaction | null,
): string {
  const base = [
    `Account: ${deal.company} — ${deal.name}`,
    `Stage: ${deal.stage} | Status: ${deal.status} | Value: ${deal.currency} ${deal.value}`,
    `Primary Contact: ${deal.primaryContactName}${
      deal.primaryContactRole ? ` (${deal.primaryContactRole})` : ""
    }`,
    deal.summary ? `Deal Summary: ${deal.summary}` : "",
    deal.nextAction ? `Current Next Action: ${deal.nextAction}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  if (!latestInteraction) return base;
  return `${base}\n\nLatest Interaction:\n${formatSingleInteractionContext(
    deal,
    latestInteraction,
  )}`;
}

export function buildComparisonQuery(
  deal: Deal,
  interaction: Interaction,
  customQuestion?: string,
): string {
  if (customQuestion && customQuestion.trim().length > 0) {
    return customQuestion.trim();
  }
  return (
    `The prospect (${interaction.contactName} at ${deal.company}) just sent or completed the latest interaction ` +
    `(${interaction.interactionType} on ${interaction.interactionDate}). ` +
    `Provide a concrete sales recommendation covering: (1) deal posture and key risks, ` +
    `(2) specific pricing and packaging strategy, (3) competitive positioning and technical/security blockers to clear, ` +
    `and (4) the exact next best actions and follow-up commitments before the next meeting.`
  );
}

export function buildRecallQueryForComparison(deal: Deal): string {
  return (
    `What pricing objections, approved budget limits, security or compliance requirements, ` +
    `competitors evaluated, stakeholder dynamics, and outstanding commitments have appeared ` +
    `throughout ${deal.company}'s deal history?`
  );
}

export function buildToolQueries(
  deal: Deal,
  toolType: Exclude<IntelligenceToolType, "before_after">,
  focusQuery?: string,
): { recallQuery: string; reflectQuery: string } {
  const custom = focusQuery?.trim();

  switch (toolType) {
    case "deal_briefing":
      return {
        recallQuery:
          custom ||
          `Summarize ${deal.company}'s position, stakeholder concerns, pricing constraints, competitors, and open commitments across all interactions.`,
        reflectQuery:
          custom ||
          `Generate an executive pre-call Deal Briefing for ${deal.company} (${deal.name}). Include: current deal posture, key historical facts and constraints, unresolved blockers, open commitments our team made, and recommended agenda for the next conversation.`,
      };
    case "objection_analysis":
      return {
        recallQuery:
          custom ||
          `What pricing, budget, security, procurement, or product objections has ${deal.company} raised so far, and how were they addressed?`,
        reflectQuery:
          custom ||
          `Perform an Objection Analysis for ${deal.company}. List every objection raised across the deal timeline, distinguish resolved vs unresolved concerns, cite the exact stakeholder constraints, and recommend concrete responses backed by deal history.`,
      };
    case "follow_up":
      return {
        recallQuery:
          custom ||
          `What commitments, deliverables, pricing constraints, security items, and next steps were discussed with ${deal.company}?`,
        reflectQuery:
          custom ||
          `Draft a concise, personalized follow-up email to ${deal.primaryContactName} at ${deal.company}. Reference specific historical commitments, budget/packaging realities, security deliverables, and propose concrete next steps with dates.`,
      };
    case "competitor_intel":
      return {
        recallQuery:
          custom ||
          `Which competitors has ${deal.company} mentioned or evaluated, and what comparison criteria or concerns did they raise?`,
        reflectQuery:
          custom ||
          `Produce a Competitor Intelligence report for ${deal.company}. Identify every competing product mentioned, explain why the prospect is evaluating them, highlight our differentiators and gaps against their stated criteria, and suggest win-theme talking points.`,
      };
    case "next_best_action":
      return {
        recallQuery:
          custom ||
          `What are the most urgent blockers, promised deliverables, stakeholder approvals, and timelines for ${deal.company}?`,
        reflectQuery:
          custom ||
          `Recommend the top 3 prioritized Next Best Actions for ${deal.company} (${deal.name}). Ground each action in specific historical facts, name the responsible stakeholder or deliverable, and explain what risk it mitigates.`,
      };
  }
}
