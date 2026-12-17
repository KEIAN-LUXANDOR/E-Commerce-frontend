import { apiFetch, clearCsrfToken } from "./client";
import type { LoginInput } from "@/lib/types/auth";
import type { Decision, Seller, SellerPage, SellerRegistration, SellerStatus } from "@/lib/types/seller";

export function registerSeller(body: SellerRegistration) {
  return apiFetch<Seller>("/seller/register", { method: "POST", body });
}

export async function loginSeller(body: LoginInput) {
  const profile = await apiFetch<Seller>("/seller/login", { method: "POST", body });
  clearCsrfToken();
  return profile;
}

export function getSeller(signal?: AbortSignal) {
  return apiFetch<Seller>("/seller/me", { cache: "no-store", signal });
}

export function listSellers(filter: { status: SellerStatus | ""; q: string; page: number }, signal?: AbortSignal) {
  const params = new URLSearchParams({ page: String(filter.page), size: "20" });
  if (filter.status) params.set("status", filter.status);
  if (filter.q.trim()) params.set("q", filter.q.trim());
  return apiFetch<SellerPage>("/admin/sellers?" + params, { cache: "no-store", signal });
}

export function getApplication(id: string, signal?: AbortSignal) {
  return apiFetch<Seller>("/admin/sellers/" + encodeURIComponent(id), { cache: "no-store", signal });
}

export function decideSeller(id: string, action: Decision, note: string) {
  const reason = note.trim();
  if (action !== "approve" && !reason) throw new Error("Enter a reason for this decision.");
  if (reason.length > 500) throw new Error("Notes must be at most 500 characters.");
  return apiFetch<Seller>("/admin/sellers/" + encodeURIComponent(id) + "/" + action, {
    method: "POST", body: reason ? { note: reason } : {},
  });
}
