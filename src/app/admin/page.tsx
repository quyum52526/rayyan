"use client";

import { ArrowLeft, Edit3, LayoutDashboard, Package, Plus, Save, ShoppingBag, Star, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PRODUCT_IMAGE_PLACEHOLDER } from "@/lib/imageFallback";
import { CATEGORIES, DEFAULT_CATEGORY_SLUG, isHotDealsValue } from "@/lib/categories";
import { isHotDeal, type Product, type ProductVariant } from "@/lib/products";
import { useStore, type OrderStatus } from "@/lib/store";
import { compressImage } from "@/lib/compressImage";

/** One pack-size row in the form. A price of 0 means "not filled in yet"; `custom` rows have an editable, removable size. */
type VariantRow = { size: string; price: number; originalPrice: number; enabled: boolean; custom?: boolean };

const PRESET_SIZES = ["১০০ গ্রাম", "২৫০ গ্রাম", "৫০০ গ্রাম", "১ কেজি"];

/**
 * The preset sizes, checked and priced where the product already sells them, followed by any of
 * the product's other sizes as custom rows so editing never silently drops a pack.
 */
function variantRowsFor(variants: ProductVariant[] = []): VariantRow[] {
  const presets = PRESET_SIZES.map((size) => {
    const existing = variants.find((variant) => variant.size === size);
    return existing ? { ...existing, enabled: true } : { size, price: 0, originalPrice: 0, enabled: false };
  });
  const extras = variants.filter((variant) => !PRESET_SIZES.includes(variant.size)).map((variant) => ({ ...variant, enabled: true, custom: true }));
  return [...presets, ...extras];
}

/** Only checked rows with a size and a price are saved; an original price below the price is dropped. */
function variantsFromRows(rows: VariantRow[]): ProductVariant[] | undefined {
  const variants = rows
    .filter((row) => row.enabled && row.size.trim() && row.price > 0)
    .map((row) => ({ size: row.size.trim(), price: row.price, originalPrice: row.originalPrice >= row.price ? row.originalPrice : row.price }));
  return variants.length > 0 ? variants : undefined;
}

