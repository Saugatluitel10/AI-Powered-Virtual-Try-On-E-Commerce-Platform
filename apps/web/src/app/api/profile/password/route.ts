import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireUser, issueSession } from "@/lib/server/auth";
import { body, handler, json, HttpError } from "@/lib/server/http";
import { passwordSchema, hashPassword, verifyPassword } from "@/lib/server/password";
export const POST = handler(async (request) => {
  const user = await requireUser(request);
  const { currentPassword, newPassword } = z
    .object({ currentPassword: z.string().min(1).max(72), newPassword: passwordSchema })
    .strict()
    .parse(await body(request));
  const record = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(currentPassword, record.passwordHash)))
    throw new HttpError(403, "Incorrect password.");
  const passwordHash = await hashPassword(newPassword);
  await db.$transaction(async (tx) => {
    const updated = await tx.user.updateMany({
      where: { id: user.id, passwordHash: record.passwordHash },
      data: { passwordHash },
    });
    if (updated.count !== 1) throw new HttpError(409, "Credentials changed. Please sign in again.");
    await tx.session.deleteMany({ where: { userId: user.id } });
  });
  return issueSession(request, json({ ok: true }), user.id, passwordHash);
});
