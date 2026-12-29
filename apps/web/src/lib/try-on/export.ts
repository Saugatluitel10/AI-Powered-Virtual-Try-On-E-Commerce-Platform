import { accountHeaders, readLocalResponse } from "@/lib/local-api";
export async function savePreview(productId: string, blob: Blob, accountId: string) {
  return readLocalResponse(
    await fetch("/api/try-on?productId=" + encodeURIComponent(productId), {
      method: "POST",
      cache: "no-store",
      headers: { ...accountHeaders(accountId), "Content-Type": blob.type },
      body: blob,
    }),
  );
}
export function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/webp",
      0.88,
    ),
  );
}
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
