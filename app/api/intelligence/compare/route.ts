import { NextRequest, NextResponse } from "next/server";
import { runBeforeAfterComparison } from "@/lib/server/orchestration/dealpulse-agent";
import { compareRequestSchema } from "@/lib/server/validation/schemas";
import { handleApiError } from "@/lib/utils/api-error";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = compareRequestSchema.parse(body);

    const result = await runBeforeAfterComparison({
      dealId: parsed.dealId,
      interactionId: parsed.interactionId,
      question: parsed.question,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
