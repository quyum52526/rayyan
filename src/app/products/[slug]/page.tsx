import type { Metadata } from "next";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import ProductRoute from "@/components/ProductRoute";
import { categoryHref, getCategory, resolveCategorySlug } from "@/lib/categories";
import { getProducts, getProductsSafe } from "@/lib/product-data";
import { breadcrumbJsonLd, productJsonLd, productMetadata } from "@/lib/seo";
import type { Product } from "@/lib/products";

const fallbackMetadata: Metadata = { title: "পণ্য | RAYYAN" };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;

  let product: Product | undefined;
  try {
    product = (await getProducts()).find((item) => item.slug === slug);
  } catch (error) {
    // Catalog unreadable: degrade the title only. The page body is client-rendered
    // and unaffected, so the storefront stays up instead of 500-ing on metadata.
    console.error(`[product.metadata] catalog read failed slug=${slug}`, error);
    return fallbackMetadata;
  }

  return product ? productMetadata(product) : fallbackMetadata;
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const products = await getProductsSafe();
  const product = products.find((item) => item.slug === slug);
  // A readable catalog without this slug is a real 404. An unreadable one is not, so the client retries.
  if (!product) {
    if (products.length > 0) notFound();
    return <ProductRoute slug={slug} />;
  }
  const category = getCategory(resolveCategorySlug(product.category));
  const structured = productJsonLd(product);
  return (
    <>
      {structured && <JsonLd data={structured} />}
      <JsonLd data={breadcrumbJsonLd([
        { name: "হোম", path: "/" },
        ...(category ? [{ name: category.bn, path: categoryHref(category.slug) }] : []),
        { name: product.bn, path: `/products/${product.slug}` },
      ])} />
      <ProductRoute slug={slug} />
    </>
  );
}
