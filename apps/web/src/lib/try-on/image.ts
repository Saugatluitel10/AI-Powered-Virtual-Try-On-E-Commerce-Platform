// Decode strictly bounded ordinary still images. Never upload the original photo.
export const MAX_PHOTO_BYTES = 6 * 1024 * 1024;
export const MAX_PIXELS = 20_000_000;
export function validDimensions(w: number, h: number) {
  return (
    Number.isInteger(w) &&
    Number.isInteger(h) &&
    w >= 200 &&
    h >= 200 &&
    w <= 8192 &&
    h <= 8192 &&
    w * h <= MAX_PIXELS &&
    Math.max(w, h) <= 8 * Math.min(w, h)
  );
}
export function imageDimensions(buffer: ArrayBuffer): [number, number] | null {
  const a = new Uint8Array(buffer),
    d = new DataView(buffer);
  if (a.length < 24) return null;
  if (
    [137, 80, 78, 71, 13, 10, 26, 10].every((n, i) => a[i] === n) &&
    String.fromCharCode(...a.slice(12, 16)) === "IHDR"
  ) {
    let pos = 8;
    while (pos + 12 <= a.length) {
      const len = d.getUint32(pos);
      const type = String.fromCharCode(...a.slice(pos + 4, pos + 8));
      if (type === "acTL") return null;
      if (pos + 12 + len > a.length) return null;
      if (type === "IDAT") return [d.getUint32(16), d.getUint32(20)];
      pos += 12 + len;
    }
    return null;
  }
  if (a[0] === 255 && a[1] === 216) {
    let p = 2;
    while (p + 4 < a.length) {
      if (a[p++] !== 255) return null;
      while (a[p] === 255) p++;
      const m = a[p++];
      if (m === 0xda || m === 0xd9 || p + 2 > a.length) break;
      const len = d.getUint16(p);
      if (len < 2 || p + len > a.length) return null;
      if (
        [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(
          m,
        ) &&
        len >= 7
      )
        return [d.getUint16(p + 5), d.getUint16(p + 3)];
      p += len;
    }
  }
  if (
    String.fromCharCode(...a.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...a.slice(8, 12)) === "WEBP"
  ) {
    const type = String.fromCharCode(...a.slice(12, 16));
    if (type === "VP8X" && a.length >= 30 && !(a[20] & 2))
      return [1 + a[24] + a[25] * 256 + a[26] * 65536, 1 + a[27] + a[28] * 256 + a[29] * 65536];
    if (type === "VP8L" && a.length >= 25 && a[20] === 47)
      return [
        1 + ((a[21] | (a[22] << 8)) & 16383),
        1 + (((a[22] >> 6) | (a[23] << 2) | (a[24] << 10)) & 16383),
      ];
    if (type === "VP8 " && a.length >= 30 && a[23] === 157 && a[24] === 1 && a[25] === 42)
      return [d.getUint16(26, true) & 16383, d.getUint16(28, true) & 16383];
  }
  return null;
}
export function normalizedPhoto(source: CanvasImageSource, w: number, h: number) {
  if (!validDimensions(w, h)) throw new Error("dimensions");
  const ratio = Math.min(1, 1024 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("decode");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let sum = 0,
    square = 0,
    n = 0;
  for (let k = 0; k < data.length; k += 64) {
    const v = 0.2126 * data[k] + 0.7152 * data[k + 1] + 0.0722 * data[k + 2];
    sum += v;
    square += v * v;
    n++;
  }
  if (Math.sqrt(Math.max(0, square / n - (sum / n) ** 2)) < 9 || sum / n < 15 || sum / n > 247)
    throw new Error("quality");
  return canvas;
}
export async function decodePhoto(file: File) {
  if (file.size > MAX_PHOTO_BYTES) throw new Error("size");
  const dims = imageDimensions(await file.arrayBuffer());
  if (!dims) throw new Error("format");
  if (!validDimensions(...dims)) throw new Error("dimensions");
  const bitmap = await createImageBitmap(file);
  try {
    return normalizedPhoto(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}
