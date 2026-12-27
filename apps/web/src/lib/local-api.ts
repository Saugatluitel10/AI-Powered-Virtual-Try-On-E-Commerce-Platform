import { useAuthStore } from "@/store/authStore";

export class LocalApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
export const AUTH_CHANGED = "prashna-auth-changed";
export function broadcastAuthChange() {
  // Send only a random invalidation marker, never account information.
  try {
    localStorage.setItem(AUTH_CHANGED, Date.now() + "-" + Math.random());
  } catch {
    /* focus check still works */
  }
}
export function accountHeaders(
  accountId = useAuthStore.getState().user?.id,
): Record<string, string> {
  return accountId ? { "X-Prashna-Account": accountId } : {};
}
export async function readLocalResponse<T>(response: Response, checkAccount = true): Promise<T> {
  const result = await response.json();
  if (!response.ok) {
    if (checkAccount && (response.status === 401 || result.code === "ACCOUNT_CHANGED"))
      window.dispatchEvent(new Event(AUTH_CHANGED));
    throw new LocalApiError(response.status, result.error || "Local request failed.", result.code);
  }
  return result as T;
}
export async function localApi<T>(
  path: string,
  method = "GET",
  data?: unknown,
  accountId?: string,
): Promise<T> {
  const publicRequest = /^(auth\/(login|register|session)|products)(\?|$)/.test(path);
  const response = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    headers: {
      ...(publicRequest ? {} : accountHeaders(accountId)),
      ...(data === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });
  return readLocalResponse<T>(response, !publicRequest);
}
