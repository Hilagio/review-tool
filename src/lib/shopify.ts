import { createHmac, timingSafeEqual } from "crypto";

export function verifyShopifyWebhook(
  rawBody: string,
  hmacHeader: string,
  secret: string
): boolean {
  const computed = createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("base64");
  try {
    return timingSafeEqual(
      Buffer.from(hmacHeader),
      Buffer.from(computed)
    );
  } catch {
    return false;
  }
}

export interface ShopifyOrderPayload {
  id: number;
  order_number: number;
  email: string;
  customer?: {
    first_name?: string;
    last_name?: string;
    email?: string;
  };
  line_items: Array<{
    name: string;
    quantity: number;
  }>;
}

export function extractOrderData(payload: ShopifyOrderPayload) {
  const customerEmail =
    payload.customer?.email || payload.email;
  const customerName =
    payload.customer?.first_name && payload.customer?.last_name
      ? `${payload.customer.first_name} ${payload.customer.last_name}`.trim()
      : payload.customer?.first_name || null;

  const orderItems = payload.line_items.map((item) => ({
    name: item.name,
    quantity: item.quantity,
  }));

  return {
    orderId: String(payload.id),
    orderNumber: payload.order_number,
    customerEmail,
    customerName,
    orderItems,
  };
}

export async function registerShopifyWebhook(params: {
  shopDomain: string;
  accessToken: string;
  webhookUrl: string;
}) {
  const { shopDomain, accessToken, webhookUrl } = params;
  const response = await fetch(
    `https://${shopDomain}/admin/api/2024-01/webhooks.json`,
    {
      method: "POST",
      headers: {
        "X-Shopify-Access-Token": accessToken,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        webhook: {
          topic: "orders/fulfilled",
          address: webhookUrl,
          format: "json",
        },
      }),
    }
  );
  return response.json();
}
