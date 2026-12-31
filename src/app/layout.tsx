import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { LanguageProvider } from "@/context/LanguageContext";
import { getProductsSafe } from "@/lib/product-data";
import JsonLd from "@/components/JsonLd";
import { DEFAULT_DESCRIPTION, SITE_URL, siteJsonLd } from "@/lib/seo";

/**
 * The catalog lives in Vercel Blob and changes whenever the admin saves a product, so the
 * shell is rendered per request instead of being frozen into the build output. It sits on
 * the layout rather than on a page because every route reads the same catalog, and because
 * `page.tsx` is a Client Component — route segment config only applies to server segments.
 */
export const dynamic = "force-dynamic";

// No canonical here: a layout's canonical would be inherited by every page that sets none.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "RAYYAN | মসলা, ড্রাই ফুড ও রেডি-টু-কুক গ্রোসারি",
  description: DEFAULT_DESCRIPTION,
  verification: { other: { "msvalidate.01": "38B3A729B52610FF4F770FD6771293FB" } },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Seeds the store so the very first paint already carries the real category counts and
  // product art, instead of the empty catalog the client fetch used to start from.
  const initialProducts = await getProductsSafe();

  return (
    <html lang="bn">
      <body>
        <JsonLd data={siteJsonLd()} />
        <LanguageProvider>
          <StoreProvider initialProducts={initialProducts}>{children}</StoreProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
