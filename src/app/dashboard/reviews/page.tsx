"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName: string | null;
  verified: boolean;
  verifiedVia: string | null;
  status: string;
  responseText: string | null;
  respondedAt: string | null;
  createdAt: string;
  aiAssisted: boolean;
}

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [ratingFilter, setRatingFilter] = useState("");
  const [responding, setResponding] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page) });
    if (ratingFilter) params.set("rating", ratingFilter);
    const res = await fetch(`/api/reviews?${params}`);
    const data = await res.json();
    setReviews(data.reviews);
    setTotal(data.total);
    setPages(data.pages);
    setLoading(false);
  }

  useEffect(() => { load(); }, [page, ratingFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submitResponse(reviewId: string) {
    await fetch(`/api/reviews/${reviewId}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: responseText }),
    });
    setResponding(null);
    setResponseText("");
    load();
  }

  async function toggleStatus(review: Review) {
    const status = review.status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED";
    await fetch(`/api/reviews/${review.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <div className="p-8 max-w-4xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Reviews ({total})</h1>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500">Filter by rating:</label>
          <select
            value={ratingFilter}
            onChange={(e) => { setRatingFilter(e.target.value); setPage(1); }}
            className="text-sm border border-gray-200 rounded-md px-2 py-1"
          >
            <option value="">All</option>
            {[5, 4, 3, 2, 1].map((r) => (
              <option key={r} value={r}>{r} stars</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-12 text-gray-400">No reviews yet.</div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-3">
                  <StarRating rating={review.rating} />
                  <span className="font-medium text-gray-800">
                    {review.authorName || "Anonymous"}
                  </span>
                  {review.verified && (
                    <Badge variant="success" className="text-xs">
                      {review.verifiedVia === "shopify_order" ? "Shopify verified" : "Verified"}
                    </Badge>
                  )}
                  {review.aiAssisted && (
                    <Badge variant="outline" className="text-xs">AI assisted</Badge>
                  )}
                  {review.status === "HIDDEN" && (
                    <Badge variant="secondary" className="text-xs">Hidden</Badge>
                  )}
                </div>
                <span className="text-xs text-gray-400">
                  {new Date(review.createdAt).toLocaleDateString()}
                </span>
              </div>

              {review.title && (
                <h3 className="font-semibold text-gray-900 mb-1">{review.title}</h3>
              )}
              <p className="text-sm text-gray-600 mb-3">{review.body}</p>

              {review.responseText && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-3">
                  <p className="text-xs font-semibold text-blue-700 mb-1">Your response</p>
                  <p className="text-sm text-blue-800">{review.responseText}</p>
                </div>
              )}

              {responding === review.id && (
                <div className="mt-3 space-y-2">
                  <Textarea
                    value={responseText}
                    onChange={(e) => setResponseText(e.target.value)}
                    placeholder="Write your response..."
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => submitResponse(review.id)}>
                      Post response
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setResponding(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex gap-2 mt-2">
                {responding !== review.id && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setResponding(review.id);
                      setResponseText(review.responseText || "");
                    }}
                  >
                    {review.responseText ? "Edit response" : "Respond"}
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => toggleStatus(review)}>
                  {review.status === "PUBLISHED" ? "Hide" : "Unhide"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-500 self-center">
            Page {page} of {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === pages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex text-lg">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= rating ? "text-amber-400" : "text-gray-200"}>★</span>
      ))}
    </div>
  );
}
