import { parseChartRow } from "@/lib/size-recommendation";
import { garmentFor } from "@/lib/try-on/garments";
import { db } from "@/lib/server/db";
import { handler, json } from "@/lib/server/http";
import type { Product } from "@/types/product";
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
export const GET = handler(async () => {
  const rows = await db.product.findMany({
    orderBy: { displayOrder: "asc" },
    include: { variants: { include: { inventory: true } } },
  });
  const products: Product[] = rows.map(({ variants, categoryId, displayOrder, ...row }) => {
    void displayOrder;
    return {
      ...row,
      isTryonEnabled: row.isTryonEnabled && Boolean(garmentFor(row.id)),
      nameNe: row.nameNe ?? undefined,
      descriptionNe: row.descriptionNe ?? undefined,
      garmentType: categoryId,
      sizes: variants.filter((v) => (v.inventory?.quantity ?? 0) > 0).map((v) => v.size),
      sizeChart: variants.flatMap((v) => {
        const chart = parseChartRow(v.size, v.sizeChart);
        return chart ? [chart] : [];
      }),
      collections: strings(row.collections),
      colors: strings(row.colors),
      images: strings(row.images),
      suitableBodyTypes: strings(row.suitableBodyTypes),
      createdAt: row.createdAt.toISOString(),
    };
  });
  return json({ products });
});
