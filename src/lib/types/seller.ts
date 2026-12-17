export const sellerStatuses = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;
export type SellerStatus = typeof sellerStatuses[number];
export type Decision = "approve" | "reject" | "suspend";

export interface SellerRegistration {
  email: string;
  password: string;
  fullName: string;
  businessName: string;
  phone: string;
  country: string;
  city?: string;
  gstNumber?: string;
  website?: string;
  about?: string;
}

export interface Seller extends Omit<Required<SellerRegistration>, "password" | "city" | "gstNumber" | "website" | "about"> {
  id: string;
  city: string | null;
  gstNumber: string | null;
  website: string | null;
  about: string | null;
  emailVerified: boolean;
  status: SellerStatus;
  reviewNote: string | null;
  appliedAt: string;
  reviewedAt: string | null;
}

export interface SellerPage {
  items: Seller[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export function allowedDecisions(seller: Pick<Seller, "status" | "emailVerified">): Decision[] {
  if (seller.status === "APPROVED") return ["suspend"];
  const actions: Decision[] = seller.emailVerified ? ["approve"] : [];
  if (seller.status === "PENDING") actions.push("reject");
  return actions;
}
