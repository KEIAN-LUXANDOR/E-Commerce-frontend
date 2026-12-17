/** Product card in the home page style (used by "New this month" only; shop pages use catalog/ProductCard). */

import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { SaveButton } from "@/components/product/SaveButton";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { compareAtPaise, gradeLine, mainVariant, productHref, productShape, shortTitle } from "@/lib/catalog/product";
import { formatPrice } from "@/lib/format";
import type { Product } from "@/lib/types/product";
import { getTranslations } from "next-intl/server";

interface ProductCardProps {
  product: Product;
  compact?: boolean;
}

export async function HomeProductCard({ product, compact = false }: ProductCardProps) {
  const t = await getTranslations("HomePage");
  const variant = mainVariant(product);
  const image = product.images[0];
  const title = shortTitle(product);
  const subtitle = gradeLine(product) || product.description;
  const href = productHref(product.slug);
  const crossedOutPrice = compareAtPaise(variant);

  return (
    <article className="home-squircle-sm group relative flex flex-col overflow-hidden border border-line bg-surface transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-ink/40 hover:shadow-[0_16px_36px_-20px_rgba(43,45,49,0.28)]">
      <div className="absolute top-2 right-2 z-10">
        <SaveButton
          productId={product.id}
          labels={{
            save: t("saveToWishlist"),
            remove: t("removeFromWishlist"),
            saved: t("savedToWishlist"),
          }}
        />
      </div>
      <Link href={href} className="relative block aspect-square overflow-hidden bg-platinum" aria-label={t("viewProduct", { title })}>
        {image ? (
          <Image
            src={image.url}
            alt={image.altText || title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-slate text-xs uppercase tracking-widest">
            {productShape(product).replace(/_/g, " ")}
          </div>
        )}
      </Link>
      <div className={`flex flex-1 flex-col ${compact ? "p-3" : "p-4"}`}>
        <Link href={href} className="mb-1 truncate text-sm font-medium text-ink hover:underline">
          {title}
        </Link>
        <p className="mb-4 flex-1 text-xs text-slate">
          {subtitle}
        </p>
        <div className="mt-auto space-y-3">
          <span className="text-sm font-medium text-ink">
            {variant ? formatPrice(variant.pricePaise) : t("priceOnRequest")}
            {crossedOutPrice !== null && (
              <span className="ml-2 text-xs font-normal text-slate line-through">
                {formatPrice(crossedOutPrice)}
              </span>
            )}
          </span>
          <AddToCartButton
            product={product}
            labels={{
              unavailable: t("productUnavailable"),
              soldOut: t("soldOut"),
              addToCart: t("addToCart"),
              openCart: t("openCart"),
              adding: t("addingToCart"),
              inYourCart: t("inYourCart"),
            }}
          />
        </div>
      </div>
    </article>
  );
}

export default HomeProductCard;