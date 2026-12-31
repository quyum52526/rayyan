import type { Metadata } from "next";
import type { ReactNode } from "react";

// The page is a Client Component, so its metadata has to live on a server layout.
export const metadata: Metadata = { title: "চেকআউট | RAYYAN", robots: { index: false, follow: false } };

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return children;
}
