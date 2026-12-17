"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ArrowRight, ShieldCheck, ExternalLink, Loader2, Award } from "lucide-react";
import { listOrders } from "@/lib/api/orders";
import type { OrderSummary } from "@/lib/types/order";

export default function AccountVaultPage() {
  const t = useTranslations("Customer.Account");
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    void listOrders(0, 50)
      .then((res) => {
        if (!active) return;
        setOrders(res.items);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const confirmedOrders = orders.filter((order) => ["PAID", "SHIPPED", "DELIVERED"].includes(order.status));

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-4">
        <h2 className="font-serif text-3xl font-normal text-ink">{t("vaultTitle")}</h2>
        <p className="mt-1 text-sm text-slate">{t("vaultDescription")}</p>
      </div>

      {loading ? (
        <div className="py-16 text-center text-slate"><Loader2 className="mx-auto size-6 animate-spin text-ink" /><p className="mt-3 text-xs uppercase tracking-widest">{t("openingVault")}</p></div>
      ) : error ? (
        <p role="alert" className="border border-line bg-surface p-5 text-sm text-slate">{t("vaultLoadError")}</p>
      ) : confirmedOrders.length === 0 ? (
        <section aria-labelledby="vault-empty-heading" className="border border-line bg-surface p-10 text-center sm:p-14">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-stone text-ink"><Award className="size-6 text-loupe" aria-hidden="true" /></div>
          <h3 id="vault-empty-heading" className="mt-5 font-serif text-2xl font-normal text-ink">{t("vaultEmptyTitle")}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate">{t("vaultEmptyBody")}</p>
          <div className="mt-6 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/diamonds" className="btn btn-primary px-6 py-3 text-xs uppercase tracking-widest">{t("exploreCertified")} <ArrowRight className="ml-1 inline-block size-3.5" /></Link>
            <Link href="/contact" className="btn btn-secondary px-6 py-3 text-xs uppercase tracking-widest">{t("requestPastDossier")}</Link>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          <p className="font-mono text-xs uppercase tracking-wider text-slate">{t("activeRecords")} ({confirmedOrders.length} {confirmedOrders.length === 1 ? t("acquisition") : t("acquisitions")})</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {confirmedOrders.map((order) => (
              <article key={order.orderNumber} className="space-y-4 border border-line bg-surface p-6">
                <div className="flex items-start justify-between gap-2 border-b border-line pb-3">
                  <div><span className="inline-block border border-line bg-platinum px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">{t("orderNumberPrefix")} {order.orderNumber}</span><h4 className="mt-2 font-serif text-lg font-medium text-ink">{order.firstItemName}</h4></div>
                  <ShieldCheck className="mt-1 size-5 shrink-0 text-ok" />
                </div>
                <div className="space-y-1 font-mono text-xs text-slate"><p>{t("certifiedLab")}: GIA / IGI</p><p>{t("accountStatus")}: {t("authenticatedTransferred")}</p></div>
                <div className="flex items-center justify-between border-t border-line pt-2">
                  <Link href={`/account/orders/${encodeURIComponent(order.orderNumber)}`} className="flex items-center gap-1 text-xs font-medium text-ink hover:underline">{t("viewOrderDossier")} <ArrowRight className="size-3" /></Link>
                  <a href="https://www.gia.edu/report-check-landing" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs font-medium text-loupe hover:underline">{t("giaVerify")} <ExternalLink className="size-3" /></a>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
