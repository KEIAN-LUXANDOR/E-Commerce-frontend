"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { sessionStore } from "@/lib/session";

export function CustomerGuard({ children }: { children: ReactNode }) {
  const session = sessionStore.useSession();
  const router = useRouter();
  const seller = session.user?.role === "SELLER";
  useEffect(() => {
    if (seller) router.replace("/seller");
  }, [seller, router]);
  return session.status === "loading" || seller ? null : children;
}
