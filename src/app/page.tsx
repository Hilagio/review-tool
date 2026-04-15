import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-gray-50">
      <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <div className="font-bold text-xl text-blue-600">ReviewHub</div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">
              Log in
            </Link>
            <Button asChild size="sm">
              <Link href="/register">Get started free</Link>
            </Button>
          </div>
        </div>
      </nav>

      <section className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
          Collect verified reviews<br />your customers trust
        </h1>
        <p className="text-xl text-gray-500 mb-10 max-w-2xl mx-auto">
          ReviewHub helps businesses collect authentic reviews from real customers.
          Integrates with Shopify, includes an AI writing assistant, and gives you a
          beautiful public profile — like Trustpilot, but yours.
        </p>
        <div className="flex items-center justify-center gap-4">
          <Button asChild size="lg">
            <Link href="/register">Start collecting reviews</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/login">Log in</Link>
          </Button>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border border-gray-200 bg-white p-6">
            <div className="text-2xl mb-3">{f.icon}</div>
            <h3 className="font-semibold text-gray-900 mb-2">{f.title}</h3>
            <p className="text-sm text-gray-500">{f.description}</p>
          </div>
        ))}
      </section>
    </main>
  );
}

const features = [
  {
    icon: "✉️",
    title: "Automated invitations",
    description:
      "Send review requests automatically after purchase via email. Connect Shopify to trigger invitations on order fulfillment.",
  },
  {
    icon: "✍️",
    title: "AI writing assistant",
    description:
      "Help customers articulate their genuine experience. The AI suggests wording based on what they actually tell you — no fabrication.",
  },
  {
    icon: "⭐",
    title: "Verified public profiles",
    description:
      "Every review is verified against a real purchase invitation. Your public profile shows trust scores customers can rely on.",
  },
];
