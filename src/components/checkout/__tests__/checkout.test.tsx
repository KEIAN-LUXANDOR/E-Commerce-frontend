import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ORDER_STATUS_LABEL } from "@/lib/types/order";

const mocks = vi.hoisted(() => ({
  session: {
    status: "unauthenticated" as string,
    user: null as null | { fullName: string; email: string; emailVerified: boolean },
  },
  market: {
    country: { name: "India" },
    countryCode: "IN",
    hydrated: true,
  },
  cart: {
    items: [{ variantId: "variant-1", available: true, pricePaise: 100_000 }],
    itemCount: 1,
    hasUnavailableItems: false,
  },
  checkoutAvailable: vi.fn(() => true),
  routerPush: vi.fn(),
  syncGuestCartToServer: vi.fn(),
  fetchServerCart: vi.fn(),
  getUnresolvedGuestCartIds: vi.fn(() => [] as string[]),
  removeUnresolvedGuestCartItem: vi.fn(),
  resendVerification: vi.fn(),
  createOrder: vi.fn(),
  createAddress: vi.fn(),
  getAddresses: vi.fn(),
  pay: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.routerPush }),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: import("react").ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("@/lib/session", () => ({
  sessionStore: { useSession: () => mocks.session },
}));

vi.mock("@/components/market/MarketProvider", () => ({
  useMarket: () => mocks.market,
}));

vi.mock("@/lib/market/rollout", () => ({
  isOnlineCheckoutAvailable: mocks.checkoutAvailable,
}));

vi.mock("@/lib/shop/cart", () => ({
  syncGuestCartToServer: mocks.syncGuestCartToServer,
  useCart: () => mocks.cart,
  fetchServerCart: mocks.fetchServerCart,
  getUnresolvedGuestCartIds: mocks.getUnresolvedGuestCartIds,
  removeUnresolvedGuestCartItem: mocks.removeUnresolvedGuestCartItem,
}));

vi.mock("@/lib/api/auth", () => ({
  resendVerification: mocks.resendVerification,
}));

vi.mock("@/lib/api/orders", () => ({
  createOrder: mocks.createOrder,
}));

vi.mock("@/lib/api/addresses", () => ({
  createAddress: mocks.createAddress,
  getAddresses: mocks.getAddresses,
}));

vi.mock("@/components/checkout/address-selector", () => ({
  AddressSelector: ({ onNewAddress }: {
    onNewAddress: (request: { fullName: string; phone: string; line1: string; city: string; state: string; pincode: string }) => Promise<unknown>;
  }) => (
    <button
      type="button"
      onClick={() => void onNewAddress({
        fullName: "Riya Shah",
        phone: "9876543210",
        line1: "1 Diamond Lane",
        city: "Surat",
        state: "Gujarat",
        pincode: "395006",
      })}
    >
      Save test address
    </button>
  ),
}));

vi.mock("@/components/checkout/CartView", () => ({
  CartView: () => <div data-testid="cart-view" />,
}));

vi.mock("@/components/orders/PayNow", () => ({
  usePayment: () => ({
    pay: mocks.pay,
    busy: false,
    error: null,
    mockDialog: null,
  }),
}));

vi.mock("@/lib/auth/devVerifiedAccounts", () => ({
  isDevVerifiedAccount: () => false,
}));

const address = {
  id: "address-1",
  fullName: "Riya Shah",
  phone: "9876543210",
  line1: "1 Diamond Lane",
  city: "Surat",
  state: "Gujarat",
  pincode: "395006",
  countryCode: "IN",
  defaultAddress: true,
};

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  mocks.session.status = "unauthenticated";
  mocks.session.user = null;
  mocks.market.country = { name: "India" };
  mocks.market.countryCode = "IN";
  mocks.market.hydrated = true;
  mocks.checkoutAvailable.mockReturnValue(true);
  mocks.syncGuestCartToServer.mockResolvedValue({ migrated: 0, failed: 0, failedIds: [] });
  mocks.fetchServerCart.mockResolvedValue(mocks.cart);
  mocks.getUnresolvedGuestCartIds.mockReturnValue([]);
  mocks.resendVerification.mockResolvedValue({ message: "sent" });
  mocks.getAddresses.mockResolvedValue([address]);
  mocks.createAddress.mockResolvedValue(address);
  mocks.createOrder.mockResolvedValue({ orderNumber: "KL/100001" });
  mocks.pay.mockResolvedValue(true);
});

