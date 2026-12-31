import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** Admin, checkout and search stay crawlable-but-noindex via their own metadata; only the API is blocked. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
