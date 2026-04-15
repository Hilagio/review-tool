export interface OrderItem {
  name: string;
  quantity: number;
}

export interface ReviewPrompts {
  quality?: string;
  delivery?: string;
  service?: string;
}

export interface PublicReview {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName: string | null;
  verified: boolean;
  verifiedVia: string | null;
  responseText: string | null;
  respondedAt: Date | null;
  createdAt: Date;
  aiAssisted: boolean;
}

export interface BusinessStats {
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<number, number>;
}

export interface InvitationContext {
  businessName: string;
  businessLogoUrl: string | null;
  orderItems: OrderItem[];
  orderId: string | null;
  customerName: string | null;
}
