import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

interface PageProps {
  params: Promise<{ businessSlug: string }>;
  searchParams: Promise<{ page?: string; rating?: string; sort?: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { businessSlug } = await params;
  const business = await prisma.business.findUnique({ where: { slug: businessSlug } });
  if (!business) return { title: "Not found" };
  return {
    title: `${business.name} Reviews — ReviewHub`,
    description: `Read verified customer reviews for ${business.name}.`,
  };
}

export default async function PublicReviewPage({ params, searchParams }: PageProps) {
  const { businessSlug } = await params;
  const { page: pageParam, rating: ratingParam, sort = "recent" } = await searchParams;
  const page = Math.max(1, parseInt(pageParam || "1"));
  const limit = 10;

  const business = await prisma.business.findUnique({ where: { slug: businessSlug } });
  if (!business) notFound();

  const where = {
    businessId: business.id,
    status: "PUBLISHED" as const,
    ...(ratingParam ? { rating: parseInt(ratingParam) } : {}),
  };

  const orderBy =
    sort === "highest"
      ? { rating: "desc" as const }
      : sort === "lowest"
      ? { rating: "asc" as const }
      : { createdAt: "desc" as const };

  const [reviews, total, allReviews] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        rating: true,
        title: true,
        body: true,
        authorName: true,
        verified: true,
        verifiedVia: true,
        responseText: true,
        respondedAt: true,
        createdAt: true,
      },
    }),
    prisma.review.count({ where }),
    prisma.review.findMany({
      where: { businessId: business.id, status: "PUBLISHED" },
      select: { rating: true },
    }),
  ]);

  const totalAll = allReviews.length;
  const avgRating = totalAll > 0
    ? allReviews.reduce((s, r) => s + r.rating, 0) / totalAll
    : 0;

  const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of allReviews) breakdown[r.rating]++;

  const pages = Math.ceil(total / limit);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: business.name,
    url: business.websiteUrl,
    aggregateRating: totalAll > 0 ? {
      "@type": "AggregateRating",
      ratingValue: avgRating.toFixed(1),
      reviewCount: totalAll,
    } : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b border-gray-200">
          <div className="mx-auto max-w-4xl px-4 py-8">
            <div className="flex items-start gap-6">
              {business.logoUrl ? (
                <img src={business.logoUrl} alt={business.name} className="w-16 h-16 rounded-xl object-contain border border-gray-200" />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-blue-600 flex items-center justify-center text-white text-2xl font-bold flex-shrink-0">
                  {business.name[0]}
                </div>
              )}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900">{business.name}</h1>
                {business.websiteUrl && (
                  <a href={business.websiteUrl} className="text-sm text-blue-600 hover:underline" target="_blank" rel="noopener noreferrer">
                    {business.websiteUrl.replace(/^https?:\/\//, "")}
                  </a>
                )}
                <div className="flex items-center gap-4 mt-3">
                  <div className="flex items-center gap-1">
                    <StarDisplay rating={avgRating} />
                    <span className="font-bold text-lg text-gray-900">{avgRating.toFixed(1)}</span>
                  </div>
                  <span className="text-gray-400 text-sm">{totalAll} verified review{totalAll !== 1 ? "s" : ""}</span>
                </div>

                <div className="mt-4 space-y-1">
                  {[5, 4, 3, 2, 1].map((star) => (
                    <div key={star} className="flex items-center gap-2 text-sm">
                      <span className="w-4 text-gray-400">{star}</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-48">
                        <div
                          className="bg-amber-400 h-2 rounded-full"
                          style={{
                            width: totalAll > 0 ? `${(breakdown[star] / totalAll) * 100}%` : "0%",
                          }}
                        />
                      </div>
                      <span className="w-6 text-gray-400">{breakdown[star]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <p className="text-sm text-gray-500">{total} review{total !== 1 ? "s" : ""} found</p>
            <div className="flex items-center gap-4">
              <SortLink current={sort} value="recent" label="Most recent" slug={businessSlug} ratingParam={ratingParam} />
              <SortLink current={sort} value="highest" label="Highest rated" slug={businessSlug} ratingParam={ratingParam} />
              <SortLink current={sort} value="lowest" label="Lowest rated" slug={businessSlug} ratingParam={ratingParam} />
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="text-center py-16 text-gray-400">No reviews found.</div>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div key={review.id} className="rounded-xl border border-gray-200 bg-white p-6">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <StarDisplay rating={review.rating} />
                      <span className="font-medium text-gray-800">
                        {review.authorName
                          ? `${review.authorName.split(" ")[0]} ${review.authorName.split(" ").slice(1).map((n) => n[0] + ".").join(" ")}`.trim()
                          : "Anonymous"}
                      </span>
                      {review.verified && (
                        <Badge variant="success" className="text-xs">
                          {review.verifiedVia === "shopify_order" ? "Verified purchase" : "Verified"}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(review.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                    </span>
                  </div>
                  {review.title && (
                    <h3 className="font-semibold text-gray-900 mb-1">{review.title}</h3>
                  )}
                  <p className="text-gray-600 text-sm leading-relaxed">{review.body}</p>
                  {review.responseText && (
                    <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-4">
                      <p className="text-xs font-semibold text-gray-500 mb-1">Response from {business.name}</p>
                      <p className="text-sm text-gray-700">{review.responseText}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {pages > 1 && (
            <div className="flex justify-center gap-2 mt-8">
              {page > 1 && (
                <Link
                  href={`/reviews/${businessSlug}?page=${page - 1}&sort=${sort}${ratingParam ? `&rating=${ratingParam}` : ""}`}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-md bg-white hover:bg-gray-50"
                >
                  Previous
                </Link>
              )}
              {page < pages && (
                <Link
                  href={`/reviews/${businessSlug}?page=${page + 1}&sort=${sort}${ratingParam ? `&rating=${ratingParam}` : ""}`}
                  className="px-4 py-2 text-sm border border-gray-200 rounded-md bg-white hover:bg-gray-50"
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function StarDisplay({ rating }: { rating: number }) {
  const full = Math.floor(rating);
  return (
    <div className="flex text-amber-400">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= full ? "text-amber-400" : "text-gray-200"}>★</span>
      ))}
    </div>
  );
}

function SortLink({ current, value, label, slug, ratingParam }: {
  current: string; value: string; label: string; slug: string; ratingParam?: string;
}) {
  const active = current === value;
  return (
    <Link
      href={`/reviews/${slug}?sort=${value}${ratingParam ? `&rating=${ratingParam}` : ""}`}
      className={`text-sm ${active ? "text-blue-600 font-medium" : "text-gray-500 hover:text-gray-700"}`}
    >
      {label}
    </Link>
  );
}
