import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const businessId = (session.user as { businessId?: string }).businessId;

  const review = await prisma.review.findFirst({ where: { id, businessId } });
  if (!review) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { status } = await request.json();
  const updated = await prisma.review.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json(updated);
}
