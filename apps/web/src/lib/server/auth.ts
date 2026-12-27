import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "./db";
import { HttpError } from "./http";

export const SESSION_COOKIE = "prashna-session-v3";
const TTL = 7 * 24 * 60 * 60;
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const userFields = {
  id: true,
  email: true,
  name: true,
  role: true,
  phone: true,
  address: true,
  city: true,
  createdAt: true,
  avatarType: true,
} as const;
type SafeUser = NonNullable<Awaited<ReturnType<typeof sessionUser>>>;
export function userDto(user: SafeUser) {
  const { avatarType, ...safe } = user;
  return {
    ...safe,
    created_at: safe.createdAt.toISOString(),
    user_metadata: { name: safe.name },
    avatarUrl: avatarType ? "/api/profile/avatar" : null,
  };
}
export async function sessionUser(token?: string) {
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { select: userFields } },
  });
  return session && session.expiresAt > new Date() ? session.user : null;
}
export async function requireUser(request: NextRequest, admin = false) {
  const user = await sessionUser(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) throw new HttpError(401, "Sign in required.");
  assertAccount(request, user.id);
  if (admin && user.role !== "ADMIN") throw new HttpError(403, "Administrator access required.");
  return user;
}
export function assertAccount(request: NextRequest, userId: string) {
  const expected = request.headers.get("x-prashna-account");
  if (expected && expected !== userId)
    throw new HttpError(
      409,
      "Account changed in another tab. Reload before continuing.",
      "ACCOUNT_CHANGED",
    );
}
export async function revokeSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}
export async function issueSession(
  request: NextRequest,
  response: NextResponse,
  userId: string,
  expectedHash?: string,
) {
  const token = randomBytes(32).toString("hex");
  await db.$transaction(async (tx) => {
    if (
      expectedHash &&
      !(await tx.user.findFirst({
        where: { id: userId, passwordHash: expectedHash },
        select: { id: true },
      }))
    )
      throw new HttpError(401, "Credentials changed. Please sign in again.");
    const previous = request.cookies.get(SESSION_COOKIE)?.value;
    await tx.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lte: new Date() } },
          ...(previous ? [{ tokenHash: hashToken(previous) }] : []),
        ],
      },
    });
    await tx.session.create({
      data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + TTL * 1000) },
    });
  });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: request.nextUrl.protocol === "https:",
    path: "/",
    maxAge: TTL,
  });
  return response;
}
export function clearSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
