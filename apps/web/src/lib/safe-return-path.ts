// Auth flows may return to a local product or fitting room, never another origin.
export function safeReturnPath(requested: string | null, fallback = "/") {
  if (
    !requested ||
    !requested.startsWith("/") ||
    requested.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(requested)
  )
    return fallback;
  try {
    const origin = "http://prashna.local";
    const url = new URL(requested, origin);
    if (url.origin !== origin || url.pathname.startsWith("//")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
