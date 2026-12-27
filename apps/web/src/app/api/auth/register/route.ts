import { z } from "zod";
import { db } from "@/lib/server/db";
import { body, handler, json } from "@/lib/server/http";
import { issueSession, userDto, userFields } from "@/lib/server/auth";
import { hashPassword, passwordSchema } from "@/lib/server/password";
export const POST = handler(async (request) => {
  const { name, email, password } = z
    .object({
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().toLowerCase().email().max(254),
      password: passwordSchema,
    })
    .strict()
    .parse(await body(request));
  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      role: "CUSTOMER",
      cart: { create: {} },
    },
    select: userFields,
  });
  return issueSession(request, json({ user: userDto(user) }, 201), user.id);
});
