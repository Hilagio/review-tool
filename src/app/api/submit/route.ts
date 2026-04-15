import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const submitSchema = z.object({
  token: z.string(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  body: z.string().min(10).max(5000),
  authorName: z.string().max(100).optional(),
  promptAnswers: z
    .object({
      quality: z.string().optional(),
      delivery: z.string().optional(),
      service: z.string().optional(),
    })
    .optional(),
  aiAssisted: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = submitSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const { token, rating, title, body: reviewBody, authorName, promptAnswers, aiAssisted } = parsed.data;

  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { business: true },
  });

  if (!invitation) {
    return NextResponse.json({ error: "Invalid token" }, { status: 404 });
  }

  if (invitation.expiresAt < new Date()) {
    return NextResponse.json({ error: "Invitation expired" }, { status: 410 });
  }

  if (invitation.status === "COMPLETED") {
    return NextResponse.json({ error: "Review already submitted" }, { status: 409 });
  }

  const customer = await prisma.customer.upsert({
    where: { email: invitation.customerEmail },
    update: authorName ? { name: authorName } : {},
    create: {
      email: invitation.customerEmail,
      name: authorName || invitation.customerName || null,
    },
  });

  const review = await prisma.review.create({
    data: {
      businessId: invitation.businessId,
      customerId: customer.id,
      invitationId: invitation.id,
      rating,
      title: title || null,
      body: reviewBody,
      authorName: authorName || invitation.customerName || null,
      authorEmail: invitation.customerEmail,
      promptAnswers: promptAnswers ?? undefined,
      aiAssisted: aiAssisted || false,
      verified: true,
      verifiedVia: invitation.source === "SHOPIFY" ? "shopify_order" : "invitation",
    },
  });

  await prisma.invitation.update({
    where: { token },
    data: { status: "COMPLETED", completedAt: new Date() },
  });

  return NextResponse.json({ id: review.id, businessSlug: invitation.business.slug }, { status: 201 });
}
