import { NextRequest, NextResponse } from "next/server";
import { getDealById, listInteractionsForDeal } from "@/lib/database/queries";
import { retainInteractionMemory } from "@/lib/hindsight/retain";
import { handleApiError } from "@/lib/utils/api-error";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const deal = getDealById(id);
    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const interactions = listInteractionsForDeal(id)
      .filter((i) => i.memorySyncStatus !== "synced")
      .reverse();

    let synced = 0;
    let failed = 0;
    const errors: Array<{ interactionId: string; error: string }> = [];

    for (const interaction of interactions) {
      try {
        await retainInteractionMemory(deal, interaction);
        synced += 1;
      } catch (err) {
        failed += 1;
        errors.push({
          interactionId: interaction.id,
          error: err instanceof Error ? err.message : "Retain failed",
        });
      }
    }

    return NextResponse.json({
      dealId: id,
      attempted: interactions.length,
      synced,
      failed,
      errors,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
