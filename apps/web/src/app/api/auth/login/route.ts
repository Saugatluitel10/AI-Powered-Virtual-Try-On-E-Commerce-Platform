import { z } from "zod";
import { db } from "@/lib/server/db";
import { body, handler, HttpError, json } from "@/lib/server/http";
import { issueSession, userDto, userFields } from "@/lib/server/auth";
import { verifyPassword } from "@/lib/server/password";

// Small demo-local throttle: bounds repeated attempts without an external service.
const failures = new Map<string, { count: number; until: number }>();
const dummyHash = "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6Ttxa5xCqK5ec1as0oIcfW0Vq.2TS";
export const POST = handler(async (request) => {
  const { email, password } = z
    .object({
      email: z.string().trim().toLowerCase().email().max(254),
      password: z.string().min(1).max(72),
    })
    .parse(await body(request));
  const now = Date.now();
  for (const [key, entry] of failures) if (entry.until <= now) failures.delete(key);
  const attempts = failures.get(email);
  if (attempts && attempts.count >= 8)
    throw new HttpError(429, "Too many attempts. Try again in 10 minutes.");
  if (!attempts && failures.size >= 2000) throw new HttpError(429, "Try again later.");
  // Reserve before awaiting bcrypt so concurrent attempts cannot bypass the throttle.
  failures.set(email, {
    count: (attempts?.count ?? 0) + 1,
    until: attempts?.until ?? now + 600_000,
  });
  const user = await db.user.findUnique({
    where: { email },
    select: { ...userFields, passwordHash: true },
  });
  const valid = await verifyPassword(password, user?.passwordHash ?? dummyHash);
  if (!user || !valid) {
    throw new HttpError(401, "Invalid email or password.");
  }
  failures.delete(email);
  const { passwordHash: _hash, ...safe } = user;
  void _hash;
  return issueSession(request, json({ user: userDto(safe) }), safe.id, _hash);
});
