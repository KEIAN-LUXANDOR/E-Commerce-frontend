import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminReturnDetail } from "@/components/admin/AdminReturnDetail";
import type { AdminReturn } from "@/lib/types/admin";

const mocks = vi.hoisted(() => ({
  query: { data: undefined as unknown, error: undefined as string | undefined, loading: false, off: false, reload: vi.fn() },
  actOnAdminReturn: vi.fn(),
  getAdminReturn: vi.fn(),
  isEnabled: vi.fn(() => true),
}));

vi.mock("@/components/admin/AdminBits", () => ({
  AdminHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
  ErrorNote: ({ message }: { message: string }) => <p role="alert">{message}</p>,
  Loading: () => <p role="status">Loading return</p>,
  NotConnected: () => <p>Backend unavailable</p>,
  useAdminQuery: () => mocks.query,
}));
vi.mock("@/config/features", () => ({ isEnabled: mocks.isEnabled }));
vi.mock("@/lib/api/admin", () => ({
  actOnAdminReturn: mocks.actOnAdminReturn,
  getAdminReturn: mocks.getAdminReturn,
}));

const returnRequest: AdminReturn = {
  id: "return-1",
  returnNumber: "RET1001",
  orderNumber: "KL1001",
  status: "REQUESTED",
  reason: "Changed my mind",
  details: "Stone is not the expected colour",
  requestedAt: "2026-11-20T12:00:00Z",
  customerName: "Mira Shah",
  customerEmail: "mira@example.com",
  items: [],
  refundPaise: null,
  shipment: null,
  history: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.query.data = returnRequest;
  mocks.query.error = undefined;
  mocks.query.loading = false;
  mocks.query.off = false;
  mocks.isEnabled.mockReturnValue(true);
  mocks.actOnAdminReturn.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AdminReturnDetail", () => {
  it("shows a requested return and sends approve/reject actions", async () => {
    render(<AdminReturnDetail returnId="return-1" />);
    expect(screen.getByRole("heading", { name: "Return RET1001" })).toBeInTheDocument();
    expect(screen.getByText("Mira Shah · mira@example.com")).toBeInTheDocument();
    expect(screen.getByText("Stone is not the expected colour")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(mocks.actOnAdminReturn).toHaveBeenCalledWith("return-1", "approve", {}));
    expect(mocks.query.reload).toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Rejection note"), { target: { value: "  Seal was opened  " } });
    fireEvent.submit(screen.getByRole("button", { name: "Reject" }).closest("form")!);
    await waitFor(() => expect(mocks.actOnAdminReturn).toHaveBeenLastCalledWith(
      "return-1",
      "reject",
      { note: "Seal was opened" },
    ));
  });

  it("supports received/refund actions and validates the refund amount", async () => {
    mocks.query.data = { ...returnRequest, status: "APPROVED" };
    const { rerender } = render(<AdminReturnDetail returnId="return-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Mark received" }));
    await waitFor(() => expect(mocks.actOnAdminReturn).toHaveBeenCalledWith("return-1", "receive", {}));

    mocks.query.data = { ...returnRequest, status: "RECEIVED" };
    rerender(<AdminReturnDetail returnId="return-1" />);
    const form = screen.getByRole("button", { name: "Record refund" }).closest("form")!;
    fireEvent.change(screen.getByLabelText("Refund amount in US dollars"), { target: { value: "0" } });
    fireEvent.submit(form);
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a refund amount greater than zero.");
    expect(mocks.actOnAdminReturn).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText("Refund amount in US dollars"), { target: { value: "12.34" } });
    fireEvent.submit(form);
    await waitFor(() => expect(mocks.actOnAdminReturn).toHaveBeenLastCalledWith(
      "return-1",
      "refund",
      { refundPaise: 1234 },
    ));
  });

  it("reports failed actions and handles disabled or missing return data", async () => {
    mocks.actOnAdminReturn.mockRejectedValueOnce(new Error("Refund service unavailable"));
    mocks.query.data = { ...returnRequest, status: "APPROVED" };
    const { rerender } = render(<AdminReturnDetail returnId="return-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Mark received" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Refund service unavailable");

    mocks.isEnabled.mockReturnValue(false);
    mocks.query.data = returnRequest;
    rerender(<AdminReturnDetail returnId="return-1" />);
    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();

    mocks.query.data = undefined;
    rerender(<AdminReturnDetail returnId="return-1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Return request not found.");
  });
});
