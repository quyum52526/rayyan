import type { Metadata } from "next";
import HomePage from "@/components/HomePage";
import { DEFAULT_DESCRIPTION, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "RAYYAN | মসলা, ড্রাই ফুড ও রেডি-টু-কুক গ্রোসারি",
  description: DEFAULT_DESCRIPTION,
  path: "/",
});

export default function Page() {
  return <HomePage />;
}
