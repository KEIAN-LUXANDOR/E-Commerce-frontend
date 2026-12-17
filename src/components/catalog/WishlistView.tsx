"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useWishlist } from "@/lib/shop/wishlist";
import { getWishlist } from "@/lib/api/wishlist";
import { fetchProducts } from "@/lib/api/products-browser";
import { productHref } from "@/lib/catalog/product";
import { hasShopSession, sessionStore } from "@/lib/session";
import type { Product } from "@/lib/types/product";

export function WishlistView() {
  const t = useTranslations("Customer.Wishlist");
  const { ids, toggle } = useWishlist();
  const session = sessionStore.useSession();
  const [loaded, setLoaded] = useState<{ key: string; products: Product[]; error?: string }>();
  const key = `${session.status}:${session.user?.role}:${ids.join(",")}`;

  useEffect(() => {
    if (session.status === "loading" || !ids.length) return;
    let active = true;

    const load = async () => {
      try {
        if (hasShopSession(session)) {
          const entries = await getWishlist();
          if (active) setLoaded({ key, products: entries.map(({ product }) => product) });
          return;
        }

        const firstPage = await fetchProducts({ page: 0, size: 50 });
        const pages = await Promise.all(
          Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
            fetchProducts({ page: index + 1, size: 50 }),
          ),
        );
        if (active) setLoaded({ key, products: [firstPage, ...pages].flatMap((page) => page.items) });
      } catch (cause) {
        if (active) setLoaded({
          key,
          products: [],
          error: cause instanceof Error ? cause.message : t("couldNotLoad"),
        });
      }
    };

    void load();
    return () => { active = false; };
    // `key` already encodes the saved ids and who is logged in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!ids || ids.length === 0) {
    return (
      <div className="border border-line bg-surface p-12 text-center">
        <p className="font-serif text-xl">{t("emptyTitle")}</p>
        <p className="mt-2 text-sm text-slate">{t("emptyDescription")}</p>
        <Link href="/diamonds" className="btn btn-primary mt-6 inline-block">
          {t("title")}
        </Link>
      </div>
    );
  }

  if (session.status === "loading" || loaded?.key !== key) {
    return <p role="status" className="text-sm text-slate">{t("loading")}</p>;
  }
  if (loaded.error) return <p role="alert" className="text-sm text-out">{loaded.error}</p>;

  return (
    <div className="space-y-4">
      {ids.map((id) => {
        const product = loaded.products.find((item) => item.id === id);
        return (
          <div key={id} className="flex items-center justify-between border border-line p-4 bg-surface">
            {product ? (
              <Link href={productHref(product.slug)} className="text-sm font-medium text-ink hover:underline">
                {product.name}
              </Link>
            ) : (
              <span className="text-sm text-slate">{t("noLongerAvailable")}</span>
            )}
            <button 
              onClick={() => toggle(id, "remove")} 
              className="text-out hover:opacity-80 p-2 transition-opacity"
              aria-label={t("removeItem")}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}