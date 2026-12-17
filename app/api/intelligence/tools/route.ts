import { NextRequest, NextResponse } from "next/server";
import { runSalesIntelligenceTool } from "@/lib/server/orchestration/dealpulse-agent";
import { intelligenceToolSchema } from "@/lib/server/validation/schemas";
import { handleApiError } from "@/lib/utils/api-error";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = intelligenceToolSchema.parse(body);

    const result = await runSalesIntelligenceTool({
      dealId: parsed.dealId,
      toolType: parsed.toolType,
      focusQuery: parsed.focusQuery,
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
