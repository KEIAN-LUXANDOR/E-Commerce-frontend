import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate, formatDateTime, PaymentCountdown } from "@/components/orders/OrderBits";

afterEach(() => {
  vi.useRealTimers();
});

describe("order date formatting", () => {
  it("formats operational dates in India time", () => {
    const date = "2026-10-28T00:00:00.000Z";
    expect(formatDate(date)).toBe("28 Oct 2026");
    expect(formatDateTime(date)).toContain("28 Oct 2026");
  });
});

describe("PaymentCountdown", () => {
  it("counts down and expires once", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const onExpire = vi.fn();
    render(<PaymentCountdown expiresAt="2026-01-01T00:00:02Z" onExpire={onExpire} />);

    expect(screen.getByText("0:02")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("0:01")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("Payment time expired")).toBeInTheDocument();
    expect(onExpire).toHaveBeenCalledOnce();
    act(() => vi.advanceTimersByTime(3000));
    expect(onExpire).toHaveBeenCalledOnce();
  });
});
