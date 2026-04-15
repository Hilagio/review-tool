import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default async function WidgetPage() {
  const session = await getServerSession(authOptions);
  const businessId = (session?.user as { businessId?: string })?.businessId;
  const business = businessId
    ? await prisma.business.findUnique({ where: { id: businessId } })
    : null;

  if (!business) return <div className="p-8 text-gray-500">Business not found.</div>;

  const scriptTag = `<script src="${process.env.NEXTAUTH_URL || "https://yourdomain.com"}/widget.js" data-key="${business.apiKey}" async></script>`;

  return (
    <div className="p-8 max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Embeddable Widget</h1>
      <p className="text-gray-500">
        Add this script tag to any page on your website. A floating button will appear, letting customers leave a review.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Your embed code</CardTitle>
          <CardDescription>Paste this before the closing &lt;/body&gt; tag.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative">
            <pre className="bg-gray-900 text-green-400 rounded-lg p-4 text-sm overflow-x-auto whitespace-pre-wrap break-all">
              {scriptTag}
            </pre>
            <CopyButton text={scriptTag} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Widget settings</CardTitle>
          <CardDescription>Customize appearance in Settings → Widget.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-gray-600">
          <div className="flex justify-between">
            <span>Color</span>
            <div className="flex items-center gap-2">
              <div
                className="w-5 h-5 rounded-full border border-gray-200"
                style={{ backgroundColor: business.widgetColor }}
              />
              <span className="text-gray-400">{business.widgetColor}</span>
            </div>
          </div>
          <div className="flex justify-between">
            <span>Position</span>
            <span className="text-gray-400">{business.widgetPosition}</span>
          </div>
          <div className="flex justify-between">
            <span>API key</span>
            <span className="text-gray-400 font-mono text-xs">{business.apiKey}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  return (
    <button
      className="absolute top-3 right-3 text-xs bg-gray-700 hover:bg-gray-600 text-white px-2 py-1 rounded transition-colors"
      onClick={undefined}
      data-copy={text}
      id="copy-embed"
    >
      Copy
    </button>
  );
}
