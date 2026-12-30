export type ImageTone = "deep" | "balanced" | "light";
export type StyleAnalysis = { color: string; tone: ImageTone };

export interface PixelSample {
  data: ArrayLike<number>;
}

const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

export function validatePhotoFile(file: Pick<File, "type" | "size">) {
  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) return "Choose a JPG, PNG, or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "That image is over 6 MB. Choose a smaller photo.";
  return null;
}

export function analyzePixelSample(pixels: PixelSample) {
  // Dominant visible colour bucket avoids averaging two unrelated colours into a third.
  // Use a regular stride (up to 1600 samples in the UI) and ignore transparent pixels.
  const buckets = new Map<string, number>();
  let lightnessTotal = 0;
  let count = 0;
  for (let index = 0; index + 3 < pixels.data.length; index += 4) {
    if (pixels.data[index + 3] < 100) continue;
    const red = pixels.data[index],
      green = pixels.data[index + 1],
      blue = pixels.data[index + 2];
    const lightness = (Math.max(red, green, blue) + Math.min(red, green, blue)) / 2;
    lightnessTotal += lightness;
    count++;
    let color = "neutral";
    if (lightness < 45) color = "black";
    else if (lightness > 215 && Math.max(red, green, blue) - Math.min(red, green, blue) < 45)
      color = "white";
    else if (blue > red * 1.15 && blue > green * 1.05) color = lightness < 80 ? "navy" : "blue";
    else if (red > green * 1.2 && red > blue * 1.15)
      color = blue > red * 0.65 ? "pink" : red > 180 && green < red * 0.5 ? "red" : "rust";
    else if (red > 155 && green > red * 0.65 && blue < green * 0.6) color = "gold";
    else if (green > red * 1.08 && green > blue * 1.05)
      color = green > red * 1.6 ? "emerald" : "olive";
    else if (lightness < 65) color = "black";
    else if (lightness > 195) color = "white";
    buckets.set(color, (buckets.get(color) ?? 0) + 1);
  }
  if (!count) throw new Error("No visible pixels");
  const color = [...buckets.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  )[0][0];
  const average = lightnessTotal / count;
  const tone: ImageTone = average < 90 ? "deep" : average > 175 ? "light" : "balanced";
  return { color, tone };
}
