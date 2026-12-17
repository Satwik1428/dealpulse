import { NextRequest, NextResponse } from "next/server";
import {
  getRecentInteractions,
  logAndRetainInteraction,
} from "@/lib/server/services/interaction.service";
import { createInteractionSchema } from "@/lib/server/validation/schemas";
import { handleApiError } from "@/lib/utils/api-error";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(Number(searchParams.get("limit") ?? 25) || 25, 100);
    const interactions = getRecentInteractions(limit);
    return NextResponse.json({ interactions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createInteractionSchema.parse(body);

    const result = await logAndRetainInteraction({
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
      syncToHindsight: parsed.syncToHindsight,
    });

    if (result.notFound) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    return NextResponse.json(
      {
        interaction: result.interaction,
        hindsight: result.hindsight,
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err);
  }
}
