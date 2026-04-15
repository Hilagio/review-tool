import Anthropic from "@anthropic-ai/sdk";

const globalForAnthropic = globalThis as unknown as {
  anthropic: Anthropic | undefined;
};

export const anthropic =
  globalForAnthropic.anthropic ?? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

if (process.env.NODE_ENV !== "production") globalForAnthropic.anthropic = anthropic;

export function buildAssistSystemPrompt(): string {
  return `You are a helpful writing assistant for customer reviews. Your job is to help customers express their genuine experience in clear, natural language.

Rules you must follow:
1. Only use information the customer has provided in their prompt answers
2. Do not add details, claims, or opinions not present in the input
3. Do not use superlatives unless the customer used them
4. Write in first person, conversational tone
5. Keep it 2-4 sentences
6. If the customer's inputs are very short or vague, gently encourage them to add more detail rather than fabricating content`;
}

export function buildAssistUserPrompt(params: {
  businessName: string;
  orderItems: Array<{ name: string; quantity: number }>;
  rating: number;
  prompts: {
    quality?: string;
    delivery?: string;
    service?: string;
  };
}): string {
  const { businessName, orderItems, rating, prompts } = params;
  const itemsList =
    orderItems.length > 0
      ? orderItems.map((i) => `${i.quantity}x ${i.name}`).join(", ")
      : "not specified";

  return `The customer is reviewing: ${businessName}
Products ordered: ${itemsList}
Star rating: ${rating}/5

Here is what the customer wrote for each prompt:

Product quality: "${prompts.quality || "(left blank)"}"
Delivery experience: "${prompts.delivery || "(left blank)"}"
Customer service: "${prompts.service || "(left blank)"}"

Please help them write a review paragraph that combines these points naturally. Remember: only use what they told you.`;
}
