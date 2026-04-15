"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

interface ReviewFormProps {
  token: string;
  businessName: string;
  businessLogoUrl: string | null;
  widgetColor: string;
  customerName: string | null;
  orderItems: Array<{ name: string; quantity: number }>;
}

const PROMPTS = [
  { key: "quality", label: "Product quality", placeholder: "How was the quality of what you received?" },
  { key: "delivery", label: "Delivery & packaging", placeholder: "How was the shipping speed and packaging?" },
  { key: "service", label: "Customer service", placeholder: "How was your experience with our team?" },
];

export default function ReviewForm({
  token,
  businessName,
  businessLogoUrl,
  widgetColor,
  customerName,
  orderItems,
}: ReviewFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [name, setName] = useState(customerName || "");
  const [prompts, setPrompts] = useState<Record<string, string>>({});
  const [aiSuggestion, setAiSuggestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  async function getAISuggestion() {
    if (!rating) return;
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAiLoading(true);
    setAiSuggestion("");

    try {
      const res = await fetch("/api/ai/assist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName, orderItems, rating, prompts }),
        signal: controller.signal,
      });

      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setAiSuggestion(text);
      }
    } catch (e: unknown) {
      if ((e as Error).name !== "AbortError") {
        setAiSuggestion("Could not generate suggestion. Please write your review manually.");
      }
    } finally {
      setAiLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) { setError("Please select a star rating."); return; }
    if (!body.trim()) { setError("Please write your review."); return; }

    setSubmitting(true);
    setError("");

    const res = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        rating,
        title: title || undefined,
        body,
        authorName: name || undefined,
        promptAnswers: prompts,
        aiAssisted: !!aiSuggestion && body === aiSuggestion,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Submission failed. Please try again.");
      setSubmitting(false);
      return;
    }

    router.push(`/reviews/${data.businessSlug}?submitted=1`);
  }

  const displayRating = hoverRating || rating;

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="mx-auto max-w-2xl">
        <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
          {/* Header */}
          <div className="px-8 py-6 border-b border-gray-100 flex items-center gap-4" style={{ borderTopColor: widgetColor, borderTopWidth: 4 }}>
            {businessLogoUrl ? (
              <img src={businessLogoUrl} alt={businessName} className="h-10 object-contain" />
            ) : (
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold flex-shrink-0"
                style={{ backgroundColor: widgetColor }}
              >
                {businessName[0]}
              </div>
            )}
            <div>
              <h1 className="font-semibold text-gray-900">Review {businessName}</h1>
              <p className="text-sm text-gray-400">
                {customerName ? `Hi ${customerName}, share` : "Share"} your experience
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-8 space-y-6">
            {/* Star rating */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Overall rating *
              </label>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    onMouseEnter={() => setHoverRating(s)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="text-4xl transition-colors leading-none"
                    style={{ color: s <= displayRating ? "#f59e0b" : "#e5e7eb" }}
                  >
                    ★
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <p className="text-sm text-gray-400 mt-1">
                  {["", "Poor", "Fair", "Good", "Very good", "Excellent"][rating]}
                </p>
              )}
            </div>

            {/* Structured prompts */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tell us more (optional — helps generate your review)
              </label>
              <p className="text-xs text-gray-400 mb-3">
                Answer any of the prompts below, then use the AI assistant to turn them into a polished review.
              </p>
              <div className="space-y-3">
                {PROMPTS.map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">{label}</label>
                    <Textarea
                      value={prompts[key] || ""}
                      onChange={(e) => setPrompts({ ...prompts, [key]: e.target.value })}
                      placeholder={placeholder}
                      rows={2}
                      className="text-sm"
                    />
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={getAISuggestion}
                disabled={aiLoading || !rating}
              >
                {aiLoading ? "Generating..." : "✍️  Get AI writing suggestion"}
              </Button>
            </div>

            {/* AI suggestion */}
            {(aiSuggestion || aiLoading) && (
              <div className="rounded-xl bg-blue-50 border border-blue-100 p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-blue-600">AI suggestion</p>
                  {aiSuggestion && (
                    <button
                      type="button"
                      onClick={() => setBody(aiSuggestion)}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Use this
                    </button>
                  )}
                </div>
                <p className="text-sm text-blue-800 whitespace-pre-wrap">
                  {aiLoading && !aiSuggestion ? "Generating..." : aiSuggestion}
                </p>
              </div>
            )}

            {/* Review body */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Your review *
              </label>
              <Textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write your review here..."
                rows={5}
                required
                minLength={10}
              />
            </div>

            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Review title (optional)
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your experience in one line"
                maxLength={200}
              />
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Your name (optional)
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="First name or nickname"
                maxLength={100}
              />
            </div>

            {error && (
              <div className="rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <Button
              type="submit"
              className="w-full"
              style={{ backgroundColor: widgetColor }}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Submit review"}
            </Button>

            <p className="text-xs text-center text-gray-400">
              Your review will be publicly visible on {businessName}&apos;s profile.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
