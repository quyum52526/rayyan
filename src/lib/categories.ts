import type { Language } from "@/context/LanguageContext";

/** The seven storefront categories. Every product resolves to exactly one of these. */
export const CATEGORY_SLUGS = ["basic-spices", "whole-spices-aromatics", "aromatics-powder", "ready-to-cook", "ready-to-cook-fish", "wellness-drinks", "dry-food"] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export type CategoryDefinition = {
  slug: CategorySlug;
  /** Bangla display name — the label the storefront shows by default. */
  bn: string;
  en: string;
  subtitleBn: string;
  subtitleEn: string;
  /** Banner art for the category header bar and the category landing page. */
  banner: string;
  altBn: string;
  altEn: string;
};

export const CATEGORIES: readonly CategoryDefinition[] = [
  {
    slug: "basic-spices",
    bn: "মৌলিক মশলা",
    en: "Basic Spices",
    subtitleBn: "হলুদ, মরিচ, ধনিয়া, জিরা ইত্যাদি খাঁটি মশলা",
    subtitleEn: "Turmeric, chili, coriander, cumin and other pure spices",
    banner: "/images/products/basic-spices/turmeric-powder-pack.webp",
    altBn: "খাঁটি মৌলিক মশলা",
    altEn: "Pure basic spices",
  },
  {
    slug: "whole-spices-aromatics",
    bn: "আস্ত মশলা ও সুবাস",
    en: "Whole Spices & Aromatics",
    subtitleBn: "এলাচ, দারচিনি, লবঙ্গ, গোলমরিচ এবং স্পেশাল আস্ত মশলা কম্বো",
    subtitleEn: "Cardamom, cinnamon, cloves, black pepper and premium whole spice combos",
    banner: "/images/products/whole-spices/shahi-garam-masala-whole-blend-pack.webp",
    altBn: "আস্ত মশলা ও সুবাসিত মশলা",
    altEn: "Whole spices and aromatics",
  },
  {
    slug: "aromatics-powder",
    bn: "গুঁড়া মসলা ও বাটা বিকল্প",
    en: "Aromatics & Herb Powders",
    subtitleBn: "পেঁয়াজের গুঁড়া, আদার গুঁড়া, রসুনের গুঁড়া, কাঁচা মরিচের গুঁড়া",
    subtitleEn: "Onion, ginger, garlic and green chili powders",
    banner: "/images/products/aromatics-and-herbs/onion-powder-pack.webp",
    altBn: "গুঁড়া মসলা ও বাটার বিকল্প",
    altEn: "Aromatic herb powders",
  },
  {
    slug: "ready-to-cook",
    bn: "রেডি-টু-কুক সবজি",
    en: "Ready-to-Cook Vegetables",
    subtitleBn: "ধোয়া ও কাটা সবজির ভ্যাকুয়াম প্যাক",
    subtitleEn: "Washed and cut vegetable packs",
    banner: "/images/products/ready-to-cook/fresh-broccoli-pack.webp",
    altBn: "রেডি-টু-কুক তাজা সবজি",
    altEn: "Fresh ready-to-cook vegetables",
  },
  {
    slug: "ready-to-cook-fish",
    bn: "রেডি-টু-কুক মাছ",
    en: "Ready-to-Cook Fish",
    subtitleBn: "পরিষ্কার ও কাটা রুই, কাতলা, ইলিশ, তেলাপিয়া ও চিংড়ি",
    subtitleEn: "Cleaned and cut rui, katla, hilsa, tilapia and shrimp",
    banner: "/images/products/ready-to-cook-fish/hilsa-fish-cut-pack.webp",
    altBn: "রেডি-টু-কুক মাছের প্যাক",
    altEn: "Ready-to-cook fish pack",
  },
  {
    slug: "wellness-drinks",
    bn: "সুপারফুড ও ভেষজ পাউডার",
    en: "Superfood & Herbal Powders",
    subtitleBn: "মরিঙ্গা, বিটরুট, আমলকী, তুলসী ও অশ্বগন্ধা পাউডার",
    subtitleEn: "Moringa, beetroot, amla, tulsi and ashwagandha powders",
    banner: "/images/products/wellness-and-drinks/moringa-leaf-powder-pack.webp",
    altBn: "সুপারফুড ও ভেষজ পাউডার",
    altEn: "Superfood and herbal powders",
  },
  {
    slug: "dry-food",
    bn: "ড্রাই ফুড ও বাদাম",
    en: "Dry Food & Nuts",
    subtitleBn: "কাঠবাদাম, কাজু, পেস্তা, কিশমিশ ও খেজুর",
    subtitleEn: "Almonds, cashews, pistachios, raisins and dates",
    banner: "/images/products/dry-food-and-nuts/almonds-pack.webp",
    altBn: "শুকনো খাবার ও বাদাম",
    altEn: "Dry foods and nuts",
  },
];

/** Products that fall outside these categories land here rather than disappearing. */
export const DEFAULT_CATEGORY_SLUG: CategorySlug = "basic-spices";

/**
 * The weekly-hot-deals flag is a promo marker, never a category of its own:
 * a hot-deal product still belongs to its real category section.
 */
export const HOT_DEALS_SLUG = "weekly-hot-deals";

const hotDealAliases = new Set(["weekly-hot-deals", "hot-sales", "hot-deals", "weekly hot deals", "সাপ্তাহিক হট ডিল", "হট সেল"]);