describe("checkout order state", () => {
  it("keeps payment-pending orders distinct from paid orders", () => {
    expect(ORDER_STATUS_LABEL.PENDING_PAYMENT).toMatch(/payment/i);
    expect(ORDER_STATUS_LABEL.PAID).toMatch(/paid/i);
  });

  it("shows market preparation and concierge states", async () => {
    mocks.market.hydrated = false;
    const { CheckoutFlow } = await import("@/components/checkout/CheckoutFlow");
    const view = render(<CheckoutFlow />);

    expect(screen.getByText("Preparing your shopping region…")).toBeInTheDocument();
    view.unmount();

    mocks.market.hydrated = true;
    mocks.market.countryCode = "US";
    mocks.market.country = { name: "United States" };
    mocks.checkoutAvailable.mockReturnValue(false);
    const next = await import("@/components/checkout/CheckoutFlow");
    render(<next.CheckoutFlow />);

    expect(screen.getByRole("heading", { name: "Let us arrange delivery to United States." })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue browsing" })).toHaveAttribute("href", "/diamonds");
    expect(mocks.getAddresses).not.toHaveBeenCalled();
  });

  it("shows sign-in and account-loading states", async () => {
    const { CheckoutFlow } = await import("@/components/checkout/CheckoutFlow");
    const view = render(<CheckoutFlow />);

    expect(screen.getByRole("heading", { name: "Sign in to continue" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login?next=%2Fcheckout");
    view.unmount();

    mocks.session.status = "loading";
    render(<CheckoutFlow />);
    expect(screen.getByText("Checking account status…")).toBeInTheDocument();
  });

  it("loads checkout, creates a new address, and completes order navigation", async () => {
    mocks.session.status = "authenticated";
    mocks.session.user = { fullName: "Riya Shah", email: "riya@example.com", emailVerified: true };
    mocks.pay.mockResolvedValueOnce(false);
    const { CheckoutFlow } = await import("@/components/checkout/CheckoutFlow");
    render(<CheckoutFlow />);

    await screen.findByRole("button", { name: "Continue to Delivery Address" });
    expect(mocks.getAddresses).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Continue to Delivery Address" }));

    fireEvent.click(screen.getByRole("button", { name: "Save test address" }));
    await waitFor(() => expect(mocks.createAddress).toHaveBeenCalled());
    expect(mocks.createAddress).toHaveBeenCalledWith({
      fullName: "Riya Shah",
      phone: "9876543210",
      line1: "1 Diamond Lane",
      city: "Surat",
      state: "Gujarat",
      pincode: "395006",
    });

    fireEvent.click(screen.getByRole("button", { name: /Continue to Review & Payment/ }));
    fireEvent.click(screen.getByRole("button", { name: /Pay Now with Razorpay/ }));

    await waitFor(() => expect(mocks.routerPush).toHaveBeenCalledWith("/account/orders/KL%2F100001"));
    expect(mocks.createOrder).toHaveBeenCalledWith("address-1");
    expect(mocks.pay).toHaveBeenCalledWith("KL/100001");
  });

  it("shows load, order, and verification errors and can retry migration", async () => {
    mocks.session.status = "authenticated";
    mocks.session.user = { fullName: "Riya Shah", email: "riya@example.com", emailVerified: false };
    mocks.getAddresses.mockRejectedValueOnce(new Error("Address service offline"));
    const { CheckoutFlow } = await import("@/components/checkout/CheckoutFlow");
    const view = render(<CheckoutFlow />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Address service offline");
    view.unmount();

    mocks.getAddresses.mockResolvedValue([address]);
    mocks.syncGuestCartToServer.mockClear();
    mocks.syncGuestCartToServer
      .mockResolvedValueOnce({ migrated: 0, failed: 1, failedIds: ["sold-out-variant"] })
      .mockResolvedValueOnce({ migrated: 0, failed: 0, failedIds: [] });
    render(<CheckoutFlow />);

    expect(await screen.findByRole("status")).toHaveTextContent("1 item could not be moved");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(mocks.syncGuestCartToServer).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Resend Verification Email" }));
    expect(await screen.findByRole("button", { name: "Verification Email Sent" })).toBeInTheDocument();
  });

  it("reports failed order creation and lets shoppers remove unresolved guest items", async () => {
    mocks.session.status = "authenticated";
    mocks.session.user = { fullName: "Riya Shah", email: "riya@example.com", emailVerified: true };
    mocks.syncGuestCartToServer.mockResolvedValue({
      migrated: 0,
      failed: 1,
      failedIds: ["sold-out-variant"],
    });
    mocks.getUnresolvedGuestCartIds.mockReturnValue([]);
    mocks.createOrder.mockRejectedValueOnce(new Error("Order service offline"));
    const { CheckoutFlow } = await import("@/components/checkout/CheckoutFlow");
    render(<CheckoutFlow />);

    expect(await screen.findByRole("status")).toHaveTextContent("sold out or become unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(mocks.removeUnresolvedGuestCartItem).toHaveBeenCalledWith("sold-out-variant");
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "Continue to Delivery Address" }));
    fireEvent.click(screen.getByRole("button", { name: /Continue to Review & Payment/ }));
    fireEvent.click(screen.getByRole("button", { name: /Pay Now with Razorpay/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Order service offline");
  });
});
