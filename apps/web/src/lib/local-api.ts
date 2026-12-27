export async function localApi<T>(path: string, method = "GET", data?: unknown): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    ...(data === undefined
      ? {}
      : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Local request failed.");
  return result as T;
}
