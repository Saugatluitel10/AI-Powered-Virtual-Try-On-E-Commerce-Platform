import { db } from "@/lib/server/db";
import { requireUser, userDto, userFields } from "@/lib/server/auth";
import { handler, HttpError, json, limitedBytes } from "@/lib/server/http";
import { NextResponse } from "next/server";
import sharp from "sharp";

async function safeAvatar(bytes: Buffer) {
  try {
    const image = sharp(bytes, { limitInputPixels: 20_000_000, failOn: "warning" });
    const metadata = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(metadata.format ?? "") || (metadata.pages ?? 1) !== 1)
      throw new Error("Unsupported image format");
    // Decode fully, correct orientation, strip EXIF/GPS metadata and store a small static image.
    return await image
      .rotate()
      .resize(512, 512, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new HttpError(
      415,
      "Choose a valid static JPG, PNG or WebP image (maximum 20 megapixels).",
    );
  }
}
export const GET = handler(async (request) => {
  const user = await requireUser(request);
  const record = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { avatar: true, avatarType: true },
  });
  if (!record.avatar || !record.avatarType) throw new HttpError(404, "No profile image.");
  return new NextResponse(new Uint8Array(record.avatar), {
    headers: {
      "Content-Type": record.avatarType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
export const POST = handler(async (request) => {
  const user = await requireUser(request);
  const bytes = await limitedBytes(request, 2 * 1024 * 1024);
  const avatar = await safeAvatar(bytes);
  return json({
    user: userDto(
      await db.user.update({
        where: { id: user.id },
        data: { avatar: new Uint8Array(avatar), avatarType: "image/webp" },
        select: userFields,
      }),
    ),
  });
});
export const DELETE = handler(async (request) => {
  const user = await requireUser(request);
  return json({
    user: userDto(
      await db.user.update({
        where: { id: user.id },
        data: { avatar: null, avatarType: null },
        select: userFields,
      }),
    ),
  });
});
