import { db } from "./db";
import type { Prisma } from "../../generated/local-prisma/client";
import type { LocalCartItem } from "@/store/cartStore";
import type { LocalOrder, PaymentMethod } from "@/lib/local-orders";
import { HttpError } from "./http";

type Client = Prisma.TransactionClient;
export const cartInclude = {
  items: { include: { variant: { include: { product: true, inventory: true } } } },
} as const;
type CartRow = Prisma.CartGetPayload<{ include: typeof cartInclude }>;
function itemsFromCart(cart: CartRow | null): LocalCartItem[] {
  return (cart?.items ?? []).map(({ variant, quantity }) => ({
    productId: variant.productId,
    productName: variant.product.name,
    productImage: variant.product.primaryImageUrl,
    brandName: variant.product.brandName,
    size: variant.size,
    quantity,
    unitPrice: variant.product.price,
    currency: variant.product.currency,
  }));
}
export async function cartItems(userId: string, client: Client = db) {
  return itemsFromCart(await client.cart.findUnique({ where: { userId }, include: cartInclude }));
}
export async function mutateCart(
  userId: string,
  input: { productId: string; size: string; quantity: number; action: "add" | "set" | "remove" },
) {
  return db.$transaction(async (tx) => {
    const cart = await tx.cart.upsert({ where: { userId }, create: { userId }, update: {} });
    const variant = await tx.variant.findUnique({
      where: { productId_size: { productId: input.productId, size: input.size } },
      include: { inventory: true },
    });
    if (!variant) throw new HttpError(404, "Product size not found.");
    const key = { cartId: cart.id, variantId: variant.id };
    if (input.action === "remove") await tx.cartItem.deleteMany({ where: key });
    else {
      const previous = await tx.cartItem.findUnique({ where: { cartId_variantId: key } });
      const quantity =
        input.action === "add" ? (previous?.quantity ?? 0) + input.quantity : input.quantity;
      if (quantity > 10 || quantity > (variant.inventory?.quantity ?? 0))
        throw new HttpError(409, "Requested quantity is unavailable.");
      await tx.cartItem.upsert({
        where: { cartId_variantId: key },
        create: { ...key, quantity },
        update: { quantity },
      });
    }
    return cartItems(userId, tx);
  });
}
export const orderInclude = { items: true, payment: true } as const;
type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;
export function orderDto(order: OrderRow): LocalOrder {
  return {
    id: order.id,
    createdAt: order.createdAt.toISOString(),
    customer: {
      fullName: order.fullName,
      phone: order.phone,
      address: order.address,
      city: order.city,
    },
    items: order.items.map(({ id, orderId, ...item }) => {
      void id;
      void orderId;
      return item;
    }),
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    total: order.total,
    paymentMethod: order.payment?.method as PaymentMethod,
    paymentStatus: order.payment?.status as LocalOrder["paymentStatus"],
    transactionId: order.payment?.transactionId ?? undefined,
    orderStatus: order.status as LocalOrder["orderStatus"],
  };
}
export async function checkout(
  userId: string,
  input: {
    requestId: string;
    customer: LocalOrder["customer"];
    method: PaymentMethod;
    quote: Pick<LocalCartItem, "productId" | "size" | "quantity" | "unitPrice">[];
  },
) {
  return db.$transaction(async (tx) => {
    const prior = await tx.order.findUnique({
      where: { userId_requestId: { userId, requestId: input.requestId } },
      include: orderInclude,
    });
    if (prior) return orderDto(prior);
    const cart = await tx.cart.findUnique({ where: { userId }, include: cartInclude });
    if (!cart?.items.length) throw new HttpError(409, "Your cart is empty.");
    const items = itemsFromCart(cart);
    const canonical = (rows: typeof input.quote) =>
      JSON.stringify(
        rows
          .map(({ productId, size, quantity, unitPrice }) =>
            JSON.stringify([productId, size, quantity, unitPrice]),
          )
          .sort(),
      );
    if (canonical(input.quote) !== canonical(items))
      throw new HttpError(
        409,
        "Your cart or prices changed. Review your cart before checking out.",
        "CART_CHANGED",
      );
    for (const item of cart.items) {
      const updated = await tx.inventory.updateMany({
        where: { variantId: item.variantId, quantity: { gte: item.quantity } },
        data: { quantity: { decrement: item.quantity } },
      });
      if (updated.count !== 1)
        throw new HttpError(409, "Some items are no longer available. Update your cart.");
    }
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0),
      deliveryFee = 150;
    const total = subtotal + deliveryFee;
    const order = await tx.order.create({
      data: {
        userId,
        requestId: input.requestId,
        ...input.customer,
        subtotal,
        deliveryFee,
        total,
        items: { create: items },
        payment: {
          create: {
            method: input.method,
            status: input.method === "cod" ? "Payment on delivery" : "Demo paid",
            amount: total,
            simulated: true,
            transactionId: input.method === "cod" ? undefined : "DEMO-" + crypto.randomUUID(),
          },
        },
      },
      include: orderInclude,
    });
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return orderDto(order);
  });
}
