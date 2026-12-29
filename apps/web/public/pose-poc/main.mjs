import { torsoGeometry, visiblePoint } from "./geometry.mjs";

const photo = document.querySelector("#photo");
const detect = document.querySelector("#detect");
const status = document.querySelector("#status");
const canvas = document.querySelector("#preview");
const metrics = document.querySelector("#metrics");
const context = canvas.getContext("2d");
let selectedImage = null;
let poseDetector = null;
let selection = 0;
let pageGeneration = 0;

async function loadDetector() {
  if (poseDetector) return poseDetector;
  const generation = pageGeneration;
  try {
    const { FilesetResolver, PoseLandmarker } = await import("./assets/vision_bundle.mjs");
    const fileset = await FilesetResolver.forVisionTasks(
      new URL("./assets/wasm", import.meta.url).href,
    );
    const loaded = await PoseLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: new URL("./assets/pose_landmarker_lite.task", import.meta.url).href,
        delegate: "CPU",
      },
      runningMode: "IMAGE",
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
    });
    if (generation !== pageGeneration) {
      loaded.close();
      throw new Error("Page left");
    }
    poseDetector = loaded;
    return poseDetector;
  } catch (error) {
    console.error("MediaPipe initialisation failed", error);
    throw new Error(
      "Unable to load the local MediaPipe model. Run pnpm pose:setup and pnpm pose:check, then reload.",
    );
  }
}

function drawPhoto() {
  const scale = Math.min(
    1,
    1024 / Math.max(selectedImage.naturalWidth, selectedImage.naturalHeight),
  );
  canvas.width = Math.max(1, Math.round(selectedImage.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(selectedImage.naturalHeight * scale));
  context.drawImage(selectedImage, 0, 0, canvas.width, canvas.height);
  canvas.hidden = false;
}

photo.addEventListener("change", async () => {
  const currentSelection = ++selection;
  selectedImage = null;
  detect.disabled = true;
  metrics.hidden = true;
  canvas.hidden = true;
  canvas.width = canvas.height = 1;
  const file = photo.files?.[0];
  if (!file) {
    status.textContent = "Choose a photo to begin.";
    return;
  }
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 6 * 1024 * 1024
  ) {
    status.textContent = "Choose a valid JPG, PNG or WebP file no larger than 6 MB.";
    return;
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (currentSelection !== selection) return;
    if (
      image.naturalWidth < 200 ||
      image.naturalHeight < 200 ||
      image.naturalWidth > 8192 ||
      image.naturalHeight > 8192 ||
      image.naturalWidth * image.naturalHeight > 20_000_000 ||
      Math.max(image.naturalWidth, image.naturalHeight) >
        8 * Math.min(image.naturalWidth, image.naturalHeight)
    )
      throw new Error(
        "Choose a photograph at least 200 × 200 pixels, within 20 megapixels and ordinary photo proportions.",
      );
    selectedImage = image;
    drawPhoto();
    detect.disabled = false;
    status.textContent = "Photo ready. Select Detect pose.";
  } catch (error) {
    if (currentSelection === selection)
      status.textContent = error.message || "Could not read the photograph.";
  } finally {
    URL.revokeObjectURL(url);
  }
});

detect.addEventListener("click", async () => {
  if (!selectedImage || !context) return;
  const generation = pageGeneration;
  detect.disabled = true;
  photo.disabled = true;
  metrics.hidden = true;
  status.textContent = "Loading the local pose model…";
  try {
    const detector = await loadDetector();
    if (generation !== pageGeneration || !selectedImage) return;
    drawPhoto();
    status.textContent = "Detecting body landmarks…";
    // Let the status render before the synchronous inference call.
    await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
    if (generation !== pageGeneration || !selectedImage) return;
    const start = performance.now();
    const result = detector.detect(canvas);
    const elapsed = performance.now() - start;
    const landmarks = result.landmarks[0];
    const geometry = torsoGeometry(landmarks, canvas.width, canvas.height);
    if (!landmarks || !geometry) {
      status.textContent = "A usable torso was not detected. Try a clearer, front-facing photo.";
      return;
    }
    context.strokeStyle = "#b61f32";
    context.fillStyle = "#b61f322f";
    context.lineWidth = Math.max(2, canvas.width / 230);
    context.beginPath();
    geometry.outline.forEach((point, index) =>
      index === 0 ? context.moveTo(point.x, point.y) : context.lineTo(point.x, point.y),
    );
    context.closePath();
    context.fill();
    context.stroke();
    const visible = landmarks
      .map((point) => visiblePoint(point, canvas.width, canvas.height))
      .filter(Boolean);
    for (const point of visible) {
      context.beginPath();
      context.arc(point.x, point.y, Math.max(2.5, canvas.width / 160), 0, Math.PI * 2);
      context.fillStyle = "#ffee55";
      context.fill();
      context.strokeStyle = "#20231f";
      context.stroke();
    }
    document.querySelector("#landmarks").textContent =
      `${visible.length} visible / ${landmarks.length} detected`;
    document.querySelector("#shoulder").textContent = `${Math.round(geometry.shoulderWidth)} px`;
    document.querySelector("#length").textContent = `${Math.round(geometry.torsoLength)} px`;
    document.querySelector("#duration").textContent = `${Math.round(elapsed)} ms`;
    metrics.hidden = false;
    status.textContent =
      "Pose detected locally. The torso outline demonstrates the alignment foundation for Phase 4.";
  } catch (error) {
    if (generation === pageGeneration)
      status.textContent = error.message || "Pose detection failed.";
  } finally {
    detect.disabled = !selectedImage;
    photo.disabled = false;
  }
});

window.addEventListener("pagehide", () => {
  pageGeneration++;
  selection++;
  selectedImage = null;
  photo.value = "";
  photo.disabled = false;
  detect.disabled = true;
  canvas.width = canvas.height = 1;
  canvas.hidden = true;
  metrics.hidden = true;
  status.textContent = "Choose a photo to begin.";
  poseDetector?.close();
  poseDetector = null;
});
