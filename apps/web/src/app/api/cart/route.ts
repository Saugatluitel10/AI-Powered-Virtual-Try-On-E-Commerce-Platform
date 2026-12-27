import { z } from "zod";
import { requireUser } from "@/lib/server/auth";
import { cartItems, mutateCart } from "@/lib/server/shopping";
import { body, handler, json } from "@/lib/server/http";
export const GET = handler(async (request) => {
  const user = await requireUser(request);
  return json({ items: await cartItems(user.id) });
});
export const POST = handler(async (request) => {
  const user = await requireUser(request);
  const input = z
    .object({
      productId: z.string().max(100),
      size: z.string().max(30),
      quantity: z.number().int().min(1).max(10),
      action: z.enum(["add", "set", "remove"]),
    })
    .strict()
    .parse(await body(request));
  return json({ items: await mutateCart(user.id, input) });
});
