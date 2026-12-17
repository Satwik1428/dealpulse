import { NextRequest, NextResponse } from "next/server";
import {
  createInteraction,
  getDealById,
  getInteractionById,
  listRecentInteractions,
} from "@/lib/database/queries";
import { HindsightServiceError } from "@/lib/hindsight/errors";
import { retainInteractionMemory } from "@/lib/hindsight/retain";
import { handleApiError } from "@/lib/utils/api-error";
import { createInteractionSchema } from "@/lib/validation/schemas";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Number(searchParams.get("limit") ?? 25) || 25, 100);
    const interactions = listRecentInteractions(limit);
    return NextResponse.json({ interactions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createInteractionSchema.parse(body);

    const deal = getDealById(parsed.dealId);
    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const interaction = createInteraction({
      dealId: parsed.dealId,
      contactName: parsed.contactName,
      interactionType: parsed.interactionType,
      interactionDate: parsed.interactionDate,
      meetingNotes: parsed.meetingNotes,
      objections: parsed.objections,
      competitors: parsed.competitors,
      pricingRequirements: parsed.pricingRequirements,
      stakeholderInfo: parsed.stakeholderInfo,
      commitments: parsed.commitments,
      outcome: parsed.outcome,
      nextAction: parsed.nextAction,
      followUpDate: parsed.followUpDate ?? null,
    });

    if (!parsed.syncToHindsight) {
      return NextResponse.json(
        {
          interaction,
          hindsight: {
            attempted: false,
            retained: false,
            error: null,
          },
        },
        { status: 201 },
      );
    }

    try {
      const retainResult = await retainInteractionMemory(deal, interaction);
      const updated = getInteractionById(interaction.id) ?? interaction;
      return NextResponse.json(
        {
          interaction: updated,
          hindsight: {
            attempted: true,
            retained: true,
            operationId: retainResult.operationId,
            bankId: retainResult.bankId,
            itemsCount: retainResult.itemsCount,
            error: null,
          },
        },
        { status: 201 },
      );
    } catch (retainErr) {
      const updated = getInteractionById(interaction.id) ?? interaction;
      const serviceErr =
        retainErr instanceof HindsightServiceError ? retainErr : null;

      return NextResponse.json(
        {
          interaction: updated,
          hindsight: {
            attempted: true,
            retained: false,
            code: serviceErr?.code ?? "API_ERROR",
            retryable: serviceErr?.retryable ?? true,
            error:
              retainErr instanceof Error
                ? retainErr.message
                : "Failed to retain interaction in Hindsight.",
          },
        },
        { status: 201 },
      );
    }
  } catch (err) {
    return handleApiError(err);
  }
}
