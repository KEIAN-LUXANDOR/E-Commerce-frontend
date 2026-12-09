import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminEnquiries } from "@/components/admin/AdminEnquiries";
import type { AdminContactMessage, AdminEnquiry, ContactMessageStats, Paged } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  getContactMessage: vi.fn(),
  getContactMessageStats: vi.fn(),
  listContactMessages: vi.fn(),
  listEnquiries: vi.fn(),
  markContactMessageHandled: vi.fn(),
  setEnquiryStatus: vi.fn(),
}));

vi.mock("@/lib/api/admin", () => ({
  CONTACT_MESSAGES_UPDATED_EVENT: "admin-contact-messages-updated",
  getContactMessage: mocks.getContactMessage,
  getContactMessageStats: mocks.getContactMessageStats,
  listContactMessages: mocks.listContactMessages,
  listEnquiries: mocks.listEnquiries,
  markContactMessageHandled: mocks.markContactMessageHandled,
  setEnquiryStatus: mocks.setEnquiryStatus,
}));
vi.mock("@/config/features", () => ({
  isEnabled: () => true,
}));
vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

const stats: ContactMessageStats = { newMessages: 2, totalMessages: 21 };
const contactMessage: AdminContactMessage = {
  id: "message-1",
  name: "Riya Shah",
  email: "riya+orders@example.com",
  phone: "+919876543210",
  subject: "Delivery update",
  orderNumber: "ORD-100",
  message: "Please share the delivery estimate.",
  status: "NEW",
  createdAt: "2026-10-12T10:30:00Z",
};
const messagePage: Paged<AdminContactMessage> = {
  items: [contactMessage],
  page: 0,
  size: 20,
  totalItems: 21,
  totalPages: 2,
};
const detailedMessage: AdminContactMessage = {
  ...contactMessage,
  message: "Please share the delivery estimate.\nI can be reached after 5 PM.",
};
const enquiry: AdminEnquiry = {
  id: "enquiry-1",
  type: "DIAMOND_QUESTION",
  status: "NEW",
  fullName: "Asha Patel",
  email: "asha@example.com",
  phone: "",
  message: "Can I view this diamond in person?",
  productSlug: "oval-diamond",
  preferredDate: "2026-12-10",
  preferredTime: "AFTERNOON",
  createdAt: "2026-11-01T09:00:00Z",
};
const enquiryPage: Paged<AdminEnquiry> = {
  items: [enquiry],
  page: 0,
  size: 20,
  totalItems: 1,
  totalPages: 1,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getContactMessageStats.mockResolvedValue(stats);
  mocks.listContactMessages.mockResolvedValue(messagePage);
  mocks.listEnquiries.mockResolvedValue(enquiryPage);
  mocks.getContactMessage.mockResolvedValue(detailedMessage);
  mocks.markContactMessageHandled.mockResolvedValue(undefined);
  mocks.setEnquiryStatus.mockResolvedValue(enquiry);
});

