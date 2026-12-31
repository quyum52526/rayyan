"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatNumber, useLanguage } from "@/context/LanguageContext";
import { categoryAlt, categoryHref, categoryLabel, categorySubtitle, getCategory, type CategorySlug } from "@/lib/categories";

type CategoryBannerProps = {
  slug: CategorySlug;
  /** Products in this category, shown next to the heading when known. */
  count?: number;
  /** Off on the category landing page, where the link would point at the page itself. */
  showViewAll?: boolean;
};

/** The card that opens each category shelf: banner art, Bangla heading, subtitle, View All. */
export default function CategoryBanner({ slug, count, showViewAll = true }: CategoryBannerProps) {
  const { language, t } = useLanguage();
  const category = getCategory(slug);
  if (!category) return null;
  // On its own landing page the banner is the page title; on the homepage it opens a section.
  const Heading = showViewAll ? "h2" : "h1";

  return (
    <div className="category-banner">
      {/* Every shelf banner sits below the fold. Without this React preloads all six during SSR,
          and those remote images compete with the category deck art that is actually on screen. */}
      <img className="category-banner-art" src={category.banner} alt={categoryAlt(slug, language)} loading="lazy" decoding="async" />
      <span className="category-banner-veil" />
      <div className="category-banner-copy">
        <p className="category-banner-kicker">
          {t.categories.kicker}
          {count !== undefined && <span> · {t.categories.countLabel.replace("{count}", formatNumber(count, language))}</span>}
        </p>
        <Heading>{categoryLabel(slug, language)}</Heading>
        <p className="category-banner-subtitle">{categorySubtitle(slug, language)}</p>
      </div>
      {showViewAll && (
        <Link className="category-banner-link" href={categoryHref(slug)}>
          {t.categories.viewAll} <ArrowRight size={18} />
        </Link>
      )}
    </div>
  );
}