const emptyForm = { name: "", bn: "", category: DEFAULT_CATEGORY_SLUG as string, hotDeal: false, price: "", oldPrice: "", stock: "", sku: "", image: "", image2: "", video: "", description: "", nutrition: "", storageInstructions: "", weight: "", variants: variantRowsFor() };
type FormState = typeof emptyForm;

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AdminPage() {
  const { products, orders, catalogSource, pendingProducts, syncProgress, addProduct, updateProduct, deleteProduct, syncLocalProducts, updateOrderStatus } = useStore();
  const [section, setSection] = useState<"overview" | "products" | "orders">("overview");
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [uploadError, setUploadError] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  // Bumped per quick toggle so the same toast text shown twice in a row still re-appears.
  const [noticeKey, setNoticeKey] = useState(0);
  // Hot-deal flips shown before the save settles, keyed by product id; dropped once the store catches up.
  const [hotDealOverrides, setHotDealOverrides] = useState<Record<number, boolean>>({});
  const mediaError = uploadError;
  const syncButtonLabel = "সব পণ্য ক্লাউডে পাঠান";

  useEffect(() => {
    if (!saveNotice) return;
    const toast = document.createElement("div");
    toast.className = "save-toast";
    toast.setAttribute("role", "status");
    toast.textContent = saveNotice;
    document.body.appendChild(toast);
    const timer = window.setTimeout(() => toast.remove(), 4500);
    return () => {
      window.clearTimeout(timer);
      toast.remove();
    };
  }, [saveNotice, noticeKey]);

  const notify = (message: string) => { setSaveNotice(message); setNoticeKey((key) => key + 1); };

  const toggleHotDeal = async (product: Product) => {
    if (product.id in hotDealOverrides) return;
    const next = !isHotDeal(product);
    setHotDealOverrides((current) => ({ ...current, [product.id]: next }));
    // Legacy records mark a deal through the tag, so turning one off has to clear that too.
    const updated: Product = { ...product, hotDeal: next, tag: !next && isHotDealsValue(product.tag) ? undefined : product.tag };
    try {
      const saveMode = await updateProduct(updated);
      if (editing?.id === product.id) setForm((current) => ({ ...current, hotDeal: next }));
      notify(`${next ? "প্রোডাক্টটি হট ডিলে যোগ করা হয়েছে" : "প্রোডাক্টটি হট ডিল থেকে সরানো হয়েছে"}${saveMode === "local" ? " (এই ব্রাউজারে সংরক্ষিত)" : ""}।`);
    } catch {
      notify("হট ডিল আপডেট করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setHotDealOverrides((current) => { const rest = { ...current }; delete rest[product.id]; return rest; });
    }
  };

  const openNew = () => { setEditing(null); setForm(emptyForm); setUploadError(""); setSaveNotice(""); setSection("products"); };
  const openEdit = (product: Product) => {
    setEditing(product);
    setForm({ name: product.name, bn: product.bn, category: product.category, hotDeal: product.hotDeal === true, price: String(product.price), oldPrice: String(product.oldPrice), stock: String(product.stock), sku: product.sku || "", image: product.image, image2: product.image2 || "", video: product.video || "", description: product.description || "", nutrition: product.nutrition || "", storageInstructions: product.storageInstructions || "", weight: product.weight || "", variants: variantRowsFor(product.variants) });
    setSection("products");
  };
  const updateField = <Key extends keyof FormState>(key: Key, value: FormState[Key]) => setForm((current) => ({ ...current, [key]: value }));
  const updateVariant = (index: number, patch: Partial<VariantRow>) => setForm((current) => ({ ...current, variants: current.variants.map((row, rowIndex) => rowIndex === index ? { ...row, ...patch } : row) }));
  const addCustomVariant = () => setForm((current) => ({ ...current, variants: [...current.variants, { size: "", price: 0, originalPrice: 0, enabled: true, custom: true }] }));
  const removeVariant = (index: number) => setForm((current) => ({ ...current, variants: current.variants.filter((_, rowIndex) => rowIndex !== index) }));
  // An empty number input reads as 0, which the rows treat as "not filled in".
  const toPrice = (value: string) => Math.max(0, Number(value) || 0);
  const handleFile = async (key: "image" | "image2" | "video", file?: File) => {
    if (!file) return;
    if (file.size > 2_500_000) { setUploadError("ফাইল ২.৫ MB-এর মধ্যে রাখুন।"); return; }
    setUploadError("");
    try {
      updateField(key, key === "video" ? await fileToDataUrl(file) : await compressImage(file));
    } catch {
      setUploadError("ফাইলটি পড়া যায়নি। অন্য একটি ছবি দিয়ে আবার চেষ্টা করুন।");
    }
  };
  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveNotice("");
    const product: Product = { id: editing?.id || Date.now(), slug: (form.name || form.bn).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `rayyan-${Date.now()}`, sku: form.sku || `RY-${Date.now().toString().slice(-4)}`, name: form.name, bn: form.bn, category: form.category, hotDeal: form.hotDeal, price: Number(form.price), oldPrice: Number(form.oldPrice || form.price), stock: Number(form.stock), rating: editing?.rating || 5, reviews: editing?.reviews || 0, image: form.image || PRODUCT_IMAGE_PLACEHOLDER, image2: form.image2 || form.image, video: form.video, description: form.description || undefined, nutrition: form.nutrition || undefined, storageInstructions: form.storageInstructions || undefined, weight: form.weight.trim() || undefined, variants: variantsFromRows(form.variants) };
    try {
      const saveMode = editing ? await updateProduct(product) : await addProduct(product);
      setSaveNotice(saveMode === "local" ? "API সংরক্ষণ ব্যর্থ হয়েছে, তাই পণ্যটি এই ব্রাউজারে সংরক্ষণ করা হয়েছে।" : "পণ্যটি সফলভাবে সংরক্ষণ করা হয়েছে।");
      setEditing(null); setForm(emptyForm); setUploadError("");
    } catch {
      setUploadError("পণ্যটি স্থানীয়ভাবে সংরক্ষণ করা যায়নি। ব্রাউজারের IndexedDB সক্রিয় আছে কি না পরীক্ষা করুন।");
    }
  };

  useEffect(() => {
    if (section !== "products") return;
    const status = document.querySelector(".storage-note");
    if (!status) return;
    const existing = status.parentElement?.querySelector("[data-sync-products]");
    existing?.remove();
    if (pendingProducts.length === 0 && !syncProgress) return;
    const syncProducts = async () => {
      setSaveNotice("");
      try {
        const synced = await syncLocalProducts();
        setSaveNotice(`${synced}টি পণ্য সফলভাবে ক্লাউডে সিঙ্ক হয়েছে।`);
      } catch {
        setUploadError("কিছু পণ্য ক্লাউডে সিঙ্ক করা যায়নি। আবার চেষ্টা করুন।");
      }
    };
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.syncProducts = "true";
    button.className = "secondary-button";
    button.textContent = syncProgress ? `সিঙ্ক হচ্ছে ${syncProgress.current}/${syncProgress.total}...` : syncButtonLabel;
    button.disabled = Boolean(syncProgress);
    button.addEventListener("click", syncProducts);
    status.parentElement?.insertBefore(button, status);
    return () => {
      button.removeEventListener("click", syncProducts);
      button.remove();
    };
  }, [pendingProducts.length, section, syncLocalProducts, syncProgress]);
  return <main className="admin-shell"><aside className="admin-sidebar"><Link className="logo admin-logo" href="/">RAYYAN<span>ADMIN STUDIO</span></Link><div className="admin-nav"><button className={section === "overview" ? "active" : ""} onClick={() => setSection("overview")}><LayoutDashboard size={17} /> ওভারভিউ</button><button className={section === "products" ? "active" : ""} onClick={() => setSection("products")}><Package size={17} /> পণ্য ক্যাটালগ</button><button className={section === "orders" ? "active" : ""} onClick={() => setSection("orders")}><ShoppingBag size={17} /> অর্ডার <b>{orders.length}</b></button></div><Link className="admin-store-link" href="/"><ArrowLeft size={16} /> স্টোরফ্রন্টে ফিরুন</Link></aside><section className="admin-main"><header className="admin-topbar"><div><p className="kicker">RAYYAN CONTROL ROOM</p><h1>{section === "overview" ? "আজকের ব্যবসা" : section === "products" ? "পণ্য ক্যাটালগ" : "গ্রাহকের অর্ডার"}</h1></div>{section === "products" && <button className="primary-button" onClick={openNew}><Plus size={17} /> নতুন পণ্য</button>}</header>{section === "overview" && <Overview products={products} orders={orders.length} onProducts={() => setSection("products")} onOrders={() => setSection("orders")} />}{section === "products" && <div className="admin-content"><form className="admin-form" onSubmit={saveProduct}><div className="admin-form-heading"><div><p className="kicker">{editing ? "EDIT PRODUCT" : "NEW PRODUCT"}</p><h2>{editing ? "পণ্য আপডেট করুন" : "নতুন পণ্য যোগ করুন"}</h2></div>{editing && <button type="button" className="icon-button" onClick={() => { setEditing(null); setForm(emptyForm); }} aria-label="ফর্ম বন্ধ করুন"><X size={19} /></button>}</div><div className="admin-form-grid"><label>ইংরেজি নাম<input required value={form.name} onChange={(e) => updateField("name", e.target.value)} placeholder="Premium Turmeric Powder" /></label><label>বাংলা নাম<input required value={form.bn} onChange={(e) => updateField("bn", e.target.value)} placeholder="প্রিমিয়াম হলুদ গুঁড়া" /></label><label>SKU<input value={form.sku} onChange={(e) => updateField("sku", e.target.value)} placeholder="RY-005" /></label><label>ক্যাটাগরি<select value={form.category} onChange={(e) => updateField("category", e.target.value)}>{CATEGORIES.map((category) => <option key={category.slug} value={category.slug}>{category.bn}</option>)}</select></label><label className="admin-checkbox">সাপ্তাহিক হট ডিল<input type="checkbox" checked={form.hotDeal} onChange={(e) => updateField("hotDeal", e.target.checked)} /></label><label>বিক্রয় মূল্য<input required type="number" min="0" value={form.price} onChange={(e) => updateField("price", e.target.value)} /></label><label>মূল মূল্য<input type="number" min="0" value={form.oldPrice} onChange={(e) => updateField("oldPrice", e.target.value)} /></label><label>স্টক<input required type="number" min="0" value={form.stock} onChange={(e) => updateField("stock", e.target.value)} /></label></div><div className="admin-form-grid admin-form-longtext"><label>বেস ওজন<input value={form.weight} onChange={(e) => updateField("weight", e.target.value)} placeholder="যেমন: ১০০ গ্রাম — বিক্রয়মূল্য এই প্যাকের দাম" /></label></div><fieldset className="admin-variants"><legend>প্যাক সাইজ ও দাম</legend><p className="admin-variants-hint">যে সাইজগুলো বিক্রি হবে সেগুলো চেক করে দাম দিন। কোনোটি চেক না করলে পণ্যটি উপরের বিক্রয়মূল্যে একটি প্যাক হিসেবেই বিক্রি হবে।</p><div className="admin-variant-row admin-variant-head" aria-hidden="true"><span>সাইজ</span><span>বিক্রয় মূল্য (Price)</span><span>মূল দাম / পূর্বের দাম (Original Price)</span></div>{form.variants.map((row, index) => <div className={`admin-variant-row ${row.enabled ? "is-enabled" : ""}`} key={row.custom ? `custom-${index}` : row.size}><div className="admin-variant-size"><input type="checkbox" checked={row.enabled} onChange={(e) => updateVariant(index, { enabled: e.target.checked })} aria-label={`${row.size || "কাস্টম সাইজ"} চালু করুন`} />{row.custom ? <input value={row.size} onChange={(e) => updateVariant(index, { size: e.target.value })} required={row.enabled} disabled={!row.enabled} placeholder="যেমন: ২ কেজি" aria-label="সাইজ" /> : <span>{row.size}</span>}</div><input type="number" min="1" value={row.price || ""} onChange={(e) => updateVariant(index, { price: toPrice(e.target.value) })} required={row.enabled} disabled={!row.enabled} placeholder="৳" aria-label={`${row.size || "কাস্টম সাইজ"} বিক্রয় মূল্য`} /><input type="number" min="0" value={row.originalPrice || ""} onChange={(e) => updateVariant(index, { originalPrice: toPrice(e.target.value) })} disabled={!row.enabled} placeholder="ঐচ্ছিক" aria-label={`${row.size || "কাস্টম সাইজ"} মূল দাম`} />{row.custom ? <button type="button" className="admin-variant-remove" onClick={() => removeVariant(index)} aria-label="এই সাইজ সরান"><X size={14} /></button> : <span />}</div>)}<button type="button" className="secondary-button admin-variant-add" onClick={addCustomVariant}><Plus size={13} /> অন্য সাইজ যোগ করুন</button></fieldset><div className="admin-form-grid admin-form-longtext"><label>বিবরণ<textarea rows={4} value={form.description} onChange={(e) => updateField("description", e.target.value)} placeholder="পণ্যের বিস্তারিত বিবরণ লিখুন" /></label><label>পুষ্টি ও উপাদান<textarea rows={4} value={form.nutrition} onChange={(e) => updateField("nutrition", e.target.value)} placeholder="প্রতি ১০০ গ্রামে পুষ্টিগুণ ও উপাদান" /></label><label>সংরক্ষণ পদ্ধতি<textarea rows={4} value={form.storageInstructions} onChange={(e) => updateField("storageInstructions", e.target.value)} placeholder="কীভাবে সংরক্ষণ করবেন" /></label></div><div className="media-upload-grid"><MediaField label="প্রধান ছবি" value={form.image} onChange={(file) => handleFile("image", file)} /><MediaField label="দ্বিতীয় ছবি" value={form.image2} onChange={(file) => handleFile("image2", file)} /><MediaField label="প্রোমো ভিডিও" value={form.video} onChange={(file) => handleFile("video", file)} accept="video/*" /></div>{mediaError && <p className="form-error">{mediaError}</p>}<button className="primary-button admin-save"><Save size={17} /> {editing ? "পরিবর্তন সংরক্ষণ করুন" : "পণ্য প্রকাশ করুন"}</button></form><div className="admin-table-panel"><div className="table-heading"><div><p className="kicker">INVENTORY</p><h2>সব পণ্য <span>{products.length}</span></h2></div><span className="storage-note">{catalogSource === "cloud" ? "ক্লাউডে সংরক্ষিত" : "লোকাল স্টোরেজে সংরক্ষিত"}</span></div><div className="product-admin-list">{products.map((product) => <div className="product-admin-row" key={product.id}><img src={product.image} alt="" /><div className="admin-product-name"><strong>{product.bn}</strong><span>{product.name} · {product.sku}</span></div><div className="admin-stock"><small>স্টক</small><b className={product.stock < 10 ? "low-stock" : ""}>{product.stock}</b></div><strong className="admin-price">৳{product.price.toLocaleString("bn-BD")}</strong>{(() => { const hot = hotDealOverrides[product.id] ?? isHotDeal(product); const label = hot ? "হট ডিল থেকে সরান" : "হট ডিল করুন"; return <button type="button" className={`table-icon hot-deal-toggle ${hot ? "is-active" : ""}`} onClick={(event) => { event.stopPropagation(); void toggleHotDeal(product); }} aria-pressed={hot} aria-busy={product.id in hotDealOverrides} aria-label={label} title={label}><Star size={16} fill={hot ? "currentColor" : "none"} /></button>; })()}<button className="table-icon" onClick={() => openEdit(product)} aria-label="পণ্য সম্পাদনা"><Edit3 size={16} /></button><button className="table-icon danger" onClick={() => { if (window.confirm("এই পণ্যটি মুছে ফেলবেন?")) deleteProduct(product.id); }} aria-label="পণ্য মুছুন"><Trash2 size={16} /></button></div>)}</div></div></div>}{section === "orders" && <OrderTable orders={orders} onStatusChange={updateOrderStatus} />}</section></main>;
}