describe("AdminEnquiries", () => {
  it("lists and filters contact messages with pagination", async () => {
    render(<AdminEnquiries />);

    expect(await screen.findByText("Riya Shah · Delivery update")).toBeInTheDocument();
    expect(screen.getByText(/21 total · 2 new/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Contact messages/ })).toHaveAttribute("aria-selected", "true");
    expect(mocks.listContactMessages).toHaveBeenCalledWith({ status: "NEW", page: 0, size: 20 });
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(mocks.listContactMessages).toHaveBeenCalledWith({ status: "NEW", page: 1, size: 20 }));
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Show new messages only"));
    await waitFor(() => expect(mocks.listContactMessages).toHaveBeenCalledWith({ status: undefined, page: 0, size: 20 }));
    expect(screen.getByLabelText("Show new messages only")).not.toBeChecked();
  });

  it("opens a message, encodes contact links, marks it handled, reloads counts, and broadcasts refresh", async () => {
    const updatedEvent = vi.fn();
    window.addEventListener("admin-contact-messages-updated", updatedEvent);
    render(<AdminEnquiries />);
    await screen.findByText("Riya Shah · Delivery update");

    fireEvent.click(screen.getByRole("button", { name: "View message" }));
    expect(await screen.findByRole("heading", { name: "Message details" })).toBeInTheDocument();
    expect(mocks.getContactMessage).toHaveBeenCalledWith("message-1");
    expect(screen.getByRole("link", { name: "riya+orders@example.com" })).toHaveAttribute(
      "href",
      "mailto:riya%2Borders%40example.com",
    );
    expect(screen.getByRole("link", { name: "+919876543210" })).toHaveAttribute("href", "tel:+919876543210");
    expect(screen.getByText("ORD-100")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark as handled" }));
    await waitFor(() => expect(mocks.markContactMessageHandled).toHaveBeenCalledWith("message-1"));
    expect(await screen.findByText("Riya Shah · HANDLED")).toBeInTheDocument();
    expect(mocks.listContactMessages).toHaveBeenCalledTimes(2);
    expect(mocks.getContactMessageStats).toHaveBeenCalledTimes(2);
    expect(updatedEvent).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("heading", { name: "Message details" })).not.toBeInTheDocument();
    window.removeEventListener("admin-contact-messages-updated", updatedEvent);
  });

  it("shows detail and action failures without hiding the selected message", async () => {
    mocks.getContactMessage.mockRejectedValueOnce(new Error("Detail service offline"));
    render(<AdminEnquiries />);
    await screen.findByText("Riya Shah · Delivery update");

    fireEvent.click(screen.getByRole("button", { name: "View message" }));
    expect(await screen.findByText("Detail service offline")).toBeInTheDocument();

    mocks.getContactMessage.mockResolvedValueOnce(detailedMessage);
    fireEvent.click(screen.getByRole("button", { name: "View message" }));
    expect(await screen.findByRole("button", { name: "Mark as handled" })).toBeInTheDocument();

    mocks.markContactMessageHandled.mockRejectedValueOnce(new Error("Could not update message"));
    fireEvent.click(screen.getByRole("button", { name: "Mark as handled" }));
    expect(await screen.findByText("Could not update message")).toBeInTheDocument();
  });

  it("loads consultation enquiries, filters status, links the diamond, and handles status updates", async () => {
    render(<AdminEnquiries />);
    fireEvent.click(screen.getByRole("tab", { name: "Consultations & viewings" }));

    expect(await screen.findByText("Asha Patel · DIAMOND QUESTION")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View diamond" })).toHaveAttribute("href", "/diamond/oval-diamond");
    expect(screen.getByText("Requested viewing: 2026-12-10 · afternoon")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Email" })).toHaveAttribute("href", "mailto:asha%40example.com");
    expect(screen.getByRole("tab", { name: "Consultations & viewings" })).toHaveAttribute("aria-selected", "true");

    fireEvent.change(screen.getByLabelText("Filter by status"), { target: { value: "IN_PROGRESS" } });
    await waitFor(() => expect(mocks.listEnquiries).toHaveBeenCalledWith({ status: "IN_PROGRESS" }));

    mocks.setEnquiryStatus.mockRejectedValueOnce(new Error("Status update failed"));
    fireEvent.change(screen.getByLabelText("Status for Asha Patel"), { target: { value: "DONE" } });
    expect(await screen.findByText("Status update failed")).toBeInTheDocument();

    mocks.setEnquiryStatus.mockResolvedValueOnce(enquiry);
    fireEvent.change(screen.getByLabelText("Status for Asha Patel"), { target: { value: "IN_PROGRESS" } });
    await waitFor(() => expect(mocks.setEnquiryStatus).toHaveBeenCalledWith("enquiry-1", "IN_PROGRESS"));
    expect(mocks.listEnquiries).toHaveBeenCalledWith({ status: "IN_PROGRESS" });
  });

  it("renders empty messages and enquiry lists", async () => {
    mocks.listContactMessages.mockResolvedValueOnce({ ...messagePage, items: [], totalPages: 0, totalItems: 0 });
    const view = render(<AdminEnquiries />);
    expect(await screen.findByText("No contact messages found.")).toBeInTheDocument();

    mocks.listEnquiries.mockResolvedValueOnce({ ...enquiryPage, items: [], totalPages: 0, totalItems: 0 });
    fireEvent.click(screen.getByRole("tab", { name: "Consultations & viewings" }));
    expect(await screen.findByText("No enquiries found.")).toBeInTheDocument();
    view.unmount();
  });
});
