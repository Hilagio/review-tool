import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendInvitationEmail(params: {
  to: string;
  customerName: string | null;
  businessName: string;
  businessLogoUrl: string | null;
  reviewUrl: string;
}) {
  const { to, customerName, businessName, businessLogoUrl, reviewUrl } = params;
  const greeting = customerName ? `Hi ${customerName}` : "Hi there";

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Share your experience with ${businessName}</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f9fafb; margin: 0; padding: 40px 20px;">
  <div style="max-width: 560px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
    ${
      businessLogoUrl
        ? `<div style="padding: 32px; text-align: center; border-bottom: 1px solid #f3f4f6;">
            <img src="${businessLogoUrl}" alt="${businessName}" style="max-height: 48px; max-width: 200px;" />
          </div>`
        : `<div style="padding: 24px 32px; background: #2563eb;">
            <h2 style="color: white; margin: 0; font-size: 18px;">${businessName}</h2>
          </div>`
    }
    <div style="padding: 40px 32px;">
      <h1 style="font-size: 22px; color: #111827; margin: 0 0 16px;">${greeting},</h1>
      <p style="color: #6b7280; line-height: 1.6; margin: 0 0 24px;">
        Thank you for your recent purchase from <strong>${businessName}</strong>. We'd love to hear about your experience!
      </p>
      <p style="color: #6b7280; line-height: 1.6; margin: 0 0 32px;">
        Sharing your feedback helps other customers make informed decisions and helps us improve.
      </p>
      <div style="text-align: center;">
        <a href="${reviewUrl}" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px;">
          Leave a Review
        </a>
      </div>
    </div>
    <div style="padding: 24px 32px; background: #f9fafb; border-top: 1px solid #f3f4f6; text-align: center;">
      <p style="color: #9ca3af; font-size: 13px; margin: 0;">
        This invitation expires in 14 days. If you have any questions, please contact ${businessName} directly.
      </p>
    </div>
  </div>
</body>
</html>`;

  return resend.emails.send({
    from: "reviews@yourdomain.com",
    to,
    subject: `How was your experience with ${businessName}?`,
    html,
  });
}
