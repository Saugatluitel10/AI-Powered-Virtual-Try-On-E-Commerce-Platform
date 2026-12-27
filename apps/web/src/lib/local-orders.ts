import type { LocalCartItem } from "@/store/cartStore";

export type PaymentMethod = "fonepay" | "esewa" | "khalti" | "card" | "cod";

export interface LocalOrder {
  id: string;
  createdAt: string;
  customer: { fullName: string; phone: string; address: string; city: string };
  items: LocalCartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: "Demo paid" | "Payment on delivery";
  transactionId?: string;
  orderStatus: "Confirmed";
}

export function paymentLabel(method: PaymentMethod) {
  return {
    fonepay: "Fonepay",
    esewa: "eSewa",
    khalti: "Khalti",
    card: "Credit or Debit Card",
    cod: "Cash on Delivery",
  }[method];
}
