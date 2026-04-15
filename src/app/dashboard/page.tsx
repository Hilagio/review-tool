import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const businessId = (session?.user as { businessId?: string })?.businessId;

  if (!businessId) {
    return <div className="p-8 text-gray-500">No business found.</div>;
  }

  const [reviews, invitations, business] = await Promise.all([
    prisma.review.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.invitation.count({ where: { businessId, status: "PENDING" } }),
    prisma.business.findUnique({ where: { id: businessId } }),
  ]);

  const allReviews = await prisma.review.findMany({
    where: { businessId, status: "PUBLISHED" },
    select: { rating: true },
  });

  const avgRating =
    allReviews.length > 0
      ? (allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(1)
      : "—";

  const responded = await prisma.review.count({
    where: { businessId, responseText: { not: null } },
  });
  const responseRate =
    allReviews.length > 0
      ? Math.round((responded / allReviews.length) * 100)
      : 0;

  return (
    <div className="p-8 max-w-5xl">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{business?.name}</h1>
          <p className="text-sm text-gray-500 mt-1">
            Public profile:{" "}
            <Link
              href={`/reviews/${business?.slug}`}
              className="text-blue-600 hover:underline"
              target="_blank"
            >
              /reviews/{business?.slug}
            </Link>
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/invitations">Send invitation</Link>
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <MetricCard label="Average rating" value={avgRating} sub="out of 5" />
        <MetricCard label="Total reviews" value={String(allReviews.length)} sub="published" />
        <MetricCard label="Response rate" value={`${responseRate}%`} sub="of reviews responded" />
        <MetricCard label="Pending invitations" value={String(invitations)} sub="awaiting response" />
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent reviews</h2>
        {reviews.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
            <p className="text-gray-400 mb-4">No reviews yet.</p>
            <Button asChild variant="outline">
              <Link href="/dashboard/invitations">Send your first invitation</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-xl border border-gray-200 bg-white p-4"
              >
                <div className="flex items-start justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <StarRating rating={review.rating} />
                    <span className="text-sm font-medium text-gray-700">
                      {review.authorName || "Anonymous"}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{review.body}</p>
              </div>
            ))}
            <Link
              href="/dashboard/reviews"
              className="text-sm text-blue-600 hover:underline block mt-2"
            >
              View all reviews →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card>
      <CardHeader className="pb-1">
        <CardTitle className="text-sm font-medium text-gray-500">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold text-gray-900">{value}</div>
        <p className="text-xs text-gray-400 mt-1">{sub}</p>
      </CardContent>
    </Card>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= rating ? "text-amber-400" : "text-gray-200"}>
          ★
        </span>
      ))}
    </div>
  );
}
