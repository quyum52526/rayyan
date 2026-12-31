import type { Metadata } from "next";
import AllProductsRoute from "@/components/AllProductsRoute";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "সব পণ্য: মসলা, সবজি, মাছ, বাদাম ও ভেষজ পাউডার | RAYYAN",
  description: "RAYYAN-এর সব পণ্য এক পাতায়: গুঁড়া ও আস্ত মসলা, রেডি-টু-কুক সবজি ও মাছ, ড্রাই ফুড, বাদাম এবং ভেষজ পাউডার। ক্যাটাগরি ও দাম অনুযায়ী বেছে অর্ডার করুন।",
  path: "/products",
});

export default function AllProductsPage() {
  return <AllProductsRoute />;
}
