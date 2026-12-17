import type { ReactNode } from "react";
export const metadata = { robots: { index: false, follow: false } };

export default function SellerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-stone px-4 py-12 text-ink sm:py-20">
      <div className="mx-auto max-w-2xl border border-line bg-white p-6 shadow-sm sm:p-12">
        <p className="section-eyebrow mb-4">Keian Luxandor</p>
        {children}
      </div>
    </div>
  );
}
