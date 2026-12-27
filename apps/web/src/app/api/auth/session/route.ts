import { SESSION_COOKIE, sessionUser, userDto } from "@/lib/server/auth";
import { handler, json } from "@/lib/server/http";
export const GET = handler(async (request) => {
  const user = await sessionUser(request.cookies.get(SESSION_COOKIE)?.value);
  return json({ user: user ? userDto(user) : null });
});
