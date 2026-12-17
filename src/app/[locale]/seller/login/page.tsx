import { SellerForm } from "@/components/seller/SellerForm";

export default async function LoginPage({ searchParams }: PageProps<"/[locale]/seller/login">) {
  const { reason } = await searchParams;
  return <SellerForm reason={reason === "suspended" || reason === "expired" ? reason : undefined} />;
}
