import type { ReactNode } from "react";
import "@fontsource-variable/jost";
import "../[locale]/globals.css";

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-screen bg-paper text-ink font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
