import { NextRequest, NextResponse } from "next/server";
import { anthropic, buildAssistSystemPrompt, buildAssistUserPrompt } from "@/lib/anthropic";
import { z } from "zod";

export const runtime = "nodejs";

const assistSchema = z.object({
  businessName: z.string(),
  orderItems: z.array(z.object({ name: z.string(), quantity: z.number() })).default([]),
  rating: z.number().int().min(1).max(5),
  prompts: z.object({
    quality: z.string().optional(),
    delivery: z.string().optional(),
    service: z.string().optional(),
  }),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = assistSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const systemPrompt = buildAssistSystemPrompt();
  const userPrompt = buildAssistUserPrompt(parsed.data);

  const stream = await anthropic.messages.stream({
    model: "claude-sonnet-4-5",
    max_tokens: 300,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const readable = new ReadableStream({
    async start(controller) {
      for await (const event of stream) {
        if (
          event.type === "content_block_delta" &&
          event.delta.type === "text_delta"
        ) {
          controller.enqueue(new TextEncoder().encode(event.delta.text));
        }
      }
      controller.close();
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "Cache-Control": "no-cache",
    },
  });
}
