import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactPage from "@/app/contact/page";

const mocks = vi.hoisted(() => ({
  sendContactMessage: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock("@/lib/api/support", () => ({
  sendContactMessage: mocks.sendContactMessage,
}));

vi.mock("@/lib/stores", () => ({
  showToast: mocks.showToast,
}));

function fillContactForm() {
  fireEvent.change(screen.getByLabelText(/Subject/), {
    target: { value: "General gemological consultation" },
  });
  fireEvent.change(screen.getByLabelText(/Full Name/), { target: { value: "  Mira Shah  " } });
  fireEvent.change(screen.getByLabelText(/Email Address/), { target: { value: " mira@example.com " } });
  fireEvent.change(screen.getByLabelText(/Mobile Number/), { target: { value: " 555 1000 " } });
  fireEvent.change(screen.getByLabelText(/Order Number/), { target: { value: " KL1001 " } });
  fireEvent.change(screen.getByLabelText(/Inquiry or Viewing Notes/), { target: { value: "  Please advise.  " } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.sendContactMessage.mockResolvedValue(undefined);
});

describe("ContactPage", () => {
  it("submits normalized inquiry details and can start another message", async () => {
    render(<ContactPage />);
    fillContactForm();
    fireEvent.submit(screen.getByRole("button", { name: "Submit Consultation Request" }).closest("form")!);

    await screen.findByRole("heading", { name: "Inquiry Received" });
    expect(mocks.sendContactMessage).toHaveBeenCalledWith({
      name: "Mira Shah",
      email: "mira@example.com",
      phone: "555 1000",
      subject: "General gemological consultation",
      orderNumber: "KL1001",
      message: "Please advise.",
      website: "",
    });
    expect(mocks.showToast).toHaveBeenCalledWith(
      "Your inquiry has been received. Our gemologist will contact you shortly.",
      { tone: "success" },
    );

    fireEvent.click(screen.getByRole("button", { name: "Send Another Message" }));
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("  Mira Shah  ");
    expect(screen.getByLabelText(/Subject/)).toHaveValue("");
    expect(screen.getByLabelText(/Order Number/)).toHaveValue("");
    expect(screen.getByLabelText(/Inquiry or Viewing Notes/)).toHaveValue("");
  });

  it("rejects incomplete inquiries and reports API failures", async () => {
    render(<ContactPage />);
    const form = screen.getByRole("button", { name: "Submit Consultation Request" }).closest("form")!;
    fireEvent.submit(form);
    expect(mocks.sendContactMessage).not.toHaveBeenCalled();
    expect(mocks.showToast).toHaveBeenCalledWith(
      "Please select a subject and provide your name, email, and message.",
      { tone: "error" },
    );

    mocks.sendContactMessage.mockRejectedValueOnce(new Error("Service unavailable"));
    fillContactForm();
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.showToast).toHaveBeenLastCalledWith("Service unavailable", { tone: "error" }));
    expect(screen.getByRole("button", { name: "Submit Consultation Request" })).toBeEnabled();

    mocks.sendContactMessage.mockRejectedValueOnce("network failure");
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.showToast).toHaveBeenLastCalledWith(
      "Unable to send inquiry. Please reach out via WhatsApp.",
      { tone: "error" },
    ));
  });
});
