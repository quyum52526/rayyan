"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Search, Truck, X } from "lucide-react";
import Link from "next/link";
import CategoryDeckCarousel from "@/components/CategoryDeckCarousel";
import CategoryShelf from "@/components/CategoryShelf";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import ProductGrid from "@/components/ProductGrid";
import ProductQuickView from "@/components/ProductQuickView";
import SiteFooter from "@/components/SiteFooter";
import StoryCollage from "@/components/StoryCollage";
import { cartAddition, useStore } from "@/lib/store";
import { formatNumber, formatPrice, productTitle, useLanguage } from "@/context/LanguageContext";
import { CATEGORIES, type CategorySlug } from "@/lib/categories";
import { curatedWeeklyPicks, matchesQuery, type Product } from "@/lib/products";
import { handleProductImageError } from "@/lib/imageFallback";

// Positional match to t.products.tabs. null means "no category filter".
const productTabCategories: (CategorySlug[] | null)[] = [
  null,
  ["basic-spices", "whole-spices-aromatics", "aromatics-powder"],
  ["ready-to-cook"],
];

export default function HomePage() {
  const { products, catalogReady, cart, addToCart, removeFromCart } = useStore();
  const { language, t } = useLanguage();
  const [cartOpen, setCartOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [liked, setLiked] = useState<number[]>([]);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [activeProductTab, setActiveProductTab] = useState(0);
  // At most two picks per category, hot deals and best sellers first; the full catalog lives on /products.
  const weeklyPicks = useMemo(() => curatedWeeklyPicks(products, 2), [products]);
  const filteredProducts = useMemo(() => {
    const allowedCategories = productTabCategories[activeProductTab];
    return weeklyPicks.filter((product) => {
      const matchesTab = !allowedCategories || allowedCategories.includes(product.category as CategorySlug);
      return matchesQuery(product, search) && matchesTab;
    });
  }, [weeklyPicks, search, activeProductTab]);
  // Each category keeps its own full list for the count and the first four for the shelf.
  const categoryShelves = useMemo(() => CATEGORIES.map((category) => {
    const matches = products.filter((product) => product.category === category.slug);
    return { slug: category.slug, products: matches.slice(0, 4), totalCount: matches.length };
  }), [products]);
  const total = cart.reduce((sum, item) => sum + item.price, 0);
  const addProductToCart = (product: Product) => { addToCart(cartAddition(product)); setCartOpen(true); };
  const cardHandlers = {
    likedIds: liked,
    onToggleWishlist: (id: number) => setLiked((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]),
    onAddToCart: addProductToCart,
    onQuickView: (product: Product) => setActiveProduct(product),
  };

  return (
    <main>
      <Navbar searchValue={search} onSearchChange={setSearch} wishlistCount={liked.length} cartCount={cart.length} onCartOpen={() => setCartOpen(true)} />

      <Hero products={products} />

      <section className="section categories-section" id="categories"><div className="container">
        <div className="section-heading"><div><p className="kicker">{t.categories.kicker}</p><h2>{t.categories.heading}</h2></div><Link className="view-all" href="/products">{t.categories.viewAll} <ArrowRight size={15} /></Link></div>
        <CategoryDeckCarousel products={products} />
      </div></section>

      <section className="trust-strip"><div className="container trust-grid">{t.trust.map((item, index) => <div key={item.title}><span className="trust-icon">{["✦", "♧", "❋", "৳"][index]}</span><span><b>{item.title}</b><small>{item.note}</small></span></div>)}</div></section>

      <section className="offer-section"><div className="container"><div className="offer-banner offer-inner"><div className="offer-spark">✹</div><div><p>{t.offer.kicker}</p><h2>{t.offer.headingBefore}<strong>{t.offer.headingHighlight}</strong></h2></div><div className="offer-timer"><span>{t.offer.timerLabel}</span><b>{t.offer.timerValue}</b></div><a className="dark-button" href="#hot-deals">{t.offer.cta} <ArrowRight size={16} /></a></div></div></section>

      <section className="section products-section" id="hot-deals"><div className="container">
        <div className="section-heading"><div><p className="kicker">{t.products.kicker}</p><h2>{t.products.heading}</h2></div><div className="product-tabs">{t.products.tabs.map((tab, index) => <button className={activeProductTab === index ? "active" : ""} onClick={() => setActiveProductTab(index)} key={tab}>{tab}</button>)}</div></div>
        {filteredProducts.length === 0
          ? !catalogReady ? null : <div className="empty-state"><Search size={26} /><h3>{t.products.emptyTitle}</h3><p>{t.products.emptyBody}</p></div>
          : <ProductGrid products={filteredProducts} {...cardHandlers} />}
      </div></section>

      {categoryShelves.map((shelf) => <CategoryShelf key={shelf.slug} slug={shelf.slug} products={shelf.products} totalCount={shelf.totalCount} catalogReady={catalogReady} {...cardHandlers} />)}

      <section className="story-section" id="story"><div className="container story-grid"><StoryCollage label={t.story.imageAlt} badgeNumber={t.story.badgeNumber} badgeText={t.story.badgeText} /><div className="story-copy"><p className="kicker">{t.story.kicker}</p><h2>{t.story.headingTop}<br /><em>{t.story.headingEm}</em></h2><p>{t.story.body}</p><div className="story-points">{t.story.points.map((point) => <span key={point}><Check size={15} /> {point}</span>)}</div><a className="text-link" href="#top">{t.story.cta} <ArrowRight size={16} /></a></div></div></section>

      <SiteFooter />

      {activeProduct && <ProductQuickView key={activeProduct.id} product={activeProduct} onClose={() => setActiveProduct(null)} onAddToCart={(addition) => { addToCart(addition); setActiveProduct(null); setCartOpen(true); }} />}
      {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-drawer" onClick={(event) => event.stopPropagation()}><div className="drawer-header"><div><p className="kicker">{t.cart.kicker}</p><h2>{t.cart.title} <span>({formatNumber(cart.length, language)})</span></h2></div><button className="close-button" onClick={() => setCartOpen(false)} aria-label={t.cart.close}><X size={20} /></button></div><div className="free-shipping"><div><Truck size={16} /><span>{t.cart.deliveryRates}</span></div></div><div className="drawer-items">{cart.map((item, index) => <div className="drawer-item" key={`${item.id}-${index}`}><img src={item.image} alt={productTitle(item, language)} onError={handleProductImageError} /><div><h3>{productTitle(item, language)}</h3><p>{item.variant || t.cart.defaultWeight}</p><strong>{formatPrice(item.price, language)}</strong></div><button onClick={() => removeFromCart(index)} aria-label={t.cart.removeItem}><X size={15} /></button></div>)}</div><div className="drawer-footer"><div><span>{t.cart.subtotal}</span><strong>{formatPrice(total, language)}</strong></div><p>{t.cart.deliveryNote}</p><Link className="primary-button checkout-button" href="/checkout">{t.cart.checkout} <ArrowRight size={17} /></Link></div></aside></div>}
    </main>
  );
}
