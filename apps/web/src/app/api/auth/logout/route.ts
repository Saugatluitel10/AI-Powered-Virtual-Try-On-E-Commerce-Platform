import { clearSession, revokeSession } from "@/lib/server/auth";
import { handler, json } from "@/lib/server/http";
export const POST = handler(async (request) => {
  await revokeSession(request);
  return clearSession(json({ ok: true }));
});
