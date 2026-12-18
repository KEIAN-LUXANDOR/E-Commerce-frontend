"use client";

import Script from "next/script";
import { useCookieConsent } from "@/components/layout/CookieNotice";

const GOOGLE_TAG_MANAGER_ID = "GTM-TBB59GZS";

export function GoogleTagManager() {
  const consent = useCookieConsent();
  if (consent !== "all") return null;

  return (
    <Script
      id="google-tag-manager"
      strategy="afterInteractive"
      dangerouslySetInnerHTML={{
        __html: `(function(w,d){
  var src = 'https://www.googletagmanager.com/gtm.js?id=${GOOGLE_TAG_MANAGER_ID}';
  if (d.querySelector('script[src="' + src + '"]')) return;
  w.dataLayer = w.dataLayer || [];
  w.gtag = w.gtag || function(){ w.dataLayer.push(arguments); };
  w.gtag('js', new Date());
  w.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
  var script = d.createElement('script');
  script.async = true;
  script.src = src;
  d.head.appendChild(script);
})(window, document);`,
      }}
    />
  );
}
