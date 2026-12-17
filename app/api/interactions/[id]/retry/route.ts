import { NextRequest, NextResponse } from "next/server";
import { getDealById, getInteractionById } from "@/lib/database/queries";
import { retainInteractionMemory } from "@/lib/hindsight/retain";
import { handleApiError } from "@/lib/utils/api-error";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const interaction = getInteractionById(id);
    if (!interaction) {
      return NextResponse.json({ error: "Interaction not found" }, { status: 404 });
    }

    const deal = getDealById(interaction.dealId);
    if (!deal) {
      return NextResponse.json({ error: "Parent deal not found" }, { status: 404 });
    }

    const retainResult = await retainInteractionMemory(deal, interaction);
    const updated = getInteractionById(id);

    return NextResponse.json({
      interaction: updated,
      hindsight: {
        retained: true,
        operationId: retainResult.operationId,
        bankId: retainResult.bankId,
        itemsCount: retainResult.itemsCount,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
