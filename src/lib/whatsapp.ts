import type { CustomerOrder } from "@/lib/store";

/** Orders and customer support both land on this number (country code first, no plus sign). */
export const WHATSAPP_NUMBER = "8801962434901";
export const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`;

const taka = (value: number) => `৳${value.toLocaleString("bn-BD")}`;
const paymentLabels: Record<CustomerOrder["paymentMethod"], string> = { cod: "ক্যাশ অন ডেলিভারি", bkash: "বিকাশ", nagad: "নগদ" };

/**
 * The order as a ready-to-send WhatsApp message. Always in Bangla, whichever language the
 * shopper browsed in, because the shop owner is the one who reads it.
 */
export function orderMessage(order: CustomerOrder): string {
  // The cart holds one entry per unit, so identical packs are counted back into one line.
  const lines = new Map<string, { label: string; quantity: number; total: number }>();
  for (const item of order.items) {
    const key = `${item.id}|${item.variant ?? ""}`;
    const line = lines.get(key) ?? { label: `${item.bn}${item.variant ? ` (${item.variant})` : ""}`, quantity: 0, total: 0 };
    lines.set(key, { ...line, quantity: line.quantity + 1, total: line.total + item.price });
  }

  return [
    `*নতুন অর্ডার: ${order.id}*`,
    "",
    ...[...lines.values()].map((line, index) => `${(index + 1).toLocaleString("bn-BD")}. ${line.label} × ${line.quantity.toLocaleString("bn-BD")} = ${taka(line.total)}`),
    "",
    `পণ্যের দাম: ${taka(order.subtotal)}`,
    `ডেলিভারি: ${taka(order.deliveryFee)} (${order.zone === "inside" ? "চট্টগ্রামের ভেতরে" : "চট্টগ্রামের বাহিরে"})`,
    `*সর্বমোট: ${taka(order.grandTotal)}*`,
    "",
    `নাম: ${order.customerName.trim()}`,
    `ফোন: ${order.phone.trim()}`,
    `ঠিকানা: ${order.address.trim()}`,
    `পেমেন্ট: ${paymentLabels[order.paymentMethod]}${order.transactionId ? ` (TrxID: ${order.transactionId})` : ""}`,
  ].join("\n");
}

export function orderWhatsAppUrl(order: CustomerOrder): string {
  return `${WHATSAPP_URL}?text=${encodeURIComponent(orderMessage(order))}`;
}
