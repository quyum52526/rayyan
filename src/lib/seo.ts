import type { Metadata } from "next";
import { categoryHref, getCategory, resolveCategorySlug, type CategoryDefinition } from "@/lib/categories";
import { defaultVariant, getProductAvailability, type Product } from "@/lib/products";

/** The one address search engines should index; the vercel.app mirror canonicalises here. */
export const SITE_URL = "https://www.rayyan.com.bd";
export const SITE_NAME = "RAYYAN";
export const FACEBOOK_URL = "https://www.facebook.com/rayyanplc";
export const INSTAGRAM_URL = "https://www.instagram.com/rayyanplc";
export const DEFAULT_DESCRIPTION =
  "RAYYAN থেকে অনলাইনে কিনুন গুঁড়া ও আস্ত মসলা, রেডি-টু-কুক কাটা সবজি ও মাছ, বাদাম, ড্রাই ফুড এবং মরিঙ্গা-বিটরুটের মতো ভেষজ পাউডার। সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।";

const OG_IMAGE = { url: "/og-image.jpg", width: 1200, height: 630, alt: "RAYYAN মসলা, বাদাম ও রেডি-টু-কুক প্যাক" };

type PageSeo = { title: string; description: string; path: string; image?: { url: string; width: number; height: number; alt: string } };

/** Title, description, canonical and share card for one page, kept in step with each other. */
export function pageMetadata({ title, description, path, image = OG_IMAGE }: PageSeo): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "bn_BD", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export function productMetadata(product: Product): Metadata {
  const { size, price } = defaultVariant(product);
  const priced = getProductAvailability(product) !== "coming-soon";
  const offer = priced ? ` ${size ? `${size}, ` : ""}দাম ৳${price.toLocaleString("bn-BD")}।` : "";
  return pageMetadata({
    title: `${product.bn} (${product.name}) | RAYYAN`,
    description: `${product.description ?? `${product.bn} কিনুন RAYYAN থেকে।`}${offer} সারা দেশে ক্যাশ অন ডেলিভারি।`,
    path: `/products/${product.slug}`,
    image: { url: product.image, width: 1000, height: 1000, alt: `RAYYAN ${product.bn} (${product.name})` },
  });
}

export function categoryMetadata(category: CategoryDefinition): Metadata {
  return pageMetadata({
    title: `${category.bn} (${category.en}) কিনুন অনলাইনে | RAYYAN`,
    description: `RAYYAN-এর ${category.bn}: ${category.subtitleBn}। ছবি ও দাম দেখে অনলাইনে অর্ডার করুন, সারা দেশে ক্যাশ অন ডেলিভারি।`,
    path: categoryHref(category.slug),
  });
}

const absolute = (path: string) => new URL(path, SITE_URL).toString();
const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": ORGANIZATION_ID,
        name: SITE_NAME,
        url: SITE_URL,
        logo: absolute("/icon-512.png"),
        image: absolute(OG_IMAGE.url),
        description: DEFAULT_DESCRIPTION,
        telephone: "+8801962434901",
        email: "hello@rayyan.com.bd",
        address: { "@type": "PostalAddress", streetAddress: "4 No. Ward, Chandgaon", addressLocality: "Chattogram", addressCountry: "BD" },
        sameAs: [FACEBOOK_URL, INSTAGRAM_URL],
        areaServed: { "@type": "Country", name: "Bangladesh" },
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL, inLanguage: "bn-BD", publisher: { "@id": ORGANIZATION_ID } },
    ],
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: absolute(item.path) })),
  };
}

/**
 * Null while a product has no price: Google rejects a Product without an offer or a genuine
 * review. Ratings are left out on purpose, because the catalog holds no customer reviews.
 */
export function productJsonLd(product: Product) {
  const availability = getProductAvailability(product);
  if (availability === "coming-soon") return null;
  const { price } = defaultVariant(product);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.bn} (${product.name})`,
    image: [absolute(product.image)],
    description: product.description,
    sku: product.sku || `RY-${product.id}01`,
    category: getCategory(resolveCategorySlug(product.category))?.en,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      url: absolute(`/products/${product.slug}`),
      price,
      priceCurrency: "BDT",
      itemCondition: "https://schema.org/NewCondition",
      availability: availability === "available" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@id": ORGANIZATION_ID },
    },
  };
}
