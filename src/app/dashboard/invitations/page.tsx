"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface Invitation {
  id: string;
  customerEmail: string;
  customerName: string | null;
  status: string;
  source: string;
  sentAt: string;
  completedAt: string | null;
}

const statusColor: Record<string, "default" | "success" | "secondary" | "outline"> = {
  PENDING: "outline",
  OPENED: "secondary",
  COMPLETED: "success",
  EXPIRED: "secondary",
};

export default function InvitationsPage() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ customerEmail: "", customerName: "", orderId: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/invitations");
    const data = await res.json();
    setInvitations(data.invitations || []);
    setTotal(data.total || 0);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function sendInvitation(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    await fetch("/api/invitations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSending(false);
    setSent(true);
    setShowForm(false);
    setForm({ customerEmail: "", customerName: "", orderId: "" });
    load();
    setTimeout(() => setSent(false), 3000);
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Invitations ({total})</h1>
        <Button onClick={() => setShowForm(true)}>Send invitation</Button>
      </div>

      {sent && (
        <div className="mb-4 rounded-md bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700">
          Invitation sent successfully.
        </div>
      )}

      {showForm && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Send review invitation</h2>
          <form onSubmit={sendInvitation} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Customer email *</label>
                <Input
                  type="email"
                  value={form.customerEmail}
                  onChange={(e) => setForm({ ...form, customerEmail: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-gray-700">Customer name</label>
                <Input
                  value={form.customerName}
                  onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                  placeholder="Optional"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">Order ID</label>
              <Input
                value={form.orderId}
                onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                placeholder="Optional"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={sending}>
                {sending ? "Sending..." : "Send invitation"}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : invitations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-gray-400">No invitations sent yet.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Customer</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Source</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Sent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invitations.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-800">{inv.customerName || "—"}</div>
                    <div className="text-gray-400 text-xs">{inv.customerEmail}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusColor[inv.status] || "outline"}>
                      {inv.status.toLowerCase()}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-gray-500 capitalize">{inv.source.toLowerCase()}</td>
                  <td className="px-4 py-3 text-gray-400">
                    {new Date(inv.sentAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
