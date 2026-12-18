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

  function renderBanner() {
    window.localStorage.removeItem("ad.cookie-consent.v1");
    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <GoogleTagManager />
        <CookieNotice />
      </NextIntlClientProvider>,
    );
  }

  it("does not load analytics with essential cookies only", () => {
    renderBanner();
    fireEvent.click(screen.getByRole("button", { name: "Essential only" }));
    expect(document.querySelector("#google-tag-manager")).toBeNull();
    window.localStorage.removeItem("ad.cookie-consent.v1");
    fireEvent(window, new StorageEvent("storage", { key: "ad.cookie-consent.v1" }));
  });

  it("loads the container only after the visitor allows all cookies", async () => {
    renderBanner();
    expect(document.querySelector("#google-tag-manager")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Allow all" }));

    await waitFor(() => {
      expect(document.querySelector("#google-tag-manager")).toBeInTheDocument();
    });
    // Run the bootstrap twice in an inert document, without contacting Google.
    const doc = document.implementation.createHTMLDocument();
    const queue: unknown[] = [{ event: "existing" }];
    const target = { dataLayer: queue };
    const script = document.querySelector("#google-tag-manager")!.textContent!;
    const bootstrap = new Function("window", "document", script);
    bootstrap(target, doc);
    bootstrap(target, doc);
    expect(doc.scripts).toHaveLength(1);
    expect(doc.scripts[0].src).toBe("https://www.googletagmanager.com/gtm.js?id=GTM-TBB59GZS");
    expect(doc.scripts[0].async).toBe(true);
    expect(queue).toHaveLength(3);
    expect(queue[0]).toEqual({ event: "existing" });
    expect(Array.from(queue[1] as IArguments)).toEqual(["js", expect.any(Date)]);
    expect(queue[2]).toEqual({ event: "gtm.js", "gtm.start": expect.any(Number) });
  });
});
