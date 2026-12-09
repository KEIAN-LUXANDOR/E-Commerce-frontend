import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { getNewArrivals } from "@/lib/api/products";

describe("homepage new arrivals", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("preserves unavailable catalogue errors for the page to render as a fallback", async () => {
    vi.stubGlobal("fetch", async () =>
      Response.json(
        {
          status: 404,
          title: "Resource Not Found",
          detail: "No static resource /api/v1/products.",
        },
        { status: 404 },
      ),
    );

    await expect(getNewArrivals()).rejects.toMatchObject({
      code: "NOT_AVAILABLE",
      message: "This isn’t available online yet. Please contact us and we’ll help you straight away.",
    } satisfies Partial<ApiError>);
  });
});
