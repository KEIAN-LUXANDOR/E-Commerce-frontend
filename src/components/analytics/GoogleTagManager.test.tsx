import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { GoogleTagManager } from "./GoogleTagManager";

describe("Google Tag Manager", () => {
  afterEach(() => {
    window.localStorage.removeItem("ad.cookie-consent.v1");
  });

  it("loads the container only after the visitor allows all cookies", async () => {
    window.localStorage.removeItem("ad.cookie-consent.v1");
    render(
      <>
        <GoogleTagManager />
        <CookieNotice />
      </>,
    );

    expect(document.querySelector("#google-tag-manager")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Allow all" }));

    await waitFor(() => {
      expect(document.querySelector("#google-tag-manager")).toBeInTheDocument();
    });
    expect(document.querySelector("#google-tag-manager")?.textContent).toContain("GTM-TBB59GZS");
  });
});
