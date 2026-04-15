import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const rating = searchParams.get("rating");
  const sort = searchParams.get("sort") || "recent";
  const limit = 10;

  if (!slug) {
    return NextResponse.json({ error: "slug is required" }, { status: 400 });
  }

  const business = await prisma.business.findUnique({ where: { slug } });
  if (!business) {
    return NextResponse.json({ error: "Business not found" }, { status: 404 });
  }

  const where = {
    businessId: business.id,
    status: "PUBLISHED" as const,
    ...(rating ? { rating: parseInt(rating) } : {}),
  };

  const orderBy =
    sort === "highest"
      ? { rating: "desc" as const }
      : sort === "lowest"
      ? { rating: "asc" as const }
      : { createdAt: "desc" as const };

  const [reviews, total] = await Promise.all([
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
        aiAssisted: true,
      },
    }),
    prisma.review.count({ where }),
  ]);

  return NextResponse.json({
    reviews,
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}
