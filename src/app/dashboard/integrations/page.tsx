"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function IntegrationsPage() {
  const [shopifyForm, setShopifyForm] = useState({
    domain: "",
    token: "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function connectShopify(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const session = await fetch("/api/auth/session").then((r) => r.json());
    const businessId = session?.user?.businessId;
    if (!businessId) return;

    await fetch(`/api/businesses/${businessId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopifyDomain: shopifyForm.domain,
        shopifyToken: shopifyForm.token,
      }),
    });

    // Register webhook
    await fetch("/api/webhooks/shopify/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain: shopifyForm.domain }),
    }).catch(() => null);

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="p-8 max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Integrations</h1>

      <Card>
        <CardHeader>
          <CardTitle>Shopify</CardTitle>
          <CardDescription>
            Automatically send review invitations when orders are fulfilled in your Shopify store.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 bg-blue-50 border border-blue-100 rounded-lg p-4 text-sm text-blue-700">
            <strong>Setup:</strong> In your Shopify Admin, go to Settings → Apps → Develop apps →
            Create an app. Give it Admin API access for <code>Orders</code> (read), then install
            and copy the access token.
          </div>
          {saved && (
            <div className="mb-4 rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
              Shopify integration saved.
            </div>
          )}
          <form onSubmit={connectShopify} className="space-y-3">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Shopify store domain</label>
              <Input
                value={shopifyForm.domain}
                onChange={(e) => setShopifyForm({ ...shopifyForm, domain: e.target.value })}
                placeholder="your-store.myshopify.com"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Admin API access token</label>
              <Input
                type="password"
                value={shopifyForm.token}
                onChange={(e) => setShopifyForm({ ...shopifyForm, token: e.target.value })}
                placeholder="shpat_..."
                required
              />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? "Connecting..." : "Connect Shopify"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>REST API</CardTitle>
          <CardDescription>
            Use our API to send review invitations from any system.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-gray-600 space-y-2">
          <p>Send a <code className="bg-gray-100 px-1 rounded">POST</code> request to:</p>
          <pre className="bg-gray-900 text-green-400 rounded-lg p-3 text-xs overflow-x-auto">
            POST /api/invitations{"\n"}
            Authorization: Bearer YOUR_API_KEY{"\n\n"}
            {"{"}{"\n"}
            {"  "}&quot;customerEmail&quot;: &quot;customer@example.com&quot;,{"\n"}
            {"  "}&quot;customerName&quot;: &quot;Jane&quot;,{"\n"}
            {"  "}&quot;orderId&quot;: &quot;12345&quot;{"\n"}
            {"}"}
          </pre>
          <p className="text-gray-400 text-xs">
            Find your API key in the Widget page.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
