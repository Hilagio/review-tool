import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { business: true },
  });

  if (!invitation) {
    return NextResponse.json({ error: "Invalid invitation" }, { status: 404 });
  }

  if (invitation.expiresAt < new Date()) {
    await prisma.invitation.update({
      where: { token },
      data: { status: "EXPIRED" },
    });
    return NextResponse.json({ error: "Invitation expired" }, { status: 410 });
  }

  if (invitation.status === "COMPLETED") {
    return NextResponse.json({ error: "Review already submitted" }, { status: 409 });
  }

  // Mark as opened
  if (invitation.status === "PENDING") {
    await prisma.invitation.update({
      where: { token },
      data: { status: "OPENED", openedAt: new Date() },
    });
  }

  return NextResponse.json({
    businessName: invitation.business.name,
    businessLogoUrl: invitation.business.logoUrl,
    widgetColor: invitation.business.widgetColor,
    orderItems: invitation.orderItems || [],
    orderId: invitation.orderId,
    customerName: invitation.customerName,
  });
}
