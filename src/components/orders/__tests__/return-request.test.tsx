import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReturnRequest } from "@/components/orders/ReturnRequest";
import { isEnabled } from "@/config/features";
import { requestReturn } from "@/lib/api/orders";

vi.mock("@/config/features", () => ({ isEnabled: vi.fn() }));
vi.mock("@/lib/api/orders", () => ({ requestReturn: vi.fn() }));

const enabled = vi.mocked(isEnabled);
const submitReturn = vi.mocked(requestReturn);

beforeEach(() => {
  enabled.mockReturnValue(true);
  submitReturn.mockReset();
});

describe("ReturnRequest", () => {
  it("submits selected reason and trimmed details, then calls onDone", async () => {
    const onDone = vi.fn();
    submitReturn.mockResolvedValue({ returnNumber: "R-1", status: "REQUESTED", requestedAt: "" });
    render(<ReturnRequest orderId="KL-1" onDone={onDone} />);

    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "DEFECTIVE" } });
    fireEvent.change(screen.getByLabelText("Details"), { target: { value: "  Loose setting  " } });
    fireEvent.click(screen.getByRole("button", { name: "Submit return request" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Return request submitted");
    expect(submitReturn).toHaveBeenCalledWith("KL-1", { reason: "DEFECTIVE", details: "Loose setting" });
    expect(onDone).toHaveBeenCalledOnce();
  });

  it("requires a reason and details before submission", () => {
    render(<ReturnRequest orderId="KL-1" />);
    expect(screen.getByRole("button", { name: "Submit return request" })).toBeDisabled();
    expect(submitReturn).not.toHaveBeenCalled();
  });

  it("reports API errors and permits another submission", async () => {
    submitReturn.mockRejectedValueOnce(new Error("Return service unavailable"));
    render(<ReturnRequest orderId="KL-1" />);
    fireEvent.change(screen.getByLabelText("Reason"), { target: { value: "CHANGED_MIND" } });
    fireEvent.change(screen.getByLabelText("Details"), { target: { value: "Changed my mind" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit return request" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Return service unavailable");
    await waitFor(() => expect(screen.getByRole("button", { name: "Submit return request" })).toBeEnabled());
  });

  it("disables online return form when the feature is off", () => {
    enabled.mockReturnValue(false);
    render(<ReturnRequest orderId="KL-1" />);
    expect(screen.getByText("Online returns are not available yet")).toBeInTheDocument();
    expect(screen.getByLabelText("Reason")).toBeDisabled();
    expect(screen.getByLabelText("Details")).toBeDisabled();
  });
});
