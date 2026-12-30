import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma/client";
import { requireApiAuth } from "@/lib/auth/session";
import { assertRecordOwner } from "@/server/repositories/prisma/authorization";

const patchGroceryItemSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  quantity: z.number().positive().max(10000).optional(),
  unit: z.enum(["g", "ml", "unit"]).optional(),
  category: z.string().trim().min(2).max(40).optional(),
  isPurchased: z.boolean().optional(),
});

export async function PATCH(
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

  const parsed = patchGroceryItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed." }, { status: 400 });
  }

  try {
    const existing = await prisma.groceryItem.findUnique({
      where: { id },
      include: { groceryList: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Grocery item not found." }, { status: 404 });
    }
    assertRecordOwner(existing.groceryList.userId, authResult.session.userId);

    const updated = await prisma.groceryItem.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.quantity !== undefined ? { quantity: parsed.data.quantity } : {}),
        ...(parsed.data.unit !== undefined ? { unit: parsed.data.unit } : {}),
        ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
        ...(parsed.data.isPurchased !== undefined ? { isPurchased: parsed.data.isPurchased } : {}),
      },
    });
    return NextResponse.json({ item: updated });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update grocery item." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult.response;
  const { id } = await context.params;

  try {
    const existing = await prisma.groceryItem.findUnique({
      where: { id },
      include: { groceryList: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Grocery item not found." }, { status: 404 });
    }
    assertRecordOwner(existing.groceryList.userId, authResult.session.userId);

    await prisma.groceryItem.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof Error && err.name === "AuthorizationError") {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete grocery item." }, { status: 500 });
  }
}
