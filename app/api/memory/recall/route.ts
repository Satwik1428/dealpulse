import { NextRequest, NextResponse } from "next/server";
import { getDealById } from "@/lib/database/queries";
import { recallDealMemories } from "@/lib/hindsight/recall";
import { handleApiError } from "@/lib/utils/api-error";
import { recallRequestSchema } from "@/lib/validation/schemas";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = recallRequestSchema.parse(body);

    const deal = getDealById(parsed.dealId);
    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const result = await recallDealMemories(deal, parsed.query, {
      budget: parsed.budget,
      maxTokens: parsed.maxTokens,
    });

    return NextResponse.json({
      dealId: deal.id,
      dealName: deal.name,
      company: deal.company,
      ...result,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
