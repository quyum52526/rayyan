import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryRoute from "@/components/CategoryRoute";
import JsonLd from "@/components/JsonLd";
import { categoryHref, getCategory } from "@/lib/categories";
import { breadcrumbJsonLd, categoryMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategory(slug);
  return category ? categoryMetadata(category) : { title: "ক্যাটাগরি | RAYYAN" };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = getCategory(slug);
  if (!category) notFound();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "হোম", path: "/" }, { name: category.bn, path: categoryHref(category.slug) }])} />
      <CategoryRoute slug={category.slug} />
    </>
  );
}
