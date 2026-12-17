"use client";

import { useEffect } from "react";
import { hasShopSession, sessionStore } from "@/lib/session";
import { fetchServerCart } from "@/lib/shop/cart";

export function ShopSync() {
  const session = sessionStore.useSession();

  useEffect(() => {
    if (hasShopSession(session)) {
      fetchServerCart();
    }
  }, [session]);

  return null;
}

export default ShopSync;