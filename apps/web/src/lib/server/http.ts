import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export function assertSameOrigin(request: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
  const origin = request.headers.get("origin");
  const fetchSite = request.headers.get("sec-fetch-site");
  // Next can normalize the internal URL to localhost even for a 127.0.0.1
  // browser request. The HTTP Host header identifies the actual origin.
  const host = request.headers.get("host") ?? request.nextUrl.host;
  let validOrigin = !origin;
  if (origin) {
    try {
      const url = new URL(origin);
      validOrigin = url.host === host && url.protocol === request.nextUrl.protocol;
    } catch {
      validOrigin = false;
    }
  }
  if ((fetchSite && !["same-origin", "none"].includes(fetchSite)) || !validOrigin) {
    throw new HttpError(403, "Cross-origin request rejected.");
  }
}
export async function limitedBytes(request: NextRequest, limit: number) {
  const length = request.headers.get("content-length");
  if (length !== null && Number(length) > limit) throw new HttpError(413, "Request too large.");
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new HttpError(413, "Request too large.");
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } finally {
    reader.releaseLock();
  }
}
export async function body(request: NextRequest) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json"
  )
    throw new HttpError(415, "JSON required.");
  const bytes = await limitedBytes(request, 32 * 1024);
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
}
export function handler(fn: (request: NextRequest) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    try {
      assertSameOrigin(request);
      return await fn(request);
    } catch (error) {
      if (error instanceof HttpError)
        return json({ error: error.message, code: error.code }, error.status);
      if (error instanceof ZodError)
        return json({ error: error.issues[0]?.message || "Invalid input." }, 400);
      if (typeof error === "object" && error && "code" in error && error.code === "P2002")
        return json({ error: "A record with these details already exists." }, 409);
      console.error("Local API error:", error instanceof Error ? error.name : "Unknown");
      return json({ error: "Local database request failed. Please try again." }, 500);
    }
  };
}
