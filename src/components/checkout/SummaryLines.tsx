"use client";

import { useTranslations } from "next-intl";
import { formatPrice } from "@/lib/format";

/**
 * Money lines under a cart or order. Every amount comes from the backend;
 * nothing is calculated here.
 */
export function SummaryLines({
  subtotalPaise,
  discountPaise = 0,
  couponCode,
  shippingPaise = 0,
  totalPaise,
  totalLabel,
}: {
  subtotalPaise: number;
  discountPaise?: number;
  couponCode?: string | null;
  shippingPaise?: number;
  totalPaise: number;
  totalLabel?: string;
}) {
  const t = useTranslations("Customer.Components");
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-slate">{t("subtotal")}</dt>
        <dd className="tabular-nums">{formatPrice(subtotalPaise)}</dd>
      </div>
      {discountPaise > 0 && (
        <div className="flex justify-between text-ok">
          <dt>{t("discount")}{couponCode ? ` (${couponCode})` : ""}</dt>
          <dd className="tabular-nums">−{formatPrice(discountPaise)}</dd>
        </div>
      )}
      <div className="flex justify-between">
        <dt className="text-slate">{t("delivery")}</dt>
        <dd>{shippingPaise > 0 ? formatPrice(shippingPaise) : t("free")}</dd>
      </div>
      <div className="flex items-baseline justify-between border-t border-line pt-3">
        <dt className="font-medium">{totalLabel || t("total")}</dt>
        <dd className="font-serif text-3xl tabular-nums">{formatPrice(totalPaise)}</dd>
      </div>
    </dl>
  );
}
