import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const respondSchema = z.object({
  text: z.string().min(1).max(2000),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const businessId = (session.user as { businessId?: string }).businessId;

  const review = await prisma.review.findFirst({ where: { id, businessId } });
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await request.json();
  const parsed = respondSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const updated = await prisma.review.update({
    where: { id },
    data: { responseText: parsed.data.text, respondedAt: new Date() },
  });

  return NextResponse.json(updated);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const businessId = (session.user as { businessId?: string }).businessId;

  const review = await prisma.review.findFirst({ where: { id, businessId } });
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.review.update({
    where: { id },
    data: { responseText: null, respondedAt: null },
  });

  return NextResponse.json(updated);
}
