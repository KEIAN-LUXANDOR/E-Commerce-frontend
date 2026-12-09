import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NewsletterForm } from "@/components/layout/NewsletterForm";

const mocks = vi.hoisted(() => ({
  isEnabled: vi.fn(() => true),
  subscribeNewsletter: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock("@/config/features", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/api/support", () => ({ subscribeNewsletter: mocks.subscribeNewsletter }));
vi.mock("@/lib/stores", () => ({ showToast: mocks.showToast }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isEnabled.mockReturnValue(true);
  mocks.subscribeNewsletter.mockResolvedValue(undefined);
});

describe("NewsletterForm", () => {
  it("validates email and consent before subscribing and resets on success", async () => {
    render(<NewsletterForm />);
    const email = screen.getByLabelText("Email address");
    const form = screen.getByRole("button", { name: "Subscribe" }).closest("form")!;

    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.submit(form);
    expect(screen.getByText("Enter a valid email address like name@example.com.")).toBeInTheDocument();
    expect(mocks.subscribeNewsletter).not.toHaveBeenCalled();

    fireEvent.change(email, { target: { value: "  Mira@example.com  " } });
    fireEvent.submit(form);
    expect(screen.getByText("Please agree to receive updates about new certified diamonds.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.subscribeNewsletter).toHaveBeenCalledWith("Mira@example.com"));
    expect(mocks.showToast).toHaveBeenCalledWith(
      "Thank you for subscribing. You will receive private notifications when new stones arrive.",
      { tone: "success" },
    );
    expect(email).toHaveValue("");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
  });

  it("shows service errors and explains when subscriptions are disabled", async () => {
    mocks.subscribeNewsletter
      .mockRejectedValueOnce(new Error("Newsletter unavailable"))
      .mockRejectedValueOnce("untyped error");
    const { unmount } = render(<NewsletterForm />);
    const email = screen.getByLabelText("Email address");
    const form = screen.getByRole("button", { name: "Subscribe" }).closest("form")!;
    fireEvent.change(email, { target: { value: "mira@example.com" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.submit(form);
    expect(await screen.findByText("Newsletter unavailable")).toBeInTheDocument();
    fireEvent.submit(form);
    expect(await screen.findByText("Could not subscribe. Please try again.")).toBeInTheDocument();

    mocks.isEnabled.mockReturnValue(false);
    unmount();
    render(<NewsletterForm />);
    expect(screen.getByText(/Private Dispatch alerts are scheduled/)).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeDisabled();
    fireEvent.submit(screen.getByRole("button", { name: "Subscribe" }).closest("form")!);
    expect(screen.getByText(/Online newsletter subscription will open/)).toBeInTheDocument();
  });
});
