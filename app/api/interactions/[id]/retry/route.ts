import { NextRequest, NextResponse } from "next/server";
import { retryInteractionRetention } from "@/lib/server/services/interaction.service";
import { handleApiError } from "@/lib/utils/api-error";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const result = await retryInteractionRetention(id);

    if (result.status === "interaction_not_found") {
      return NextResponse.json({ error: "Interaction not found" }, { status: 404 });
    }
    if (result.status === "deal_not_found") {
      return NextResponse.json({ error: "Parent deal not found" }, { status: 404 });
    }

    return NextResponse.json({
      interaction: result.interaction,
      hindsight: result.hindsight,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
