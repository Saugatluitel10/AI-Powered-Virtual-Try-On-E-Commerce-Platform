import { NextResponse } from "next/server";
import sharp from "sharp";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { handler, HttpError, json, limitedBytes } from "@/lib/server/http";
import { garmentFor } from "@/lib/try-on/garments";
export const runtime = "nodejs";
const select = {
  id: true,
  productId: true,
  createdAt: true,
  product: { select: { name: true, nameNe: true } },
} as const;

export const GET = handler(async (request) => {
  const user = await requireUser(request);
  const id = request.nextUrl.searchParams.get("id");
  const where = { userId: user.id, status: "completed", image: { not: null } };
  if (id) {
    const result = await db.tryOnSession.findFirst({
      where: { ...where, id },
      select: { image: true },
    });
    if (!result?.image) throw new HttpError(404, "Preview not found.");
    return new NextResponse(new Uint8Array(result.image), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
  return json({
    sessions: await db.tryOnSession.findMany({
      where,
      select,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 20,
    }),
  });
});
export const POST = handler(async (request) => {
  const user = await requireUser(request);
  const productId = request.nextUrl.searchParams.get("productId");
  if (
    !productId ||
    !garmentFor(productId) ||
    !(await db.product.findFirst({
      where: { id: productId, isTryonEnabled: true },
      select: { id: true },
    }))
  )
    throw new HttpError(400, "This garment is not supported.");
  const bytes = await limitedBytes(request, 2 * 1024 * 1024);
  let image: Buffer;
  try {
    const input = sharp(bytes, { limitInputPixels: 1024 * 1024, failOn: "warning" });
    const m = await input.metadata();
    if (
      !["jpeg", "png", "webp"].includes(m.format ?? "") ||
      (m.pages ?? 1) !== 1 ||
      !m.width ||
      !m.height ||
      m.width > 1024 ||
      m.height > 1024 ||
      Math.min(m.width, m.height) < 128 ||
      Math.max(m.width, m.height) > 8 * Math.min(m.width, m.height)
    )
      throw new Error("Invalid preview");
    image = await input.rotate().webp({ quality: 85 }).toBuffer();
  } catch {
    throw new HttpError(415, "Choose a valid preview image.");
  }
  const session = await db.$transaction(async (tx) => {
    if (
      (await tx.tryOnSession.count({
        where: { userId: user.id, status: "completed", image: { not: null } },
      })) >= 20
    )
      throw new HttpError(409, "History is full. Delete a preview before saving.");
    return tx.tryOnSession.create({
      data: {
        userId: user.id,
        productId,
        status: "completed",
        image: new Uint8Array(image),
        result: { method: "pose-guided-2d", format: "image/webp" },
      },
      select,
    });
  });
  return json({ session }, 201);
});
export const DELETE = handler(async (request) => {
  const user = await requireUser(request),
    id = request.nextUrl.searchParams.get("id");
  if (!id) throw new HttpError(400, "Preview ID required.");
  const removed = await db.tryOnSession.deleteMany({
    where: { id, userId: user.id, status: "completed", image: { not: null } },
  });
  if (!removed.count) throw new HttpError(404, "Preview not found.");
  return json({ deleted: true });
});
