import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { body, handler, json, HttpError } from "@/lib/server/http";
import { checkout, orderDto, orderInclude } from "@/lib/server/shopping";
import { normalizeNepaliDigits } from "@/lib/demo-checkout";
export const GET = handler(async (request) => {
  const user = await requireUser(request);
  const id = request.nextUrl.searchParams.get("id");
  if (id) {
    const order = await db.order.findFirst({
      where: { id, userId: user.id },
      include: orderInclude,
    });
    if (!order) throw new HttpError(404, "Order not found.");
    return json({ order: orderDto(order) });
  }
  const orders = await db.order.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: orderInclude,
  });
  return json({ orders: orders.map(orderDto) });
});
export const POST = handler(async (request) => {
  const user = await requireUser(request);
  const input = z
    .object({
      requestId: z.string().uuid(),
      quote: z
        .array(
          z
            .object({
              productId: z.string().min(1).max(100),
              size: z.string().min(1).max(100),
              quantity: z.number().int().min(1).max(10),
              unitPrice: z.number().int().nonnegative(),
            })
            .strict(),
        )
        .min(1)
        .max(250),
      method: z.enum(["fonepay", "esewa", "khalti", "card", "cod"]),
      customer: z
        .object({
          fullName: z.string().trim().min(1).max(100),
          phone: z
            .string()
            .trim()
            .transform(normalizeNepaliDigits)
            .pipe(z.string().regex(/^9\d{9}$/)),
          address: z.string().trim().min(1).max(300),
          city: z.string().trim().min(1).max(100),
        })
        .strict(),
    })
    .strict()
    .parse(await body(request));
  return json({ order: await checkout(user.id, input) }, 201);
});
