import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";

const addGroceryItemSchema = z.object({
  name: z.string().trim().min(1).max(80),
  quantity: z.number().positive().max(10000),
  unit: z.enum(["g", "ml", "unit"]),
  category: z.string().trim().min(2).max(40).default("Pantry"),
  estimatedCostInr: z.number().min(0).max(50000).default(0),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = addGroceryItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  try {
    const list = await prisma.groceryList.findUnique({ where: { id } });
    if (!list) {
      return NextResponse.json({ error: "Grocery list not found." }, { status: 404 });
    }
    assertRecordOwner(list.userId, authResult.session.userId);

    const item = await prisma.groceryItem.create({
      data: {
        groceryListId: list.id,
        name: parsed.data.name,
        quantity: parsed.data.quantity,
        unit: parsed.data.unit,
        category: parsed.data.category,
        estimatedCostInr: parsed.data.estimatedCostInr,
        isPurchased: false,
      },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to add grocery item." }, { status: 500 });
  }
}
