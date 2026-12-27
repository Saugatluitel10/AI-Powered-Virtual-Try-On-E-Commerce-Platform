import {
  clearSession,
  revokeSession,
  sessionUser,
  SESSION_COOKIE,
  assertAccount,
} from "@/lib/server/auth";
import { handler, json } from "@/lib/server/http";
export const POST = handler(async (request) => {
  const user = await sessionUser(request.cookies.get(SESSION_COOKIE)?.value);
  if (user) assertAccount(request, user.id);
  await revokeSession(request);
  return clearSession(json({ ok: true }));
});
