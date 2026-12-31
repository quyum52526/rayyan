"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PaymentMethod } from "@/lib/payment";
import { defaultVariant, findVariant, getProductAvailability, normalizeProducts, type Product, type ProductVariant } from "@/lib/products";
import { addDeletedProductId, getDeletedProductIds, getPendingProducts, getStoredProducts, removeDeletedProductId, setPendingProducts, setStoredProducts } from "@/lib/product-storage";

export type OrderStatus = "pending" | "processing" | "delivered" | "cancelled";

export type CustomerOrder = {
  id: string;
  customerName: string;
  phone: string;
  address: string;
  zone: "inside" | "outside";
  paymentMethod: PaymentMethod;
  transactionId?: string;
  status: OrderStatus;
  /** Orders placed before pack sizes existed have no `variant`. */
  items: (Product & { variant?: string })[];
  subtotal: number;
  deliveryFee: number;
  grandTotal: number;
  createdAt: string;
};

/** One unit in the cart: the product priced as the pack size the shopper picked. */
export type CartItem = Product & { variant: string };

/** One pack size of one product, in some quantity — what every "add to cart" hands the store. */
export type CartAddition = { productId: number; variant: string; unitPrice: number; quantity: number; totalPrice: number };

export function cartAddition(product: Product, variant: ProductVariant = defaultVariant(product), quantity = 1): CartAddition {
  return { productId: product.id, variant: variant.size, unitPrice: variant.price, quantity, totalPrice: variant.price * quantity };
}

type StoredCartItem = {
  productId: string;
  variantId?: string;
  quantity: number;
};

type StoreContextValue = {
  products: Product[];
  /** False until the first catalog load settles, so an empty list is not read as "no products". */
  catalogReady: boolean;
  catalogSource: "cloud" | "local";
  pendingProducts: Product[];
  cart: CartItem[];
  orders: CustomerOrder[];
  addProduct: (product: Product) => Promise<"server" | "local">;
  updateProduct: (product: Product) => Promise<"server" | "local">;
  deleteProduct: (id: number) => Promise<"server" | "local">;
  syncLocalProducts: () => Promise<number>;
  syncProgress: { current: number; total: number } | null;
  addToCart: (addition: CartAddition) => void;
  removeFromCart: (index: number) => void;
  clearCart: () => void;
  /** Records the order in this browser and returns it. Sending it to the shop is the caller's job. */
  createOrder: (order: Omit<CustomerOrder, "id" | "createdAt" | "status">) => CustomerOrder;
  updateOrderStatus: (id: string, status: OrderStatus) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);
const CART_KEY = "rayyan-cart";
const ORDERS_KEY = "rayyan-orders";

async function fetchCatalog() {
  const response = await fetch("/api/products", { cache: "no-store" });
  if (!response.ok) throw new Error(`Product request failed with ${response.status}.`);
  const payload = await response.json() as Product[] | { products: Product[] };
  return normalizeProducts(Array.isArray(payload) ? payload : payload.products);
}

async function cacheCatalog(products: Product[]) {
  try {
    await setStoredProducts(products);
  } catch (error) {
    console.warn("Unable to cache the product catalog locally.", error);
  }
}
function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) as T : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (error) { console.warn(`Unable to save ${key} to localStorage.`, error); }
}

function normalizeCart(value: unknown, availableProducts: Product[]): StoredCartItem[] {
  if (!Array.isArray(value)) return [];
  const productIds = new Set(availableProducts.map((product) => String(product.id)));
  const items = value.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const record = item as Partial<StoredCartItem> & Partial<Product>;
    const productId = typeof record.productId === "string" ? record.productId : typeof record.id === "number" ? String(record.id) : "";
    if (!productIds.has(productId)) return [];
    const quantity = typeof record.quantity === "number" && record.quantity > 0 ? Math.floor(record.quantity) : 1;
    return [{ productId, ...(record.variantId ? { variantId: record.variantId } : {}), quantity }];
  });
  return items.reduce<StoredCartItem[]>((current, item) => {
    const existing = current.find((entry) => entry.productId === item.productId && entry.variantId === item.variantId);
    if (existing) existing.quantity += item.quantity;
    else current.push(item);
    return current;
  }, []);
}

