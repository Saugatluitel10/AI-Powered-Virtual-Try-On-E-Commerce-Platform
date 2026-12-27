import { db } from "@/lib/server/db";
import { requireUser, userDto, userFields } from "@/lib/server/auth";
import { handler, HttpError, json } from "@/lib/server/http";
import { NextResponse } from "next/server";
function imageType(bytes: Buffer) {
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "image/png";
  if (bytes.length >= 4 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
    return "image/jpeg";
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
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
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
export const POST = handler(async (request) => {
  const user = await requireUser(request);
  const length = Number(request.headers.get("content-length"));
  if (length > 2 * 1024 * 1024) throw new HttpError(413, "Maximum image size is 2 MB.");
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > 2 * 1024 * 1024) throw new HttpError(413, "Maximum image size is 2 MB.");
  const avatarType = imageType(bytes);
  if (!avatarType) throw new HttpError(415, "Choose a JPG, PNG or WebP image.");
  return json({
    user: userDto(
      await db.user.update({
        where: { id: user.id },
        data: { avatar: bytes, avatarType },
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
