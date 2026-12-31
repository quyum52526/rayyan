import type { MetadataRoute } from "next";
import { CATEGORIES, categoryHref } from "@/lib/categories";
import { getProducts } from "@/lib/product-data";
import { SITE_URL } from "@/lib/seo";

/** Built with each deploy, which is also the only time the catalog file changes. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProducts();
  const lastModified = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/products`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    ...CATEGORIES.map((category) => ({ url: `${SITE_URL}${categoryHref(category.slug)}`, lastModified, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...products.map((product) => ({
      url: `${SITE_URL}/products/${product.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
      images: product.image.startsWith("/") ? [`${SITE_URL}${product.image}`] : undefined,
    })),
  ];
}
