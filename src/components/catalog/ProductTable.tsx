"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { SaveButton } from "@/components/product/SaveButton";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { formatPrice } from "@/lib/format";
import { mainVariant, productHref, shortTitle } from "@/lib/catalog/product";
import { shapeLabel, cutLabel } from "@/lib/catalog/labels";
import type { Product } from "@/lib/types/product";

interface ProductTableProps {
  products: Product[];
}

export function ProductTable({ products }: ProductTableProps) {
  const t = useTranslations("Customer.Components");
  const catalogT = useTranslations("Customer.Catalog");
  if (!products || products.length === 0) {
    return null;
  }

  return (
    <div className="w-full overflow-x-auto border border-line bg-surface">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-widest text-slate bg-platinum">
            <th className="p-4 font-medium">{t("diamond")}</th>
            <th className="p-4 font-medium">{t("shape")}</th>
            <th className="p-4 font-medium">{t("carat")}</th>
            <th className="p-4 font-medium">{t("colour")}</th>
            <th className="p-4 font-medium">{t("clarity")}</th>
            <th className="p-4 font-medium">{t("cut")}</th>
            <th className="p-4 font-medium">{t("price")}</th>
            <th className="p-4 font-medium text-right">{t("actions")}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {products.map((product) => {
            const variant = mainVariant(product);
            const d = product.diamond;
            const href = productHref(product.slug);
            const title = shortTitle(product);
            const priceDisplay = variant ? formatPrice(variant.pricePaise) : t("priceOnRequest");
            const shapeKey = d?.shape ? ({ ROUND: "shapeRound", OVAL: "shapeOval", CUSHION: "shapeCushion", EMERALD: "shapeEmerald", PEAR: "shapePear", PRINCESS: "shapePrincess", RADIANT: "shapeRadiant", ASSCHER: "shapeAsscher", MARQUISE: "shapeMarquise", HEART: "shapeHeart" } as const)[d.shape] : undefined;
            const shapeDisplay = shapeKey ? catalogT(shapeKey) : d?.shape ? shapeLabel(d.shape) : t("looseDiamond");
            const caratDisplay = d?.carat ? `${d.carat.toFixed(2)} ct` : "—";
            const colorDisplay = d?.color ?? "—";
            const clarityDisplay = d?.clarity ?? "—";
            let cutDisplay = "—";
            if (d?.cut) {
              cutDisplay = translateGrade(cutLabel(d.cut), t);
            } else if (d) {
              cutDisplay = t("fancyNatural");
            }

            return (
              <tr key={product.id} className="hover:bg-platinum/50 transition-colors">
                <td className="p-4">
                  <Link href={href} className="font-medium text-ink hover:underline">
                    {title}
                  </Link>
                </td>
                <td className="p-4 text-slate">{shapeDisplay}</td>
                <td className="p-4 font-mono font-medium text-ink">{caratDisplay}</td>
                <td className="p-4 text-slate">{colorDisplay}</td>
                <td className="p-4 text-slate">{clarityDisplay}</td>
                <td className="p-4 text-slate">{cutDisplay}</td>
                <td className="p-4 font-medium text-ink font-mono">{priceDisplay}</td>
                <td className="p-4 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <SaveButton productId={product.id} />
                    <AddToCartButton product={product} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function translateGrade(value: string, t: ReturnType<typeof useTranslations>): string {
  const keys: Record<string, "ideal" | "excellent" | "veryGood" | "good" | "fair" | "notGraded"> = {
    Ideal: "ideal", Excellent: "excellent", "Very good": "veryGood", Good: "good", Fair: "fair", "Not graded": "notGraded",
  };
  return keys[value] ? t(keys[value]) : value;
}

export default ProductTable;