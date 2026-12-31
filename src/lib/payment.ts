export type PaymentMethod = "cod" | "bkash" | "nagad";

export type DigitalPaymentMethod = Exclude<PaymentMethod, "cod">;


/**
 * Numbers customers are told to send money to.
 *
 * These are deliberately unset placeholders, not real accounts. Replace both
 * with the live merchant/personal numbers and the methods appear at checkout by
 * themselves; until then only cash on delivery is offered.
 */
export const merchantNumbers: Record<DigitalPaymentMethod, string> = {
  bkash: "01XXXXXXXXX",
  nagad: "01XXXXXXXXX",
};

/** A digital method is offered only once its real number is filled in above. */
export const paymentMethods: PaymentMethod[] = [
  "cod",
  ...(["bkash", "nagad"] as const).filter((method) => /^01\d{9}$/.test(merchantNumbers[method])),
];

/** bKash and Nagad are paid up front, so an order needs its TrxID to be reconciled. */
export function requiresTransactionId(method: PaymentMethod): method is DigitalPaymentMethod {
  return method === "bkash" || method === "nagad";
}
