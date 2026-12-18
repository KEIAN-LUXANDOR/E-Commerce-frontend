"use client";

import { Link } from "@/i18n/navigation";
import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Download, ExternalLink, Truck } from "lucide-react";
import { NotAvailableYet } from "@/components/common/NotAvailableYet";
import { Spinner } from "@/components/common/Spinner";
import { SummaryLines } from "@/components/checkout/SummaryLines";
import { AddressBlock, formatDate, formatDateTime, OrderItems, OrderProgress, OrderStatusBadge, PaymentCountdown } from "@/components/orders/OrderBits";
import { PayNow } from "@/components/orders/PayNow";
import { ReturnRequest } from "@/components/orders/ReturnRequest";
import { isEnabled } from "@/config/features";
import { cancelOrder, getOrder, invoiceUrl } from "@/lib/api/orders";
import { site } from "@/lib/site";
import type { Order } from "@/lib/types/order";

export function OrderDetail({ id }: { id: string }) {
  const t = useTranslations("Customer.Orders");
  const locale = useLocale();
  const enabled = isEnabled("orders");
  const [order, setOrder] = useState<Order | null>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(undefined);
      setOrder(await getOrder(id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("couldNotLoadOrder"));
    }
  }, [id, t]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    getOrder(id)
      .then((result) => { if (active) setOrder(result); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : t("couldNotLoadOrder")); });
    return () => { active = false; };
  }, [enabled, id, t]);

  if (!enabled) return <NotAvailableYet title={t("orderDetailsUnavailable")}>{t("contactWithOrder")}</NotAvailableYet>;
  if (error) return <p role="alert" className="text-out">{error}</p>;
  if (order === undefined) return <Spinner label={t("loadingOrder")} />;
  if (order === null) {
    return <div><p className="font-serif text-2xl">{t("orderNotFound", { number: id })}</p><Link href="/account/orders" className="link mt-3 inline-block">{t("backToOrders")}</Link></div>;
  }

  async function cancel() {
    if (!window.confirm(t("cancelOrderQuestion"))) return;
    setBusy(true);
    setError(undefined);
    try {
      setOrder(await cancelOrder(id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("couldNotCancelOrder"));
    } finally {
      setBusy(false);
    }
  }

  const pending = order.status === "PENDING_PAYMENT";
  const delivered = order.status === "DELIVERED";
  const paid = ["PAID", "SHIPPED", "DELIVERED", "REFUNDED"].includes(order.status);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/account/orders" className="text-sm text-slate hover:text-ink hover:underline">← {t("allOrders")}</Link>
          <h2 className="mt-2 text-3xl">{t("orderNumberLabel")} {order.orderNumber}</h2>
          <p className="mt-1 text-sm text-slate">{t("orderPlaced", { date: formatDateTime(order.createdAt, locale) })}</p>
        </div>
        <OrderStatusBadge status={order.status} label={t(`status${({ PENDING_PAYMENT: "Pending", PAID: "Paid", SHIPPED: "Shipped", DELIVERED: "Delivered", CANCELLED: "Cancelled", REFUNDED: "Refunded" } as const)[order.status]}`)} />
      </div>

      <OrderProgress status={order.status} />
      {pending && (
        <div className="border border-warn/30 bg-warn-bg p-5">
          <p className="font-medium text-warn">{t("waitingPaymentText")} <PaymentCountdown expiresAt={order.expiresAt} onExpire={() => void load()} /></p>
          <p className="mt-1 text-sm text-warn">{t("orderPaymentCancelledText")}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
            <PayNow orderNumber={order.orderNumber} totalPaise={order.totalPaise} />
            <button type="button" onClick={() => void cancel()} disabled={busy} className="btn btn-secondary">{t("cancelOrder")}</button>
          </div>
        </div>
      )}
      {order.status === "CANCELLED" && <p className="border border-line bg-stone p-4 text-sm">{t("cancelledMessage", { date: order.cancelledAt ? t("cancelledAt", { date: formatDate(order.cancelledAt, locale) }) : "" })}</p>}

      {order.shipment && (
        <section className="border border-line p-5">
          <h3 className="flex items-center gap-2 font-medium"><Truck className="size-5" aria-hidden /> {t("delivery")}</h3>
          <p className="mt-2 text-sm text-ink-secondary">{t("shipmentSentWith", { courier: order.shipment.courier, date: formatDate(order.shipment.shippedAt, locale), tracking: order.shipment.trackingNumber })}{order.shipment.deliveredAt ? ` ${t("deliveredAt", { date: formatDate(order.shipment.deliveredAt, locale) })}` : ""}</p>
          {order.shipment.trackingUrl && <a href={order.shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn-link mt-2">{t("trackCourier")} <ExternalLink className="size-4" aria-hidden /></a>}
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <section><h3 className="section-eyebrow text-ink">{t("diamonds")}</h3><OrderItems items={order.items} /></section>
        <aside className="space-y-6">
          <div className="border border-line bg-stone p-5"><SummaryLines couponCode={order.couponCode} subtotalPaise={order.subtotalPaise} discountPaise={order.discountPaise} shippingPaise={order.shippingPaise} totalPaise={order.totalPaise} totalLabel={paid ? t("paid") : t("total")} /></div>
          <div><h3 className="section-eyebrow mb-2 text-ink">{t("deliveringTo")}</h3><AddressBlock address={order.shippingAddress} /></div>
          {order.paidAt && order.status !== "PENDING_PAYMENT" && isEnabled("invoices") && <a href={invoiceUrl(order.orderNumber)} target="_blank" rel="noopener noreferrer" className="btn btn-secondary w-full"><Download className="size-4" aria-hidden /> {t("downloadInvoice")}</a>}
        </aside>
      </div>

      {order.returnRequest && <p className="border border-line bg-stone p-4 text-sm">{t("returnLabel")} {order.returnRequest.returnNumber}: <strong className="font-medium">{t(`returnStatus${({ REQUESTED: "Requested", APPROVED: "Approved", REJECTED: "Rejected", RECEIVED: "Received", REFUNDED: "Refunded" } as const)[order.returnRequest.status]}`)}</strong> ({t("orderPlaced", { date: formatDate(order.returnRequest.requestedAt, locale) })}).</p>}
      {delivered && !order.returnRequest && <ReturnRequest orderId={order.orderNumber} onDone={() => void load()} />}
      <p className="text-sm text-slate">{t("questionsAboutOrder")} <Link href="/contact" className="link">{t("contactUs")}</Link> {t("contactMentionOrder", { orderNumber: order.orderNumber })} {t("returnDays", { days: site.returnDays })}</p>
    </div>
  );
}

export default OrderDetail;
