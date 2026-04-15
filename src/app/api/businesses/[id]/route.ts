import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  logoUrl: z.string().url().nullable().optional(),
  websiteUrl: z.string().url().nullable().optional(),
  widgetColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  widgetPosition: z.enum(["bottom-right", "bottom-left"]).optional(),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAuthedBusiness(session: any, businessId: string) {
  if (!session?.user) return null;
  const userBusinessId = session.user.businessId as string | undefined;
  if (userBusinessId !== businessId) return null;
  return prisma.business.findUnique({ where: { id: businessId } });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await params;
  const business = await getAuthedBusiness(session, id);
  if (!business) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(business);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const { id } = await params;
  const business = await getAuthedBusiness(session, id);
  if (!business) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const updated = await prisma.business.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json(updated);
}