export function StoreProvider({ children, initialProducts = [] }: { children: ReactNode; initialProducts?: Product[] }) {
  // Server-rendered seed: the catalog the layout already read, so the first paint shows real
  // counts and product art rather than an empty catalog waiting on the client fetch.
  const [products, setProducts] = useState<Product[]>(() => normalizeProducts(initialProducts));
  const [catalogReady, setCatalogReady] = useState(initialProducts.length > 0);
  const [catalogSource, setCatalogSource] = useState<"cloud" | "local">("cloud");
  const [pendingProducts, setPendingProductsState] = useState<Product[]>([]);
  const [syncProgress, setSyncProgress] = useState<{ current: number; total: number } | null>(null);
  const [storedCart, setStoredCart] = useState<StoredCartItem[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [hydrated, setHydrated] = useState(false);
  // Read inside the load effect without making the seed a dependency of it.
  const seededProducts = useRef(products);

  useEffect(() => {
    let active = true;
    const loadStore = async () => {
      let activeProducts: Product[] = [];
      let localProducts: Product[] | null = null;
      let deletedIds = new Set<number>();
      try { deletedIds = new Set(await getDeletedProductIds()); } catch (error) { console.warn("Unable to read deleted product ids.", error); }
      try { const cached = await getStoredProducts(); localProducts = cached ? normalizeProducts(cached) : null; } catch (error) { console.warn("Unable to read the local product catalog.", error); }
      try {
        activeProducts = await fetchCatalog();
        // Only products the admin explicitly queued while offline are re-added. The cached
        // catalog is never merged back in: it can still hold products deleted since it was
        // written, and merging it would resurrect them.
        const pending = normalizeProducts(await getPendingProducts()).filter((product) => !deletedIds.has(product.id));
        await setPendingProducts(pending);
        await cacheCatalog(activeProducts);
        if (pending.length > 0) {
          const cloudIds = new Set(activeProducts.map((product) => product.id));
          activeProducts = [...activeProducts, ...pending.filter((product) => !cloudIds.has(product.id))];
        }
        if (active) setCatalogSource("cloud");
      } catch (error) {
        console.warn("Unable to load products from the API; using the local catalog.", error);
        // The server-rendered seed outranks nothing, but it beats going blank when neither the
        // API nor the IndexedDB cache can answer.
        activeProducts = (localProducts || seededProducts.current).filter((product) => !deletedIds.has(product.id));
        if (active) setCatalogSource("local");
      }
      if (active) {
        try {
          const pending = normalizeProducts(await getPendingProducts()).filter((product) => !deletedIds.has(product.id));
          setPendingProductsState(pending);
          const cloudIds = new Set(activeProducts.map((product) => product.id));
          activeProducts = [...activeProducts, ...pending.filter((product) => !cloudIds.has(product.id))];
        } catch (error) {
          console.warn("Unable to read pending local products.", error);
        }
        setProducts(activeProducts);
        setStoredCart(normalizeCart(readStorage<unknown>(CART_KEY, []), activeProducts));
        setOrders(readStorage(ORDERS_KEY, []));
        setCatalogReady(true);
        setHydrated(true);
      }
    };
    void loadStore();
    return () => { active = false; };
  }, []);

  useEffect(() => { if (hydrated) writeStorage(CART_KEY, storedCart); }, [hydrated, storedCart]);
  useEffect(() => { if (hydrated) writeStorage(ORDERS_KEY, orders); }, [hydrated, orders]);

  const cart = useMemo(() => storedCart.flatMap((item) => {
    const product = products.find((entry) => String(entry.id) === item.productId);
    if (!product) return [];
    // Priced from the live catalog rather than anything stored, so price edits reach carts
    // already in progress and a hand-edited localStorage entry cannot set its own price.
    const variant = findVariant(product, item.variantId);
    const unit: CartItem = { ...product, price: variant.price, oldPrice: variant.originalPrice, variant: variant.size };
    return Array.from({ length: item.quantity }, () => unit);
  }), [products, storedCart]);

  const value: StoreContextValue = {
    products,
    catalogReady,
    catalogSource,
    pendingProducts,
    syncProgress,
    cart,
    orders,
    addProduct: async (product) => {
      try {
        await removeDeletedProductId(product.id);
        const response = await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(product) });
        if (!response.ok) throw new Error(`Product save failed with ${response.status}.`);
        const payload = await response.json() as { success: boolean; products: Product[] };
        if (!payload.success || !Array.isArray(payload.products)) throw new Error("Invalid product save response.");
        const nextProducts = payload.products;
        setProducts(nextProducts);
        await cacheCatalog(nextProducts);
        const pending = await getPendingProducts();
        await setPendingProducts(pending.filter((item) => item.id !== product.id));
        setPendingProductsState(pending.filter((item) => item.id !== product.id));
        setCatalogSource("cloud");
        return "server";
      } catch (error) {
        console.warn("Unable to save product to the API; saving locally instead.", error);
        const nextProducts = products.some((item) => item.id === product.id) ? products.map((item) => item.id === product.id ? product : item) : [...products, product];
        await cacheCatalog(nextProducts);
        setProducts(nextProducts);
        const pending = await getPendingProducts();
        const nextPending = pending.some((item) => item.id === product.id) ? pending.map((item) => item.id === product.id ? product : item) : [...pending, product];
        await setPendingProducts(nextPending);
        setPendingProductsState(nextPending);
        setCatalogSource("local");
        return "local";
      }
    },
    updateProduct: async (product) => {
      try {
        await removeDeletedProductId(product.id);
        const response = await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(product) });
        if (!response.ok) throw new Error(`Product save failed with ${response.status}.`);
        const payload = await response.json() as { success: boolean; products: Product[] };
        if (!payload.success || !Array.isArray(payload.products)) throw new Error("Invalid product update response.");
        const nextProducts = payload.products;
        setProducts(nextProducts);
        await cacheCatalog(nextProducts);
        const pending = await getPendingProducts();
        await setPendingProducts(pending.filter((item) => item.id !== product.id));
        setPendingProductsState(pending.filter((item) => item.id !== product.id));
        setCatalogSource("cloud");
        return "server";
      } catch (error) {
        console.warn("Unable to update product through the API; saving locally instead.", error);
        const nextProducts = products.map((item) => item.id === product.id ? product : item);
        await cacheCatalog(nextProducts);
        setProducts(nextProducts);
        const pending = await getPendingProducts();
        const nextPending = pending.some((item) => item.id === product.id) ? pending.map((item) => item.id === product.id ? product : item) : [...pending, product];
        await setPendingProducts(nextPending);
        setPendingProductsState(nextPending);
        setCatalogSource("local");
        return "local";
      }
    },
    deleteProduct: async (id) => {
      try {
        await addDeletedProductId(id);
        const response = await fetch(`/api/products?id=${id}`, { method: "DELETE" });
        if (!response.ok) throw new Error(`Product delete failed with ${response.status}.`);
        const payload = await response.json() as { success: boolean; products: Product[] };
        if (!payload.success || !Array.isArray(payload.products)) throw new Error("Invalid product delete response.");
        const nextProducts = payload.products;
        setProducts(nextProducts);
        await cacheCatalog(nextProducts);
        const pending = await getPendingProducts();
        await setPendingProducts(pending.filter((item) => item.id !== id));
        setPendingProductsState(pending.filter((item) => item.id !== id));
        setCatalogSource("cloud");
        return "server";
      } catch (error) {
        console.warn("Unable to delete product through the API; deleting locally instead.", error);
        const nextProducts = products.filter((item) => item.id !== id);
        await cacheCatalog(nextProducts);
        setProducts(nextProducts);
        const pending = await getPendingProducts();
        const nextPending = pending.filter((item) => item.id !== id);
        await setPendingProducts(nextPending);
        setPendingProductsState(nextPending);
        setCatalogSource("local");
        return "local";
      }
    },
    syncLocalProducts: async () => {
      const deletedIds = new Set(await getDeletedProductIds());
      const pending = (await getPendingProducts()).filter((product) => !deletedIds.has(product.id));
      let synced = 0;
      let syncedProducts = products;
      setSyncProgress({ current: 0, total: pending.length });
      try {
        for (const product of pending) {
          const uploadedProduct = { ...product };
          for (const field of ["image", "image2"] as const) {
            const value = uploadedProduct[field];
            if (!value?.startsWith("data:image/")) continue;
            const uploadResponse = await fetch("/api/upload", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ data: value, filename: `${product.id}-${field}` }),
            });
            if (!uploadResponse.ok) throw new Error(`Image upload failed with ${uploadResponse.status}.`);
            const uploadResult = await uploadResponse.json() as { success: boolean; url: string };
            if (!uploadResult.success || !uploadResult.url) throw new Error("Invalid image upload response.");
            uploadedProduct[field] = uploadResult.url;
          }
          const response = await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(uploadedProduct) });
          if (!response.ok) throw new Error(`Product sync failed with ${response.status}.`);
          const payload = await response.json() as { success: boolean; products: Product[] };
          if (!payload.success || !Array.isArray(payload.products)) throw new Error("Invalid product sync response.");
          syncedProducts = payload.products;
          setProducts(syncedProducts);
          synced += 1;
          const remaining = pending.slice(synced);
          await setPendingProducts(remaining);
          setPendingProductsState(remaining);
          setSyncProgress({ current: synced, total: pending.length });
        }
        setCatalogSource("cloud");
        await cacheCatalog(syncedProducts);
        return synced;
      } finally {
        setSyncProgress(null);
      }
    },
    // unitPrice and totalPrice are not stored: the cart re-prices each line from the catalog on read.
    addToCart: ({ productId, variant, quantity }) => {
      // Coming-soon and sold-out items can be previewed but never enter the cart, whichever button asked.
      const product = products.find((item) => item.id === productId);
      if (product && getProductAvailability(product) !== "available") return;
      setStoredCart((current) => {
      const id = String(productId);
      const variantId = variant || undefined;
      const count = Number.isFinite(quantity) && quantity >= 1 ? Math.floor(quantity) : 1;
      const existing = current.find((item) => item.productId === id && item.variantId === variantId);
      if (existing) return current.map((item) => item === existing ? { ...item, quantity: item.quantity + count } : item);
      return [...current, { productId: id, ...(variantId ? { variantId } : {}), quantity: count }];
      });
    },
    removeFromCart: (index) => setStoredCart((current) => {
      let itemIndex = 0;
      return current.flatMap((item) => {
        if (index < itemIndex || index >= itemIndex + item.quantity) {
          itemIndex += item.quantity;
          return [item];
        }
        itemIndex += item.quantity;
        return item.quantity > 1 ? [{ ...item, quantity: item.quantity - 1 }] : [];
      });
    }),
    clearCart: () => setStoredCart([]),
    createOrder: (order) => {
      const placed: CustomerOrder = { ...order, id: `RY-${Date.now().toString().slice(-6)}`, createdAt: new Date().toISOString(), status: "pending" };
      setOrders((current) => [placed, ...current]);
      setStoredCart([]);
      return placed;
    },
    updateOrderStatus: (id, status) => setOrders((current) => current.map((order) => order.id === id ? { ...order, status } : order)),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProvider");
  return context;
}
