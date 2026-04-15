"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
  const [form, setForm] = useState({
    name: "",
    logoUrl: "",
    websiteUrl: "",
    widgetColor: "#2563eb",
    widgetPosition: "bottom-right",
  });
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((session) => {
        const bid = session?.user?.businessId;
        if (bid) {
          setBusinessId(bid);
          return fetch(`/api/businesses/${bid}`).then((r) => r.json());
        }
      })
      .then((business) => {
        if (business) {
          setForm({
            name: business.name || "",
            logoUrl: business.logoUrl || "",
            websiteUrl: business.websiteUrl || "",
            widgetColor: business.widgetColor || "#2563eb",
            widgetPosition: business.widgetPosition || "bottom-right",
          });
        }
      });
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!businessId) return;
    setSaving(true);
    await fetch(`/api/businesses/${businessId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        logoUrl: form.logoUrl || null,
        websiteUrl: form.websiteUrl || null,
        widgetColor: form.widgetColor,
        widgetPosition: form.widgetPosition,
      }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      {saved && (
        <div className="mb-4 rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          Settings saved.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Business profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Business name</label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Logo URL</label>
              <Input
                value={form.logoUrl}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Website</label>
              <Input
                value={form.websiteUrl}
                onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Widget appearance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Button color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={form.widgetColor}
                  onChange={(e) => setForm({ ...form, widgetColor: e.target.value })}
                  className="w-10 h-10 rounded border border-gray-200 cursor-pointer"
                />
                <Input
                  value={form.widgetColor}
                  onChange={(e) => setForm({ ...form, widgetColor: e.target.value })}
                  className="w-32 font-mono"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Position</label>
              <select
                value={form.widgetPosition}
                onChange={(e) => setForm({ ...form, widgetPosition: e.target.value })}
                className="w-full text-sm border border-gray-200 rounded-md px-3 py-2"
              >
                <option value="bottom-right">Bottom right</option>
                <option value="bottom-left">Bottom left</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save settings"}
        </Button>
      </form>
    </div>
  );
}
