import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "slug is required" }, { status: 400 });
  }

  const business = await prisma.business.findUnique({ where: { slug } });
  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const reviews = await prisma.review.findMany({
    where: { businessId: business.id, status: "PUBLISHED" },
    select: { rating: true },
  });

  const total = reviews.length;
  const ratingBreakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let sum = 0;

  for (const r of reviews) {
    ratingBreakdown[r.rating] = (ratingBreakdown[r.rating] || 0) + 1;
    sum += r.rating;
  }

  return NextResponse.json({
    averageRating: total > 0 ? Math.round((sum / total) * 10) / 10 : 0,
    totalReviews: total,
    ratingBreakdown,
  });
}
