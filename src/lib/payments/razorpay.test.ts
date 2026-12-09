import { afterEach, describe, expect, it, vi } from "vitest";
import { isMockPayment, openRazorpay } from "@/lib/payments/razorpay";
import type { PaymentSession } from "@/lib/types/order";

const session: PaymentSession = {
  orderNumber: "ORD-100",
  razorpayOrderId: "order_100",
  keyId: "rzp_test_public",
  amountPaise: 125000,
  currency: "USD",
  customerName: "Mira Stone",
  customerEmail: "mira@example.com",
  customerPhone: "+14165550100",
};

afterEach(() => {
  delete window.Razorpay;
  document.querySelectorAll('script[src="https://checkout.razorpay.com/v1/checkout.js"]').forEach((script) => script.remove());
});

describe("Razorpay helpers", () => {
  it("detects mock keys only outside production", () => {
    expect(isMockPayment({ ...session, keyId: "rzp_mock_local" })).toBe(true);
    expect(isMockPayment(session)).toBe(false);
    const previous = process.env.NODE_ENV;
    vi.stubEnv("NODE_ENV", "production");
    expect(isMockPayment({ ...session, keyId: "rzp_mock_local" })).toBe(false);
    vi.stubEnv("NODE_ENV", previous);
  });

  it("rejects script load failures and missing checkout constructors", async () => {
    const failed = openRazorpay(session, "Luxandor");
    const script = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]')!;
    script.dispatchEvent(new Event("error"));
    await expect(failed).rejects.toThrow("Couldn’t open the payment window. Check your internet connection and try again.");
    script.remove();

    const missing = openRazorpay(session, "Luxandor");
    const retryScript = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]')!;
    retryScript.dispatchEvent(new Event("load"));
    await expect(missing).rejects.toThrow("Couldn’t open the payment window. Please try again.");
  });

  it("maps successful Razorpay responses and resolves modal dismissal as null", async () => {
    let options: Record<string, unknown> | undefined;
    const on = vi.fn();
    const open = vi.fn();
    class FakeRazorpay {
      constructor(received: Record<string, unknown>) {
        options = received;
      }
      on = on;
      open = open;
    }
    window.Razorpay = FakeRazorpay;

    const confirmed = openRazorpay(session, "Luxandor");
    await Promise.resolve();
    expect(options).toMatchObject({
      amount: session.amountPaise,
      currency: session.currency,
      order_id: session.razorpayOrderId,
      name: "Luxandor",
      prefill: { name: "Mira Stone", email: "mira@example.com", contact: "+14165550100" },
    });
    expect(open).toHaveBeenCalled();
    const handler = options?.handler;
    if (typeof handler !== "function") throw new Error("Missing Razorpay handler");
    handler({
      razorpay_order_id: "order_100",
      razorpay_payment_id: "payment_1",
      razorpay_signature: "signature_1",
    });
    await expect(confirmed).resolves.toEqual({
      razorpayOrderId: "order_100",
      razorpayPaymentId: "payment_1",
      razorpaySignature: "signature_1",
    });

    const dismissed = openRazorpay({ ...session, customerName: undefined, customerEmail: undefined, customerPhone: undefined, prefill: { name: "Guest", email: "guest@example.com", contact: null } }, "Luxandor");
    await Promise.resolve();
    const modal = options?.modal as { ondismiss?: () => void };
    modal.ondismiss?.();
    await expect(dismissed).resolves.toBeNull();
    expect(options?.prefill).toEqual({ name: "Guest", email: "guest@example.com", contact: undefined });
    expect(on).toHaveBeenCalledWith("payment.failed", expect.any(Function));
  });
});
