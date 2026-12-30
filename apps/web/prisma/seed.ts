import { db } from "../src/lib/server/db";
import { hashPassword } from "../src/lib/server/password";
import { demoSizeChart } from "../src/lib/size-recommendation";
import { DEMO_PRODUCTS } from "../src/data/demo-products";

async function seed() {
  for (const [displayOrder, product] of DEMO_PRODUCTS.entries()) {
    const categoryId = product.garmentType || "other";
    await db.category.upsert({
      where: { id: categoryId },
      create: { id: categoryId, name: categoryId },
      update: {},
    });
    const { sizes, garmentType: _garmentType, ...fields } = product;
    void _garmentType;
    const data = {
      ...fields,
      categoryId,
      collections: product.collections ?? [],
      displayOrder,
      createdAt: new Date(product.createdAt),
    };
    await db.product.upsert({ where: { id: product.id }, update: data, create: data });
    for (const size of sizes) {
      const chart = demoSizeChart(size, product.gender, categoryId);
      const variant = await db.variant.upsert({
        where: { productId_size: { productId: product.id, size } },
        create: { productId: product.id, size, ...(chart ? { sizeChart: chart.ranges } : {}) },
        update: {},
      });
      if (chart && variant.sizeChart === null)
        await db.variant.update({ where: { id: variant.id }, data: { sizeChart: chart.ranges } });
      await db.inventory.upsert({
        where: { variantId: variant.id },
        create: { variantId: variant.id, quantity: 25 },
        update: {},
      });
    }
  }
  for (const account of [
    {
      email: "demo@prashna.clo",
      name: "Demo Shopper",
      password: "Demo@123",
      role: "CUSTOMER" as const,
    },
    {
      email: "admin@prashna.clo",
      name: "Demo Administrator",
      password: "Admin@123",
      role: "ADMIN" as const,
    },
  ]) {
    const { password, ...user } = account;
    await db.user.upsert({
      where: { email: user.email },
      create: { ...user, passwordHash: await hashPassword(password), cart: { create: {} } },
      update: {},
    });
  }
  console.log(
    "Seeded",
    await db.product.count(),
    "products and demo accounts (existing passwords and stock retained).",
  );
}
seed()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
