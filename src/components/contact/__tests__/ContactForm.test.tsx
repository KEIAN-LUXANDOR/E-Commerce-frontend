import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ContactForm } from "@/components/contact/ContactForm";
import { ApiError } from "@/lib/api/client";

const mocks = vi.hoisted(() => ({
  sendContactMessage: vi.fn(),
  showToast: vi.fn(),
  useSession: vi.fn(),
}));

vi.mock("@/lib/api/support", () => ({ sendContactMessage: mocks.sendContactMessage }));
vi.mock("@/lib/stores", () => ({ showToast: mocks.showToast }));
vi.mock("@/lib/session", () => ({
  sessionStore: { useSession: mocks.useSession },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.sendContactMessage.mockResolvedValue(undefined);
  mocks.useSession.mockReturnValue({
    user: { fullName: "Riya Shah", email: "riya@example.com" },
  });
});

function fillContactMessage() {
  fireEvent.change(screen.getByLabelText("Phone (optional)"), { target: { value: " 555-0101 " } });
  fireEvent.change(screen.getByLabelText("Order number (optional)"), { target: { value: " ORD-42 " } });
  fireEvent.change(screen.getByLabelText("Subject"), { target: { value: " Delivery question " } });
  fireEvent.change(screen.getByLabelText("Message"), { target: { value: " Please update me. " } });
}

describe("ContactForm", () => {
  it("uses the signed-in customer details, sends trimmed data, and resets message fields", async () => {
    render(<ContactForm />);
    expect(screen.getByLabelText("Name")).toHaveValue("Riya Shah");
    expect(screen.getByLabelText("Email")).toHaveValue("riya@example.com");
    fireEvent.change(screen.getByLabelText("Website"), { target: { value: "bot.example" } });
    fillContactMessage();
    fireEvent.click(screen.getByRole("button", { name: "Send Message" }));

    await waitFor(() => expect(mocks.sendContactMessage).toHaveBeenCalledWith({
      name: "Riya Shah",
      email: "riya@example.com",
      phone: "555-0101",
      subject: "Delivery question",
      orderNumber: "ORD-42",
      message: "Please update me.",
      website: "bot.example",
    }));
    expect(mocks.showToast).toHaveBeenCalledWith("Message sent successfully", { tone: "success" });
    expect(screen.getByLabelText("Subject")).toHaveValue("");
    expect(screen.getByLabelText("Order number (optional)")).toHaveValue("");
    expect(screen.getByLabelText("Message")).toHaveValue("");
    expect(screen.getByLabelText("Name")).toHaveValue("Riya Shah");
  });

  it("renders API field errors and a general unexpected failure", async () => {
    mocks.sendContactMessage.mockRejectedValueOnce(new ApiError({
      status: 400,
      detail: "Please correct the marked fields.",
      errors: [
        { field: "email", message: "Use a valid email address." },
        { field: "message", message: "Message is too short." },
      ],
    }));
    render(<ContactForm />);
    fillContactMessage();
    fireEvent.click(screen.getByRole("button", { name: "Send Message" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Please correct the marked fields.");
    expect(screen.getByText("Use a valid email address.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Message is too short.")).toBeInTheDocument();

    mocks.sendContactMessage.mockRejectedValueOnce(new Error("network error"));
    fireEvent.click(screen.getByRole("button", { name: "Send Message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("An unexpected error occurred.");
  });

  it("supports guests and displays the default API error when no detail is supplied", async () => {
    mocks.useSession.mockReturnValue({ user: null });
    mocks.sendContactMessage.mockRejectedValueOnce(new ApiError({ status: 500 }));
    render(<ContactForm />);

    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Email")).toHaveValue("");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Guest" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "guest@example.com" } });
    fillContactMessage();
    fireEvent.click(screen.getByRole("button", { name: "Send Message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Failed to send message.");
  });
});
