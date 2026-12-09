import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PayNow } from "@/components/orders/PayNow";
import { isEnabled } from "@/config/features";
import { confirmPayment, startPayment } from "@/lib/api/orders";
import { isMockPayment, openRazorpay } from "@/lib/payments/razorpay";

const push = vi.fn();

vi.mock("@/config/features", () => ({ isEnabled: vi.fn() }));
vi.mock("@/lib/api/orders", () => ({ confirmPayment: vi.fn(), startPayment: vi.fn() }));
vi.mock("@/lib/payments/razorpay", () => ({ isMockPayment: vi.fn(), openRazorpay: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, title, children }: { open: boolean; title: string; children: React.ReactNode }) =>
    open ? <div role="dialog" aria-label={title}>{children}</div> : null,
}));

const enabled = vi.mocked(isEnabled);
const start = vi.mocked(startPayment);
const confirm = vi.mocked(confirmPayment);
const isMock = vi.mocked(isMockPayment);
const open = vi.mocked(openRazorpay);

beforeEach(() => {
  enabled.mockReturnValue(true);
  start.mockReset();
  confirm.mockReset();
  open.mockReset();
  isMock.mockReset();
  push.mockReset();
});

describe("PayNow", () => {
  it("shows secure price and unavailable state when payments are disabled", () => {
    enabled.mockReturnValue(false);
    render(<PayNow orderNumber="KL-1" totalPaise={185000} />);
    expect(screen.getByRole("button", { name: /Pay \$1,850 Securely/ })).toBeDisabled();
    expect(screen.getByText("Online payment is currently unavailable.")).toBeInTheDocument();
  });

  it("surfaces payment-start errors", async () => {
    start.mockRejectedValue(new Error("Payment service unavailable"));
    render(<PayNow orderNumber="KL-1" totalPaise={185000} />);
    fireEvent.click(screen.getByRole("button", { name: /Pay \$1,850 Securely/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Payment service unavailable");
  });

  it("reports when the shopper closes Razorpay", async () => {
    start.mockResolvedValue({
      keyId: "rzp_live_public",
      razorpayOrderId: "rzp-order",
      amountPaise: 185000,
      currency: "USD",
      orderNumber: "KL-1",
    });
    isMock.mockReturnValue(false);
    open.mockResolvedValue(null);
    render(<PayNow orderNumber="KL-1" totalPaise={185000} />);
    fireEvent.click(screen.getByRole("button", { name: /Pay \$1,850 Securely/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Payment window closed");
  });

  it("confirms successful development payments and navigates to receipt", async () => {
    start.mockResolvedValue({
      keyId: "rzp_mock_public",
      razorpayOrderId: "rzp-order",
      amountPaise: 185000,
      currency: "USD",
      orderNumber: "KL/1",
    });
    isMock.mockReturnValue(true);
    confirm.mockResolvedValue({ paymentStatus: "PAID", orderNumber: "KL/1", message: "Paid" });
    render(<PayNow orderNumber="KL/1" totalPaise={185000} />);
    fireEvent.click(screen.getByRole("button", { name: /Pay \$1,850 Securely/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Payment Succeeds" }));

    await waitFor(() => expect(confirm).toHaveBeenCalledWith("KL/1", {
      razorpayOrderId: "rzp-order",
      razorpayPaymentId: "pay_mock_ok",
      razorpaySignature: "mock_signature_ok",
    }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/checkout/success?order=KL%2F1"));
  });
});
