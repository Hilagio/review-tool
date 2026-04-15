import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendInvitationEmail } from "@/lib/email";
import { z } from "zod";

const createSchema = z.object({
  customerEmail: z.string().email(),
  customerName: z.string().optional(),
  orderId: z.string().optional(),
  orderItems: z
    .array(z.object({ name: z.string(), quantity: z.number() }))
    .optional(),
});

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const businessId = (session.user as { businessId?: string }).businessId;
  if (!businessId) return NextResponse.json({ error: "No business" }, { status: 403 });

  const body = await request.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const { customerEmail, customerName, orderId, orderItems } = parsed.data;

  const business = await prisma.business.findUnique({ where: { id: businessId } });
  if (!business) return NextResponse.json({ error: "Business not found" }, { status: 404 });

  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // 14 days

  const customer = await prisma.customer.upsert({
    where: { email: customerEmail },
    update: customerName ? { name: customerName } : {},
    create: { email: customerEmail, name: customerName || null },
  });

  const invitation = await prisma.invitation.create({
    data: {
      businessId,
      customerId: customer.id,
      customerEmail,
      customerName: customerName || null,
      orderId: orderId || null,
      orderItems: orderItems ?? undefined,
      source: "DASHBOARD",
      expiresAt,
    },
  });

  const reviewUrl = `${process.env.NEXTAUTH_URL}/submit/${invitation.token}`;

  await sendInvitationEmail({
    to: customerEmail,
    customerName: customerName || null,
    businessName: business.name,
    businessLogoUrl: business.logoUrl,
    reviewUrl,
  });

  return NextResponse.json({ id: invitation.id, token: invitation.token }, { status: 201 });
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const businessId = (session.user as { businessId?: string }).businessId;
  if (!businessId) return NextResponse.json({ error: "No business" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit = 20;

  const [invitations, total] = await Promise.all([
    prisma.invitation.findMany({
      where: { businessId },
      orderBy: { sentAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.invitation.count({ where: { businessId } }),
  ]);

  return NextResponse.json({ invitations, total, page, pages: Math.ceil(total / limit) });
}
