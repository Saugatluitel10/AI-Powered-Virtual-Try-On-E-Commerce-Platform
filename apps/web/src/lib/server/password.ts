import bcrypt from "bcryptjs";
import { z } from "zod";

export const passwordSchema = z
  .string()
  .min(8)
  .max(72)
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password exceeds bcrypt's 72-byte limit",
  )
  .refine(
    (value) => /[A-Z]/.test(value) && /\d/.test(value),
    "Use an uppercase letter and a number",
  );
export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const verifyPassword = (password: string, hash: string) =>
  Buffer.byteLength(password, "utf8") <= 72
    ? bcrypt.compare(password, hash)
    : Promise.resolve(false);
