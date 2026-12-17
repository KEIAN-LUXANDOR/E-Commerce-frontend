"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ShieldCheck, Truck, Sparkles, FileText } from "lucide-react";
import { SaveButton } from "@/components/product/SaveButton";
import { AddToCartButton } from "@/components/product/AddToCartButton";
import { CertificateModal } from "@/components/diamond/CertificateModal";
import { compareAtPaise, mainVariant, originLine, shortTitle } from "@/lib/catalog/product";
import { formatPrice } from "@/lib/format";
import { Button } from "@/components/ui/button";
import type { Product } from "@/lib/types/product";
import { useMarket } from "@/components/market/MarketProvider";

export function BuyBox({ product }: { product: Product }) {
  const t = useTranslations("Customer.Diamond");
  const catalog = useTranslations("Customer.Catalog");
  const [certificateOpen, setCertificateOpen] = useState(false);
  const { country, countryCode, hydrated } = useMarket();
  const variant = mainVariant(product);
  const diamond = product.diamond;
  const crossedOutPrice = compareAtPaise(variant);
  const translatedShape = diamond
    ? ({
        ROUND: catalog("shapeRound"), OVAL: catalog("shapeOval"), CUSHION: catalog("shapeCushion"),
        EMERALD: catalog("shapeEmerald"), PEAR: catalog("shapePear"), PRINCESS: catalog("shapePrincess"),
        RADIANT: catalog("shapeRadiant"), ASSCHER: catalog("shapeAsscher"), MARQUISE: catalog("shapeMarquise"), HEART: catalog("shapeHeart"),
      } as Record<string, string>)[diamond.shape] ?? diamond.shape.replace(/_/g, " ")
    : t("looseDiamond");

  return (
    <>
      <section className="sticky top-24 rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-stone px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-slate">
            <span className="size-1.5 rounded-full bg-loupe" />
            {originLine(product) || t("certifiedLooseDiamond")}
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-serif font-medium text-ink tracking-tight">
            {shortTitle(product)}
          </h1>
          {product.name !== shortTitle(product) && (
            <p className="mt-1 text-xs text-slate font-mono">{product.name}</p>
          )}
        </div>

        <div className="flex items-baseline gap-3 border-y border-line/60 py-4">
          <p className="text-2xl sm:text-3xl font-bold font-mono text-ink">
            {variant ? formatPrice(variant.pricePaise) : t("priceOnRequest")}
          </p>
          {crossedOutPrice !== null && (
            <p className="text-sm font-mono text-slate line-through">{formatPrice(crossedOutPrice)}</p>
          )}
        </div>

        <dl className="space-y-2.5 text-sm">
          <Spec label={t("shapeLabel")} value={translatedShape} />
          {diamond && <Spec label={t("caratWeight")} value={`${diamond.carat.toFixed(2)} ct`} />}
          {diamond && <Spec label={t("colourGrade")} value={diamond.color} />}
          {diamond && <Spec label={t("clarityGrade")} value={diamond.clarity} />}
          {diamond && <Spec label={t("cutGrade")} value={diamond.cut ?? t("notGraded")} />}
          {diamond && <Spec label={t("gradingLab")} value={diamond.lab} />}
        </dl>

        <div className="space-y-3 pt-2">
          <AddToCartButton product={product} />
          {diamond && (
            <Button
              type="button"
              variant="secondary"
              size="lg"
              className="w-full"
              leftIcon={<FileText className="size-4" />}
              onClick={() => setCertificateOpen(true)}
            >
              {t("viewLabReport", { lab: diamond.lab })}
            </Button>
          )}
          <SaveButton productId={product.id} variant="button" />
        </div>

        {/* TailGrids luxury trust points */}
        <div className="pt-4 border-t border-line/60 space-y-2.5 text-xs text-slate">
          <div className="flex items-center gap-2">
            <Truck className="size-4 text-ink shrink-0" />
            <span>
              {!hydrated || countryCode === "IN"
                ? t("deliveryIndia")
                : t("internationalDelivery", { country: country.name })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-ok shrink-0" />
            <span>{t("secureCassette")}</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand-accent shrink-0" />
            <span>{t("returnGuarantee")}</span>
          </div>
        </div>
      </section>
      {certificateOpen && <CertificateModal product={product} onClose={() => setCertificateOpen(false)} />}
    </>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-line/40 pb-2">
      <dt className="text-slate font-normal">{label}</dt>
      <dd className="text-right font-semibold font-mono text-ink uppercase">{value}</dd>
    </div>
  );
}

export default BuyBox;