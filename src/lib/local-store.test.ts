import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createLocalStore, createMemoryStore } from "@/lib/local-store";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("createLocalStore", () => {
  it("uses its initial value, persists updates, and supports functional updates", () => {
    const store = createLocalStore("local-test", { count: 0 });

    expect(store.read()).toEqual({ count: 0 });
    store.set({ count: 1 });
    store.set((current) => ({ count: current.count + 1 }));

    expect(store.read()).toEqual({ count: 2 });
    expect(localStorage.getItem("local-test")).toBe('{"count":2}');
  });

  it("falls back to the initial value when saved JSON is invalid", () => {
    localStorage.setItem("invalid-json", "{");
    const store = createLocalStore("invalid-json", ["fallback"]);

    expect(store.read()).toEqual(["fallback"]);
  });

  it("notifies subscribers and reacts only to matching storage events", () => {
    const store = createLocalStore<string[]>("shared-key", []);
    const { result } = renderHook(() => store.useValue());

    act(() => store.set(["one"]));
    expect(result.current).toEqual(["one"]);

    localStorage.setItem("shared-key", '["from-another-tab"]');
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: "another-key" })));
    expect(result.current).toEqual(["one"]);
    act(() => window.dispatchEvent(new StorageEvent("storage", { key: "shared-key" })));
    expect(result.current).toEqual(["from-another-tab"]);
  });

  it("keeps local store values in memory if browser storage writes fail", () => {
    const store = createLocalStore("blocked", 0);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage blocked");
    });

    expect(() => store.set(3)).not.toThrow();
    expect(store.read()).toBe(3);
  });

  it("supports memory-store direct and functional updates", () => {
    const store = createMemoryStore(1);
    store.set(4);
    store.set((value) => value + 1);
    expect(store.get()).toBe(5);
  });

  it("notifies subscribed hooks when the memory store changes", () => {
    const store = createMemoryStore("closed");
    const { result } = renderHook(() => store.useValue());

    act(() => store.set("open"));
    expect(result.current).toBe("open");
  });
});
