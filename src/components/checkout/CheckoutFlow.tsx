"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useRouter } from "@/i18n/navigation";
import { CheckCircle2, ShieldCheck, Mail, Loader2, AlertCircle, LockKeyhole, CreditCard, ArrowRight } from "lucide-react";
import { resendVerification } from "@/lib/api/auth";
import { createOrder } from "@/lib/api/orders";
import { createAddress, getAddresses } from "@/lib/api/addresses";
import { ApiError } from "@/lib/api/client";
import { sessionStore } from "@/lib/session";
import {
  syncGuestCartToServer,
  useCart,
  fetchServerCart,
  getUnresolvedGuestCartIds,
  removeUnresolvedGuestCartItem,
} from "@/lib/shop/cart";
import { AddressSelector } from "./address-selector";
import { CartView } from "./CartView";
import { usePayment } from "@/components/orders/PayNow";
import { Button } from "@/components/ui/button";
import type { DeliveryAddress, DeliveryAddressRequest } from "@/lib/types/address";
import { getCheckoutEligibility } from "@/lib/api/account";
import { useMarket } from "@/components/market/MarketProvider";
import { isOnlineCheckoutAvailable } from "@/lib/market/rollout";

export function CheckoutFlow() {
  const t = useTranslations("Customer.Checkout");
  const router = useRouter();
  const session = sessionStore.useSession();
  const { country, countryCode, hydrated: marketHydrated } = useMarket();
  const cart = useCart();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<DeliveryAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [cartBusy, setCartBusy] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [verifyingStatus, setVerifyingStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [migrationWarning, setMigrationWarning] = useState<string | null>(null);
  const [failedGuestIds, setFailedGuestIds] = useState<string[]>([]);
  const [retryingMigration, setRetryingMigration] = useState(false);
  const { pay, busy: paying, error: paymentError, mockDialog } = usePayment();

  async function retryGuestCartMigration() {
    if (retryingMigration) return;
    setRetryingMigration(true);
    try {
      const migration = await syncGuestCartToServer();
      setFailedGuestIds(migration.failedIds);
      setMigrationWarning(
        migration.failed > 0
          ? t(migration.failed === 1 ? "migrationFailed" : "migrationFailedPlural", { count: migration.failed })
          : null,
      );
    } finally {
      setRetryingMigration(false);
    }
  }

  function removeFailedGuestItem(variantId: string) {
    removeUnresolvedGuestCartItem(variantId);
    const remaining = getUnresolvedGuestCartIds();
    setFailedGuestIds(remaining);
    setMigrationWarning(
      remaining.length > 0
        ? t(remaining.length === 1 ? "migrationRemain" : "migrationRemainPlural", { count: remaining.length })
        : null,
    );
  }

  const loadCheckout = useCallback(async () => {
    setLoading(true);
    setCheckoutError(null);
    try {
      const migration = await syncGuestCartToServer();
      setFailedGuestIds(migration.failedIds);
      if (migration.failed > 0) {
        setMigrationWarning(
          t(migration.failed === 1 ? "migrationFailed" : "migrationFailedPlural", { count: migration.failed }),
        );
      } else {
        setMigrationWarning(null);
      }

      const savedAddresses = await getAddresses();
      setAddresses(savedAddresses.map((address) => ({ ...address, countryCode: address.countryCode || "IN" })));
      const marketAddresses = savedAddresses.filter(
        (address) => (address.countryCode || "IN").toUpperCase() === countryCode,
      );
      const defaultAddress = marketAddresses.find((address) => address.defaultAddress) ?? marketAddresses[0];
      setAddressId(defaultAddress?.id ?? null);
    } catch (error) {
      setCheckoutError(
        error instanceof ApiError
          ? error.detail || error.message
          : error instanceof Error
            ? error.message
            : t("continueError"),
      );
    } finally {
      setLoading(false);
    }
  }, [countryCode, t]);

  useEffect(() => {
    if (!marketHydrated || session.status !== "authenticated") return;

    // Each supported market uses the same address and delivery endpoints,
    // with its ISO country code included in the request. Unsupported markets
    // render the concierge state below and do not start checkout loading.
    if (!isOnlineCheckoutAvailable(countryCode)) return;

    // Defer the loader so its state updates happen after this effect completes.
    void Promise.resolve().then(loadCheckout);
  }, [session.status, loadCheckout, marketHydrated, countryCode]);

  const handleResendEmail = useCallback(async () => {
    const email = session.user?.email;
    if (!email) return;

    setVerifyingStatus("sending");
    setCheckoutError(null);
    try {
      await resendVerification(email);
      setVerifyingStatus("sent");
    } catch (error) {
      setVerifyingStatus("idle");
      setCheckoutError(error instanceof Error ? error.message : t("resendVerification"));
    }
  }, [session.user?.email, t]);

  async function handlePlaceOrder() {
    // Re-check at action time as well as at render time; market preferences can change.
    if (!isOnlineCheckoutAvailable(countryCode)) {
      setCheckoutError(t("internationalUnavailable"));
      return;
    }

    if (!addressId) {
      setCheckoutError(t("selectAddress"));
      return;
    }
    if (placingOrder || paying || !canPlaceOrder) return;
    setPlacingOrder(true);
    setCheckoutError(null);

    try {
      if (!(await getCheckoutEligibility()).canCheckout) {
        throw new Error(t("placeOrderVerification"));
      }
      const order = await createOrder(addressId);
      await fetchServerCart();
      const paid = await pay(order.orderNumber);
      if (!paid) {
        router.push(`/account/orders/${encodeURIComponent(order.orderNumber)}`);
        return;
      }
      // Payment window opened (or finished with a message): free the button so any error stays readable
      setPlacingOrder(false);
    } catch (error) {
      setCheckoutError(
        error instanceof ApiError
          ? error.detail || error.message
          : error instanceof Error
            ? error.message
            : t("placeOrderError"),
      );
      setPlacingOrder(false);
    }
  }

  async function handleNewAddress(request: DeliveryAddressRequest): Promise<DeliveryAddress> {
    const saved = await createAddress(request);
    const address = { ...saved, countryCode: saved.countryCode || request.countryCode || countryCode };
    setAddresses((current) => [...current, address]);
    setAddressId(address.id);
    return address;
  }

  if (!marketHydrated) {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-12 text-sm text-slate shadow-xs">
        <Loader2 className="h-5 w-5 animate-spin text-ink" aria-hidden="true" />
        {t("preparingRegion")}
      </div>
    );
  }

  if (!isOnlineCheckoutAvailable(countryCode)) {
    return (
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section className="space-y-5 rounded-2xl border border-line bg-surface p-7 shadow-xs sm:p-9 lg:col-span-7">
          <div className="grid size-12 place-items-center rounded-full border border-line bg-stone">
            <LockKeyhole className="size-5 text-brand-accent" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-accent">
              {t("internationalConcierge")}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink">
              {t("arrangeDeliveryTo", { country: country.name })}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate">
              {t("internationalExplainer")}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-stone/70 p-4 text-sm leading-6 text-slate">
            {t("cartSafe")}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={`mailto:info@keianluxandor.com?subject=${encodeURIComponent(`International diamond enquiry — ${country.name}`)}`}
              className="inline-flex h-12 items-center justify-center rounded-full bg-ink px-6 text-xs font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-brand-anchor"
            >
              {t("contactConcierge")}
            </a>
            <Link
              href="/diamonds"
              className="inline-flex h-12 items-center justify-center rounded-full border border-line px-6 text-xs font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:border-brand-accent"
            >
              {t("continueBrowsing")}
            </Link>
          </div>
        </section>
        <div className="lg:col-span-5">
          <CartView compact />
        </div>
      </div>
    );
  }

  if (session.status === "loading") {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-12 text-sm text-slate shadow-xs">
        <Loader2 className="h-5 w-5 animate-spin text-ink" aria-hidden="true" />
        {t("checkingAccount")}
      </div>
    );
  }

  if (session.status === "unauthenticated") {
    return (
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <section className="rounded-2xl border border-line bg-surface p-8 sm:p-10 shadow-sm lg:col-span-7 space-y-6">
          <div className="grid size-12 place-items-center rounded-xl bg-stone border border-line">
            <LockKeyhole className="h-6 w-6 text-ink" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-serif text-3xl text-ink">{t("signInTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate max-w-lg">
              {t("signInDescription")}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row pt-2">
            <Link href="/login?next=%2Fcheckout" className="flex-1">
              <Button size="lg" className="w-full">
                {t("signIn")}
              </Button>
            </Link>
            <Link href="/register?next=%2Fcheckout" className="flex-1">
              <Button variant="secondary" size="lg" className="w-full">
                {t("createAccount")}
              </Button>
            </Link>
          </div>
        </section>
        <div className="lg:col-span-5">
          <CartView compact />
        </div>
      </div>
    );
  }

  if (loading && session.status === "authenticated") {
    return (
      <div className="flex items-center justify-center gap-3 rounded-2xl border border-line bg-surface p-12 text-sm text-slate shadow-xs">
        <Loader2 className="h-5 w-5 animate-spin text-ink" aria-hidden="true" />
        {t("loadingCheckout")}
      </div>
    );
  }

  const hasCartItems = cart.items.length > 0;
  const hasUnavailableItems = cart.hasUnavailableItems ?? false;
  const isCheckoutEmailVerified =
    session.user?.emailVerified === true;

  const canPlaceOrder =
    !cartBusy &&
    hasCartItems &&
    !hasUnavailableItems &&
    Boolean(addressId) &&
    isCheckoutEmailVerified;

  const displayError = checkoutError || paymentError;

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {displayError && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-out/30 bg-out-tint p-4 text-sm text-out">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="font-medium">{displayError}</p>
          </div>
        )}
        {migrationWarning && (
          <div role="status" className="rounded-xl border border-low/30 bg-low-tint p-4 text-sm text-low">
            <p className="font-medium">{migrationWarning}</p>
            {failedGuestIds.length > 0 && (
              <div className="mt-3 space-y-2">
                {failedGuestIds.map((variantId) => (
                  <div key={variantId} className="flex items-center justify-between gap-3 text-xs">
                    <span className="break-all">{t("unresolvedDiamond", { id: variantId })}</span>
                    <button
                      type="button"
                      onClick={() => removeFailedGuestItem(variantId)}
                      className="shrink-0 font-semibold underline"
                    >
                      {t("remove")}
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={retryingMigration}
                  onClick={() => void retryGuestCartMigration()}
                  className="mt-2 inline-flex h-9 items-center rounded-lg border border-low/40 px-3 font-semibold"
                >
                  {retryingMigration ? t("retrying") : t("retry")}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 1: Client Verification */}
        <section className="rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-3 text-lg font-medium text-ink">
              <span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${step === 1 ? "bg-slate-900 text-white" : "bg-ok text-white"}`}>
                {step > 1 ? <CheckCircle2 className="size-4" /> : "1"}
              </span>
              {t("clientAccount")}
            </h2>
            {isCheckoutEmailVerified && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ok bg-ok-bg/50 px-2.5 py-0.5 rounded-full border border-ok/20">
                <ShieldCheck className="size-3" /> {t("verifiedClient")}
              </span>
            )}
          </div>

          <div className="pt-1 space-y-3">
            <p className="text-sm text-ink font-medium">
              {session.user?.fullName} <span className="text-slate font-normal font-mono">({session.user?.email})</span>
            </p>

            {!isCheckoutEmailVerified && (
              <div className="rounded-xl border border-low/30 bg-low-tint p-4 space-y-3">
                <p className="text-sm font-medium text-low">{t("emailVerifyBeforeReserve")}</p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleResendEmail()}
                  disabled={verifyingStatus !== "idle"}
                  leftIcon={<Mail className="size-3.5" />}
                >
                  {verifyingStatus === "sending" ? t("sendVerification") : verifyingStatus === "sent" ? t("verificationEmailSent") : t("resendVerification")}
                </Button>
              </div>
            )}

            {isCheckoutEmailVerified && step === 1 && (
              <div className="pt-3">
                <Button
                  type="button"
                  size="lg"
                  onClick={() => setStep(2)}
                  rightIcon={<ArrowRight className="size-4" />}
                >
                  {t("continueAddress")}
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* Step 2: Insured Delivery Address */}
        <section className={`rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-xs transition-opacity ${step < 2 ? "opacity-60" : ""}`}>
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-3 text-lg font-medium text-ink">
              <span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${step === 2 ? "bg-slate-900 text-white" : step > 2 ? "bg-ok text-white" : "bg-stone text-slate border border-line"}`}>
                {step > 2 ? <CheckCircle2 className="size-4" /> : "2"}
              </span>
              {t("deliveryAddress")}
            </h2>
            {step > 2 && addressId && (
              <button
                type="button"
                onClick={() => setStep(2)}
                className="text-xs font-medium text-slate hover:text-ink hover:underline"
              >
                {t("change")}
              </button>
            )}
          </div>

          {step >= 2 && (
            <div className="mt-6 space-y-6">
              {addresses.length === 0 && (
                <p className="text-sm text-slate">{t("addDeliveryAddress")}</p>
              )}
              <AddressSelector
                selectedId={addressId}
                onSelect={(address) => { setAddressId(address.id); setCheckoutError(null); }}
                savedAddresses={addresses}
                onNewAddress={handleNewAddress}
              />
              {step === 2 && (
                <div className="pt-2">
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => setStep(3)}
                    disabled={!addressId}
                    rightIcon={<ArrowRight className="size-4" />}
                  >
                    {t("continueReview")}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Step 3: Review & Payment */}
        <section className={`rounded-2xl border border-line bg-surface p-6 sm:p-8 shadow-xs transition-opacity ${step < 3 ? "opacity-60" : ""}`}>
          <h2 className="flex items-center gap-3 text-lg font-medium text-ink">
            <span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${step === 3 ? "bg-slate-900 text-white" : "bg-stone text-slate border border-line"}`}>
              3
            </span>
            {t("reviewSecurePayment")}
          </h2>

          {step === 3 && (
            <div className="mt-6 space-y-5">
              {!hasCartItems && (
                <p className="text-sm text-out">{t("emptyCart")}</p>
              )}
              {hasUnavailableItems && (
                <p className="text-sm text-out">{t("removeUnavailable")}</p>
              )}

              <div className="rounded-xl border border-line bg-stone p-4 space-y-2 text-xs leading-relaxed text-slate">
                <p className="font-medium text-ink flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-ok" />
{t("diamondsHeld")}
                </p>
                <p>
                  {t("paymentExplain")}
                </p>
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  size="xl"
                  onClick={() => void handlePlaceOrder()}
                  disabled={placingOrder || paying || !canPlaceOrder}
                  isLoading={placingOrder || paying}
                  leftIcon={!placingOrder && !paying ? <CreditCard className="size-5" /> : undefined}
                  className="w-full shadow-lg"
                >
                  {placingOrder ? t("reserveDiamond") : paying ? t("openingRazorpay") : t("payNowRazorpay")}
                </Button>
              </div>

              {!isCheckoutEmailVerified && (
                <p className="text-xs text-low text-center font-medium">{t("placeOrderVerification")}</p>
              )}
            </div>
          )}
        </section>
      </div>

      <aside className="lg:col-span-5">
        <CartView compact checkout locked={placingOrder || paying} onCartBusyChange={setCartBusy} />
      </aside>

      {mockDialog}
    </div>
  );
}

export default CheckoutFlow;
