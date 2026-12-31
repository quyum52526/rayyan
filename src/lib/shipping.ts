/**
 * Single source of truth for delivery pricing.
 */
export type DeliveryZone = "inside" | "outside";

export const DELIVERY_RATES: Record<DeliveryZone, number> = {
  inside: 60,
  outside: 120,
};

export function deliveryFeeFor(zone: DeliveryZone): number {
  return DELIVERY_RATES[zone];
}