function Overview({ products, orders, onProducts, onOrders }: { products: Product[]; orders: number; onProducts: () => void; onOrders: () => void }) {
  const inventory = products.reduce((sum, product) => sum + product.stock, 0);
  return <div className="admin-overview"><div className="metric-grid"><button onClick={onProducts}><span>মোট পণ্য</span><strong>{products.length}</strong><small>ক্যাটালগে সক্রিয় আইটেম</small></button><button onClick={onProducts}><span>মোট স্টক</span><strong>{inventory}</strong><small>ইউনিট ইনভেন্টরি</small></button><button onClick={onOrders}><span>অর্ডার</span><strong>{orders}</strong><small>লোকাল অর্ডার কিউ</small></button><button onClick={onProducts}><span>লো স্টক</span><strong>{products.filter((product) => product.stock < 10).length}</strong><small>মনোযোগ প্রয়োজন</small></button></div><div className="admin-callout"><div><p className="kicker">QUICK ACTION</p><h2>আজকের ক্যাটালগ ঠিকঠাক রাখুন</h2><p>পণ্যের ছবি, দাম ও স্টক পরিবর্তন করলে তা সঙ্গে সঙ্গে স্টোরফ্রন্টে দেখা যাবে।</p></div><button className="primary-button" onClick={onProducts}><Package size={17} /> পণ্য ম্যানেজ করুন</button></div></div>;
}

