import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NextIntlClientProvider } from "next-intl";
import { CookieNotice } from "@/components/layout/CookieNotice";
import { GoogleTagManager } from "./GoogleTagManager";
import messages from "@/messages/en.json";

describe("Google Tag Manager", () => {
  afterEach(() => {
    window.localStorage.removeItem("ad.cookie-consent.v1");
  });

  it("loads the container only after the visitor allows all cookies", async () => {
    window.localStorage.removeItem("ad.cookie-consent.v1");
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <GoogleTagManager />
        <CookieNotice />
      </NextIntlClientProvider>,
    );

    expect(document.querySelector("#google-tag-manager")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Allow all" }));

    await waitFor(() => {
      expect(document.querySelector("#google-tag-manager")).toBeInTheDocument();
    });
    expect(document.querySelector("#google-tag-manager")?.textContent).toContain("GTM-TBB59GZS");
  });
});
