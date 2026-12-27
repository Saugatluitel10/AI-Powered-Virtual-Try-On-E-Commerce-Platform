import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireUser, userDto, userFields, clearSession } from "@/lib/server/auth";
import { body, handler, json, HttpError } from "@/lib/server/http";
import { verifyPassword } from "@/lib/server/password";
import { normalizeNepaliDigits } from "@/lib/demo-checkout";
export const GET = handler(async (request) => json({ user: userDto(await requireUser(request)) }));
export const PATCH = handler(async (request) => {
  const user = await requireUser(request);
  const data = z
    .object({
      name: z.string().trim().min(2).max(100),
      phone: z
        .string()
        .trim()
        .transform(normalizeNepaliDigits)
        .pipe(z.string().regex(/^(9\d{9})?$/)),
      address: z.string().trim().max(300),
      city: z.string().trim().max(100),
    })
    .strict()
    .parse(await body(request));
  return json({
    user: userDto(await db.user.update({ where: { id: user.id }, data, select: userFields })),
  });
});
export const DELETE = handler(async (request) => {
  const user = await requireUser(request);
  const { password } = z
    .object({ password: z.string().min(1).max(72) })
    .strict()
    .parse(await body(request));
  const record = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(password, record.passwordHash)))
    throw new HttpError(403, "Incorrect password.");
  const deleted = await db.user.deleteMany({
    where: { id: user.id, passwordHash: record.passwordHash },
  });
  if (deleted.count !== 1) throw new HttpError(409, "Credentials changed. Please sign in again.");
  return clearSession(json({ ok: true }));
});
