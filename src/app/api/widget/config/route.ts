import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");

  if (!key) {
    return NextResponse.json({ error: "API key required" }, { status: 400 });
  }

  const business = await prisma.business.findUnique({
    where: { apiKey: key },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      widgetColor: true,
      widgetPosition: true,
    },
  });

  if (!business) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 404 });
  }

  const response = NextResponse.json(business);
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set("Access-Control-Allow-Methods", "GET");
  return response;
}

export async function OPTIONS() {
  const response = new NextResponse(null, { status: 204 });
  response.headers.set("Access-Control-Allow-Origin", "*");
  response.headers.set("Access-Control-Allow-Methods", "GET");
  return response;
}
