import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ReviewForm from "./ReviewForm";

interface PageProps {
  params: Promise<{ token: string }>;
}

export default async function SubmitPage({ params }: PageProps) {
  const { token } = await params;

  const invitation = await prisma.invitation.findUnique({
    where: { token },
    include: { business: true },
  });

  if (!invitation) notFound();

  if (invitation.expiresAt < new Date() || invitation.status === "EXPIRED") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-xl font-semibold text-gray-900 mb-2">Invitation expired</h1>
          <p className="text-gray-500">This review link has expired.</p>
        </div>
      </div>
    );
  }

  if (invitation.status === "COMPLETED") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="text-4xl mb-4">✓</div>
          <h1 className="text-xl font-semibold text-gray-900 mb-2">Review already submitted</h1>
          <p className="text-gray-500">Thank you for your feedback!</p>
        </div>
      </div>
    );
  }

  return (
    <ReviewForm
      token={token}
      businessName={invitation.business.name}
      businessLogoUrl={invitation.business.logoUrl}
      widgetColor={invitation.business.widgetColor}
      customerName={invitation.customerName}
      orderItems={(invitation.orderItems as Array<{ name: string; quantity: number }>) || []}
    />
  );
}
