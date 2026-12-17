import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { WishlistView } from "@/components/catalog/WishlistView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Customer.Wishlist");
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default function WishlistPage() {
  return <WishlistView />;
}
