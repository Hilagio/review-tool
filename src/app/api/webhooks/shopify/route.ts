import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyShopifyWebhook, extractOrderData, ShopifyOrderPayload } from "@/lib/shopify";
import { sendInvitationEmail } from "@/lib/email";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const hmacHeader = request.headers.get("x-shopify-hmac-sha256") || "";
  const shopDomain = request.headers.get("x-shopify-shop-domain") || "";

  const business = await prisma.business.findUnique({
    where: { shopifyDomain: shopDomain },
  });

  if (!business || !business.shopifyWebhookSecret) {
    return NextResponse.json({ error: "Unknown shop" }, { status: 401 });
  }

  const isValid = verifyShopifyWebhook(rawBody, hmacHeader, business.shopifyWebhookSecret);
  if (!isValid) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: ShopifyOrderPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { orderId, customerEmail, customerName, orderItems } = extractOrderData(payload);

  if (!customerEmail) {
    return NextResponse.json({ ok: true, skipped: "no customer email" });
  }

  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const customer = await prisma.customer.upsert({
    where: { email: customerEmail },
    update: customerName ? { name: customerName } : {},
    create: { email: customerEmail, name: customerName },
  });

  const invitation = await prisma.invitation.create({
    data: {
      businessId: business.id,
      customerId: customer.id,
      customerEmail,
      customerName,
      orderId,
      orderItems,
      source: "SHOPIFY",
      expiresAt,
    },
  });

  const reviewUrl = `${process.env.NEXTAUTH_URL}/submit/${invitation.token}`;

  await sendInvitationEmail({
    to: customerEmail,
    customerName,
    businessName: business.name,
    businessLogoUrl: business.logoUrl,
    reviewUrl,
  });

  return NextResponse.json({ ok: true, invitationId: invitation.id });
}
