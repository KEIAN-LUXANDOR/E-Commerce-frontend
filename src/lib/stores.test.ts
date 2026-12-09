import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dismissToast, miniCartOpenStore, showToast, toastStore } from "@/lib/stores";

afterEach(() => {
  dismissToast();
  miniCartOpenStore.close();
  vi.useRealTimers();
});

describe("shared UI stores", () => {
  it("publishes toast changes and dismisses the active toast", () => {
    const { result } = renderHook(() => toastStore.useToast());

    act(() => showToast("Saved", { tone: "success" }));
    expect(result.current).toMatchObject({ message: "Saved", tone: "success" });

    act(() => dismissToast());
    expect(result.current).toBeNull();
  });

  it("replaces toast timers without clearing a newer toast", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => toastStore.useToast());

    act(() => showToast("First"));
    act(() => vi.advanceTimersByTime(2000));
    act(() => showToast("Second", { tone: "error" }));
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current?.message).toBe("Second");

    act(() => vi.advanceTimersByTime(2000));
    expect(result.current).toBeNull();
  });

  it("opens, closes, and sets the mini-cart state", () => {
    const { result } = renderHook(() => miniCartOpenStore.useValue());

    act(() => miniCartOpenStore.open());
    expect(result.current).toBe(true);

    act(() => miniCartOpenStore.set(false));
    expect(result.current).toBe(false);

    act(() => miniCartOpenStore.open());
    act(() => miniCartOpenStore.close());
    expect(result.current).toBe(false);
  });
});
