import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth/session";
import { executeApprovedAction } from "@/lib/assistant/action-executor";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  try {
    const result = await executeApprovedAction({
      actionId: id,
      userId: authResult.session.userId,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true, status: result.status });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to execute action." }, { status: 500 });
  }
}
