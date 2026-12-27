import { requireUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { handler, json } from "@/lib/server/http";
export const GET = handler(async (request) => {
  await requireUser(request, true);
  const [customers, products, orders, stock] = await Promise.all([
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count(),
    db.order.count(),
    db.inventory.aggregate({ _sum: { quantity: true } }),
  ]);
  return json({ customers, products, orders, stock: stock._sum.quantity ?? 0 });
});