function MediaField({ label, value, onChange, accept = "image/*" }: { label: string; value: string; onChange: (file?: File) => void; accept?: string }) {
  return <label className="media-field"><span>{label}</span><div className="media-preview">{value ? (accept.startsWith("video") ? <video src={value} muted /> : <img src={value} alt="" />) : <Package size={22} />}</div><input type="file" accept={accept} onChange={(event) => onChange(event.target.files?.[0])} /><small>{value ? "ফাইল পরিবর্তন করতে ক্লিক করুন" : "ছবি বা ভিডিও আপলোড করুন"}</small></label>;
}

const paymentLabels: Record<"cod" | "bkash" | "nagad", string> = { cod: "ক্যাশ অন ডেলিভারি", bkash: "বিকাশ", nagad: "নগদ" };

function OrderTable({ orders, onStatusChange }: { orders: ReturnType<typeof useStore>["orders"]; onStatusChange: (id: string, status: OrderStatus) => void }) {
  return <div className="admin-table-panel orders-panel"><div className="table-heading"><div><p className="kicker">FULFILLMENT</p><h2>অর্ডার তালিকা <span>{orders.length}</span></h2></div></div>{orders.length === 0 ? <div className="empty-state"><ShoppingBag size={28} /><h3>এখনও কোনো অর্ডার নেই</h3><p>স্টোরফ্রন্টের checkout থেকে তৈরি অর্ডার এখানে দেখা যাবে।</p></div> : <div className="order-list">{orders.map((order) => <article className="order-row" key={order.id}><div className="order-top"><div><strong>{order.id}</strong><span>{new Date(order.createdAt).toLocaleString("bn-BD")}</span></div><select value={order.status} onChange={(event) => onStatusChange(order.id, event.target.value as OrderStatus)}><option value="pending">পেন্ডিং</option><option value="processing">প্রসেসিং</option><option value="delivered">ডেলিভার্ড</option><option value="cancelled">বাতিল</option></select></div><div className="order-details"><div><small>গ্রাহক</small><b>{order.customerName}</b><span>{order.phone}</span></div><div><small>ডেলিভারি ঠিকানা</small><span>{order.address}</span><span>{order.zone === "inside" ? "ঢাকার ভিতরে · ৳৬০" : "ঢাকার বাইরে · ৳১২০"}</span></div><div><small>পণ্য</small>{order.items.map((item, index) => <span key={`${item.id}-${index}`}>{item.bn}{item.variant ? ` · ${item.variant}` : ""} × ১</span>)}</div><div className="order-total"><small>সর্বমোট</small><strong>৳{order.grandTotal.toLocaleString("bn-BD")}</strong><span>{paymentLabels[order.paymentMethod]}</span>{order.transactionId && <span className="order-trxid">TrxID: {order.transactionId}</span>}</div></div></article>)}</div>}</div>;
}

