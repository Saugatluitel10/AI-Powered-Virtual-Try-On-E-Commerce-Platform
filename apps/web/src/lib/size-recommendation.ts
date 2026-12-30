export const MEASUREMENTS = ["bustCm", "waistCm", "hipsCm"] as const;
export type Measurement = (typeof MEASUREMENTS)[number];
export type BodyMeasurements = Record<Measurement, number | null>;
export type SizeRange = [number, number];
export type SizeChartRow = { size: string; ranges: Partial<Record<Measurement, SizeRange>> };
export const EMPTY_MEASUREMENTS: BodyMeasurements = { bustCm: null, waistCm: null, hipsCm: null };
export const MEASUREMENT_LIMITS = { min: 40, max: 250 };

// Body ranges (not garment dimensions). Illustrative local catalogue data, not manufacturer-verified.
const standard = [
  ["XS", 76, 58, 82, 6],
  ["S", 82, 64, 88, 6],
  ["M", 88, 70, 94, 6],
  ["L", 94, 76, 100, 8],
  ["XL", 102, 84, 108, 8],
  ["XXL", 110, 92, 116, 10],
] as const;
export function demoSizeChart(
  size: string,
  gender: string | null,
  type: string | null,
): SizeChartRow | null {
  if (type === "accessories" || size === "ONE_SIZE") return null;
  const numeric = /^\d{2}$/.test(size) ? Number(size) : null;
  if (numeric !== null && type === "bottoms") {
    const waist = Math.round(numeric * 2.54);
    return { size, ranges: { waistCm: [waist - 2, waist + 2], hipsCm: [waist + 10, waist + 22] } };
  }
  const row = standard.find((r) => r[0] === size);
  if (!row) return null;
  const [, b, w, h, width] = row;
  const offset = gender === "mens" ? 10 : gender === "unisex" ? 5 : 0;
  const ranges: SizeChartRow["ranges"] = {};
  if (type !== "bottoms") ranges.bustCm = [b + offset, b + offset + width];
  if (type !== "tops" && type !== "outerwear") {
    ranges.waistCm = [w + offset, w + offset + width];
    ranges.hipsCm = [h + offset, h + offset + width];
  } else if (type === "outerwear") {
    ranges.waistCm = [w + offset, w + offset + width + 4];
  }
  return { size, ranges };
}
export function validMeasurement(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= MEASUREMENT_LIMITS.min &&
    value <= MEASUREMENT_LIMITS.max
  );
}
export function validRange(range: unknown): range is SizeRange {
  return (
    Array.isArray(range) &&
    range.length === 2 &&
    range.every(validMeasurement) &&
    range[0] < range[1]
  );
}
export function parseChartRow(size: string, value: unknown): SizeChartRow | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const ranges: SizeChartRow["ranges"] = {};
  for (const key of MEASUREMENTS) {
    const range = (value as Record<string, unknown>)[key];
    if (validRange(range)) ranges[key] = range;
  }
  return Object.keys(ranges).length ? { size, ranges } : null;
}
export function scoreMeasurement(value: number, [min, max]: SizeRange) {
  if (value >= min && value <= max)
    return 1 - (0.3 * Math.abs(value - (min + max) / 2)) / ((max - min) / 2);
  const distance = value < min ? min - value : value - max;
  return distance <= 3 ? 0.5 - distance / 6 : Math.max(0, 0.2 - distance / 20);
}
export function recommendSize(
  measurements: BodyMeasurements,
  chart: SizeChartRow[],
  available: string[],
) {
  const rows = chart.filter((row) => available.includes(row.size));
  const candidates = rows
    .flatMap((row) => {
      const required = MEASUREMENTS.filter((k) => validRange(row.ranges[k]));
      const details = required.flatMap((key) => {
        const range = row.ranges[key]!;
        const value = measurements[key];
        return validMeasurement(value)
          ? [
              {
                key,
                value,
                range,
                score: scoreMeasurement(value, range),
                matches: value >= range[0] && value <= range[1],
              },
            ]
          : [];
      });
      if (!details.length) return [];
      const score = details.reduce((a, d) => a + d.score, 0) / details.length;
      return [
        {
          size: row.size,
          score,
          details,
          missing: required.filter((k) => !validMeasurement(measurements[k])),
          allMatch: details.every((d) => d.matches),
        },
      ];
    })
    .sort((a, b) => Number(b.allMatch) - Number(a.allMatch) || b.score - a.score);
  if (!rows.length) return { status: "no-chart" as const };
  const best = candidates[0];
  if (!best) return { status: "missing" as const };
  if (!best.allMatch) return { status: "no-match" as const, details: best.details };
  const tied = candidates.some(
    (c) => c !== best && c.allMatch && Math.abs(c.score - best.score) < 0.001,
  );
  return {
    status: best.missing.length || tied ? ("uncertain" as const) : ("matched" as const),
    ...best,
    tied,
  };
}