/**
 * Categories written before the five-slug schema, including the Bangla names that were
 * stored directly on the product record. Combo packs have no successor category, so they
 * fold into the basic-spices shelf.
 */
const legacyCategoryMap: Readonly<Record<string, CategorySlug>> = {
  "গুঁড়া মসলা": "basic-spices",
  "powder-spices": "basic-spices",
  "গোটা মসলা": "whole-spices-aromatics",
  "whole-spices": "whole-spices-aromatics",
  "আস্ত মশলা": "whole-spices-aromatics",
  "রেডি-টু-কুক": "ready-to-cook",
  "aromatics-and-herbs": "aromatics-powder",
  "wellness-and-drinks": "wellness-drinks",
  "dry-food-and-nuts": "dry-food",
  "রেডি-টু-কুক সবজি": "ready-to-cook",
  "প্রিমিয়াম কম্বো": "basic-spices",
  combos: "basic-spices",
  pantry: "dry-food",
  "অর্গানিক প্যান্ট্রি": "dry-food",
};

const categoryBySlug = new Map<CategorySlug, CategoryDefinition>(CATEGORIES.map((category) => [category.slug, category]));

export function isCategorySlug(value: string): value is CategorySlug {
  return CATEGORY_SLUGS.includes(value as CategorySlug);
}

export function getCategory(slug: string): CategoryDefinition | undefined {
  return isCategorySlug(slug) ? categoryBySlug.get(slug) : undefined;
}

/** True when a raw category/tag value marks the product as a weekly hot deal. */
export function isHotDealsValue(value: string | undefined): boolean {
  return value !== undefined && hotDealAliases.has(value.trim().toLowerCase());
}

/**
 * Maps any stored category value — new slug, legacy slug, legacy Bangla name, or the
 * hot-deals promo marker — onto one of the category slugs.
 */
export function resolveCategorySlug(value: string | undefined): CategorySlug {
  if (!value) return DEFAULT_CATEGORY_SLUG;
  const trimmed = value.trim();
  if (isCategorySlug(trimmed)) return trimmed;
  return legacyCategoryMap[trimmed] ?? legacyCategoryMap[trimmed.toLowerCase()] ?? DEFAULT_CATEGORY_SLUG;
}

/**
 * Keyword hints for records whose stored category predates the current schema. The legacy
 * Bangla name "গুঁড়া মসলা" covered both basic spices and the onion/ginger/garlic powders, so
 * the product name is the only thing that separates them.
 */
const categoryKeywords: readonly { slug: CategorySlug; keywords: readonly string[] }[] = [
  {
    slug: "ready-to-cook-fish",
    keywords: ["fish", "shrimp", "prawn", "মাছ", "চিংড়ি"],
  },
  // Ahead of aromatics-powder: a whole-spice name is the more specific signal, and the two
  // keyword sets never overlap — "গোলমরিচ" is not the aromatics list's "কাঁচা মরিচ".
  {
    slug: "whole-spices-aromatics",
    keywords: ["cardamom", "cinnamon", "clove", "black pepper", "bay leaf", "star anise", "nutmeg", "mace", "whole spice", "এলাচ", "দারচিনি", "লবঙ্গ", "গোলমরিচ", "তেজপাতা", "জয়ত্রী", "জায়ফল", "আস্ত মশলা", "গোটা মসলা"],
  },
  {
    slug: "aromatics-powder",
    keywords: ["onion", "ginger", "garlic", "green chili", "green chilli", "পেঁয়াজ", "আদা", "রসুন", "কাঁচা মরিচ"],
  },
  {
    slug: "wellness-drinks",
    keywords: ["moringa", "beetroot", "beet root", "spirulina", "health drink", "wellness", "মরিঙ্গা", "মরিঙ্গ", "বিটরুট", "সজিনা", "ভেষজ"],
  },
  {
    slug: "dry-food",
    keywords: ["almond", "cashew", "walnut", "pistachio", "raisin", "dates", "nut", "dry food", "বাদাম", "কাজু", "কিশমিশ", "খেজুর", "শুকনো"],
  },
  {
    slug: "ready-to-cook",
    keywords: ["ready to cook", "ready-to-cook", "vegetable pack", "রেডি-টু-কুক", "কাটা সবজি"],
  },
];

/**
 * Best-guess category from a product's names. Only consulted for records that do not already
 * carry one of the category slugs, so an admin's explicit choice always wins.
 */
export function inferCategorySlug(...names: (string | undefined)[]): CategorySlug | undefined {
  const haystack = names.filter((name): name is string => Boolean(name)).join(" ").toLowerCase();
  if (!haystack) return undefined;
  return categoryKeywords.find(({ keywords }) => keywords.some((keyword) => haystack.includes(keyword)))?.slug;
}

export function categoryLabel(slug: CategorySlug, language: Language): string {
  const category = categoryBySlug.get(slug);
  if (!category) return slug;
  return language === "en" ? category.en : category.bn;
}

export function categorySubtitle(slug: CategorySlug, language: Language): string {
  const category = categoryBySlug.get(slug);
  if (!category) return "";
  return language === "en" ? category.subtitleEn : category.subtitleBn;
}

export function categoryAlt(slug: CategorySlug, language: Language): string {
  const category = categoryBySlug.get(slug);
  if (!category) return "";
  return language === "en" ? category.altEn : category.altBn;
}

export function categoryHref(slug: CategorySlug): string {
  return `/category/${slug}`;
}
