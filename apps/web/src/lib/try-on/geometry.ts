import type { Garment, Point } from "./garments";

export type Landmark = { x: number; y: number; z?: number; visibility?: number; presence?: number };
export type Pose = {
  points: Landmark[];
  shoulders: [Point, Point];
  hips: [Point, Point];
  center: Point;
  hipCenter: Point;
  shoulderWidth: number;
  hipWidth: number;
  torsoHeight: number;
  angle: number;
  confidence: number;
  torsoAngle: number;
};
export type Adjustment = { x: number; y: number; scale: number; rotation: number };
export const DEFAULT_ADJUSTMENT: Adjustment = { x: 0, y: 0, scale: 1, rotation: 0 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export function analysePose(points: Landmark[], width: number, height: number): Pose | null {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  const required = [11, 12, 23, 24].map((i) => points[i]);
  if (
    required.some(
      (p) =>
        !p ||
        !Number.isFinite(p.x) ||
        !Number.isFinite(p.y) ||
        p.x < 0 ||
        p.x > 1 ||
        p.y < 0 ||
        p.y > 1 ||
        !Number.isFinite(p.visibility) ||
        (p.visibility ?? 0) < 0.55 ||
        (p.visibility ?? 0) > 1 ||
        !Number.isFinite(p.presence ?? 1) ||
        (p.presence ?? 1) < 0.55 ||
        (p.presence ?? 1) > 1,
    )
  )
    return null;
  const pixel = (p: Landmark) => ({ x: p.x * width, y: p.y * height });
  const ordered = (a: Landmark, b: Landmark): [Point, Point] =>
    a.x <= b.x ? [pixel(a), pixel(b)] : [pixel(b), pixel(a)];
  const shoulders = ordered(points[11], points[12]),
    hips = ordered(points[23], points[24]);
  const center = mid(...shoulders),
    hipCenter = mid(...hips);
  const shoulderWidth = distance(...shoulders),
    hipWidth = distance(...hips);
  const angle = Math.atan2(shoulders[1].y - shoulders[0].y, shoulders[1].x - shoulders[0].x);
  const dx = hipCenter.x - center.x,
    dy = hipCenter.y - center.y;
  const torsoHeight = -dx * Math.sin(angle) + dy * Math.cos(angle);
  const torsoAngle = Math.atan2(dx, dy);
  if (
    shoulderWidth < width * 0.045 ||
    hipWidth < shoulderWidth * 0.2 ||
    torsoHeight < height * 0.07 ||
    shoulderWidth / torsoHeight < 0.25 ||
    shoulderWidth / torsoHeight > 2 ||
    Math.abs(angle) > Math.PI / 3 ||
    Math.abs(torsoAngle + angle) > 0.55
  )
    return null;
  return {
    points,
    shoulders,
    hips,
    center,
    hipCenter,
    shoulderWidth,
    hipWidth,
    torsoHeight,
    angle,
    torsoAngle,
    confidence: Math.min(...required.map((p) => Math.min(p.visibility ?? 0, p.presence ?? 1))),
  };
}
export function garmentTransform(pose: Pose, garment: Garment, adjustment: Adjustment) {
  const origin = mid(...garment.shoulders);
  const assetTorso = mid(...garment.hips).y - origin.y;
  // Align the projected hip midpoint as well as the shoulder midpoint.
  const hipOffset =
    (pose.hipCenter.x - pose.center.x) * Math.cos(pose.angle) +
    (pose.hipCenter.y - pose.center.y) * Math.sin(pose.angle);
  const shear = hipOffset / pose.torsoHeight;
  return {
    origin,
    shear,
    x: pose.center.x + adjustment.x * pose.shoulderWidth,
    y: pose.center.y + adjustment.y * pose.shoulderWidth,
    rotation: pose.angle + (adjustment.rotation * Math.PI) / 180,
    scaleX: (pose.shoulderWidth / distance(...garment.shoulders)) * adjustment.scale,
    scaleY: (pose.torsoHeight / assetTorso) * adjustment.scale,
  };
}
export function paint(
  ctx: CanvasRenderingContext2D,
  photo: HTMLCanvasElement,
  pose: Pose,
  asset: HTMLImageElement,
  garment: Garment,
  adjustment: Adjustment,
  mode: "before" | "after" | "analysis",
  maskHands = false,
) {
  ctx.clearRect(0, 0, photo.width, photo.height);
  ctx.drawImage(photo, 0, 0);
  if (mode === "before") return;
  if (mode === "after") {
    const trans = garmentTransform(pose, garment, adjustment);
    ctx.save();
    ctx.translate(trans.x, trans.y);
    ctx.rotate(trans.rotation);
    ctx.transform(1, 0, trans.shear, 1, 0, 0);
    ctx.scale(trans.scaleX, trans.scaleY);
    ctx.drawImage(asset, -trans.origin.x, -trans.origin.y);
    ctx.restore();
    // Optional conservative foreground hand mask; only high-confidence visible hands
    // in front of the shoulder plane. No claim of pixel-accurate segmentation.
    if (maskHands)
      for (const [wrist, index, pinky, shoulder] of [
        [15, 19, 17, 11],
        [16, 20, 18, 12],
      ]) {
        const w = pose.points[wrist],
          i = pose.points[index],
          p = pose.points[pinky],
          s = pose.points[shoulder];
        if (
          !w ||
          !i ||
          !p ||
          !s ||
          [w, i, p].some(
            (k) =>
              !Number.isFinite(k.visibility) ||
              (k.visibility ?? 0) < 0.75 ||
              k.x < 0 ||
              k.x > 1 ||
              k.y < 0 ||
              k.y > 1 ||
              !Number.isFinite(k.z) ||
              !Number.isFinite(k.x) ||
              !Number.isFinite(k.y),
          ) ||
          !Number.isFinite(s.z) ||
          (w.z ?? 0) >= (s.z ?? 0) - 0.03
        )
          continue;
        const x = ((w.x + i.x + p.x) / 3) * photo.width,
          y = ((w.y + i.y + p.y) / 3) * photo.height;
        const radius = Math.min(
          pose.shoulderWidth * 0.16,
          Math.max(
            pose.shoulderWidth * 0.045,
            Math.hypot((i.x - w.x) * photo.width, (i.y - w.y) * photo.height),
          ),
        );
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x, y, radius, radius * 1.2, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(photo, 0, 0);
        ctx.restore();
      }
    return;
  }
  ctx.lineWidth = Math.max(2, photo.width / 220);
  ctx.strokeStyle = "#f6d47d";
  ctx.beginPath();
  for (const [n, p] of [
    pose.shoulders[0],
    pose.shoulders[1],
    pose.hips[1],
    pose.hips[0],
  ].entries()) {
    if (n) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pose.center.x, pose.center.y);
  ctx.lineTo(pose.hipCenter.x, pose.hipCenter.y);
  ctx.stroke();
  for (const p of pose.points) {
    if (
      !Number.isFinite(p.visibility) ||
      (p.visibility ?? 0) < 0.55 ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.y) ||
      p.x < 0 ||
      p.x > 1 ||
      p.y < 0 ||
      p.y > 1
    )
      continue;
    ctx.beginPath();
    ctx.arc(p.x * photo.width, p.y * photo.height, Math.max(3, photo.width / 130), 0, Math.PI * 2);
    ctx.fillStyle = "#9d1833";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }
}
