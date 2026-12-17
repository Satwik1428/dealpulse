import { NextRequest, NextResponse } from "next/server";
import {
  getDealById,
  listActivityEvents,
  listInteractionsForDeal,
  listMemoryOperations,
  listRecommendationsForDeal,
  listStakeholdersForDeal,
  updateDeal,
} from "@/lib/database/queries";
import { handleApiError } from "@/lib/utils/api-error";
import { updateDealSchema } from "@/lib/validation/schemas";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const deal = getDealById(id);
    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    return NextResponse.json({
      deal,
      stakeholders: listStakeholdersForDeal(id),
      interactions: listInteractionsForDeal(id),
      memoryOperations: listMemoryOperations({ dealId: id, limit: 30 }),
      recommendations: listRecommendationsForDeal(id, 15),
      activity: listActivityEvents({ dealId: id, limit: 30 }),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateDealSchema.parse(body);

    const updated = updateDeal(id, parsed);
    if (!updated) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    return NextResponse.json({ deal: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
