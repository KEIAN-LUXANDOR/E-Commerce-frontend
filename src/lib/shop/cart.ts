"use client";

import { useSyncExternalStore } from "react";
import { createLocalStore } from "@/lib/local-store";
import { hasShopSession, sessionStore } from "@/lib/session";
import { ApiError, apiFetch } from "@/lib/api/client";
import { addCartItem, applyCoupon, removeCoupon, type Cart } from "@/lib/api/cart";
import type { Product } from "@/lib/types/product";
import { mainVariant } from "@/lib/catalog/product";
import { showToast } from "@/lib/stores";

const localCartStore = createLocalStore<string[]>("kl_guest_cart_v1", []);
const unresolvedCartStore = createLocalStore<string[]>("kl_guest_cart_unresolved_v1", []);

export interface CartSnapshot extends Pick<Cart, "coupon" | "discountPaise" | "totalPaise"> {
  items: Array<Pick<Cart["items"][number], "variantId"> & Partial<Cart["items"][number]>>;
  itemCount: number;
  subtotalPaise: number;
  hasUnavailableItems?: boolean;
}

const EMPTY_CART: CartSnapshot = {
  items: [],
  itemCount: 0,
  subtotalPaise: 0,
  hasUnavailableItems: false,
};

let serverCart: CartSnapshot | null = null;
const cartListeners = new Set<() => void>();

function notifyCart() {
  cartListeners.forEach((l) => l());
}

let revision = 0;
let cartOwner: string | undefined;

function currentCart() {
  const session = sessionStore.get();
  return hasShopSession(session) && cartOwner === session.user?.id ? serverCart : null;
}

async function loadCart(request: () => Promise<Cart>) {
  const session = sessionStore.get();
  if (!hasShopSession(session)) return null;
  const owner = session.user?.id;
  const current = ++revision;
  const data = await request();
  if (current !== revision || sessionStore.get().user?.id !== owner) return null;
  cartOwner = owner;
  serverCart = data;
  notifyCart();
  return data;
}

export function updateCoupon(code: string | null) {
  return loadCart(() => code === null ? removeCoupon() : applyCoupon(code.trim()));
}

export async function fetchServerCart(): Promise<CartSnapshot | null> {
  try {
    return await loadCart(() => apiFetch<Cart>("/account/cart", { cache: "no-store" }));
  } catch {
    return null;
  }
}

export async function addToCart(product: Product) {
  const variant = mainVariant(product);
  if (!variant) {
    showToast("Product is unavailable", { tone: "error" });
    return;
  }
  
  const session = sessionStore.get();
  if (hasShopSession(session)) {
    try {
      await apiFetch(`/account/cart/items/${variant.id}`, { method: "PUT" });
      await fetchServerCart();
      showToast("Added to cart");
    } catch (cause: unknown) {
      showToast(
        cause instanceof ApiError ? cause.detail || "Could not add to cart" : "Could not add to cart",
        { tone: "error" },
      );
    }
  } else {
    const current = localCartStore.read();
    if (!current.includes(variant.id)) {
      localCartStore.set([variant.id, ...current].slice(0, 20));
    }
    showToast("Added to cart");
  }
}

export async function removeFromCart(variantId: string) {
  const session = sessionStore.get();
  if (hasShopSession(session)) {
    try {
      await apiFetch(`/account/cart/items/${variantId}`, { method: "DELETE" });
      await fetchServerCart();
    } catch (cause: unknown) {
      showToast(
        cause instanceof ApiError ? cause.detail || "Could not remove item" : "Could not remove item",
        { tone: "error" },
      );
    }
  } else {
    const current = localCartStore.read();
    localCartStore.set(current.filter((id: string) => id !== variantId));
  }
}

/**
 * Move browser-only guest selections into the signed-in server cart.
 */
export interface GuestCartMigrationResult {
  migrated: number;
  failed: number;
  failedIds: string[];
}

let migrationPromise: Promise<GuestCartMigrationResult> | null = null;

export function getUnresolvedGuestCartIds(): string[] {
  return [...new Set(unresolvedCartStore.read())];
}

export function removeUnresolvedGuestCartItem(variantId: string): void {
  unresolvedCartStore.set(unresolvedCartStore.read().filter((id) => id !== variantId));
  localCartStore.set(localCartStore.read().filter((id) => id !== variantId));
}

export async function syncGuestCartToServer(): Promise<GuestCartMigrationResult> {
  if (!hasShopSession(sessionStore.get())) {
    return { migrated: 0, failed: 0, failedIds: getUnresolvedGuestCartIds() };
  }

  if (migrationPromise) return migrationPromise;

  migrationPromise = (async () => {
    const guestIds = [...new Set([
      ...localCartStore.read(),
      ...unresolvedCartStore.read(),
    ])];
    let migrated = 0;
    const failedIds: string[] = [];

    for (const variantId of guestIds) {
      try {
        await addCartItem(variantId);
        migrated += 1;
      } catch {
        if (!failedIds.includes(variantId)) failedIds.push(variantId);
      }
    }

    const successfulIds = guestIds.filter((id) => !failedIds.includes(id));
    if (successfulIds.length > 0) {
      const successful = new Set(successfulIds);
      localCartStore.set(localCartStore.read().filter((id) => !successful.has(id)));
    }
    unresolvedCartStore.set(failedIds);

    await fetchServerCart();
    return { migrated, failed: failedIds.length, failedIds };
  })();

  try {
    return await migrationPromise;
  } finally {
    migrationPromise = null;
  }
}

// Stable cached reference for guest cart snapshots to prevent infinite re-render loops
let lastLocalCartKey = "";
let cachedGuestSnapshot: CartSnapshot = EMPTY_CART;

function getGuestCartSnapshot(localIds: string[]): CartSnapshot {
  const key = localIds.join(",");
  if (key === lastLocalCartKey) {
    return cachedGuestSnapshot;
  }
  lastLocalCartKey = key;
  cachedGuestSnapshot = {
    items: localIds.map((id: string) => ({ variantId: id })),
    itemCount: localIds.length,
    subtotalPaise: 0,
    hasUnavailableItems: false,
  };
  return cachedGuestSnapshot;
}

export const cartStore = {
  get: currentCart,
  useCount: () => {
    const session = sessionStore.useSession();
    const localIds = localCartStore.useValue();
    
    return useSyncExternalStore(
      (listener) => {
        cartListeners.add(listener);
        return () => cartListeners.delete(listener);
      },
      () => {
        if (hasShopSession(session)) {
          return currentCart()?.itemCount || 0;
        }
        return localIds.length;
      },
      () => 0
    );
  },
  useCart: (): CartSnapshot => {
    const session = sessionStore.useSession();
    const localIds = localCartStore.useValue();
    
    const serverSnapshot = useSyncExternalStore(
      (listener) => {
        cartListeners.add(listener);
        return () => cartListeners.delete(listener);
      },
      currentCart,
      () => null
    );

    if (hasShopSession(session)) {
      return serverSnapshot || EMPTY_CART;
    }

    return getGuestCartSnapshot(localIds);
  }
};

export function useCartCount() {
  return cartStore.useCount();
}

export function useCart() {
  return cartStore.useCart();
}