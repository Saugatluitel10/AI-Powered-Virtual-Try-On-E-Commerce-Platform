// Pose landmarks are normalised image coordinates, not physical measurements.
const inside = (point) =>
  !!point && Number.isFinite(point.x) && Number.isFinite(point.y) &&
  point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1 &&
  Number.isFinite(point.visibility) && point.visibility >= 0.5;

export function visiblePoint(point, width, height) {
  return inside(point) ? { x: point.x * width, y: point.y * height } : null;
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function torsoGeometry(landmarks, width, height) {
  if (!Array.isArray(landmarks) || !Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;
  const [leftShoulder, rightShoulder, leftHip, rightHip] = [11, 12, 23, 24].map(
    (index) => visiblePoint(landmarks[index], width, height),
  );
  if (!leftShoulder || !rightShoulder || !leftHip || !rightHip) return null;
  const shoulder = midpoint(leftShoulder, rightShoulder);
  const hip = midpoint(leftHip, rightHip);
  const shoulderWidth = Math.hypot(leftShoulder.x - rightShoulder.x, leftShoulder.y - rightShoulder.y);
  const torsoLength = Math.hypot(hip.x - shoulder.x, hip.y - shoulder.y);
  if (shoulderWidth < 1 || torsoLength < 1) return null;

  return {
    shoulder, hip, shoulderWidth, torsoLength,
    rotation: Math.atan2(hip.x - shoulder.x, hip.y - shoulder.y),
    outline: [leftShoulder, rightShoulder, rightHip, leftHip],
  };
}
