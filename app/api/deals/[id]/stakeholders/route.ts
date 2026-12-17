import { NextRequest, NextResponse } from "next/server";
import { createStakeholder, getDealById } from "@/lib/database/queries";
import { handleApiError } from "@/lib/utils/api-error";
import { createStakeholderSchema } from "@/lib/validation/schemas";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const deal = getDealById(id);
    if (!deal) {
      return NextResponse.json({ error: "Deal not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = createStakeholderSchema.parse(body);

    const stakeholder = createStakeholder({
      dealId: id,
      name: parsed.name,
      role: parsed.role,
      email: parsed.email,
      influence: parsed.influence,
      notes: parsed.notes,
    });

    return NextResponse.json({ stakeholder }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
