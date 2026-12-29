import type { Landmark } from "./geometry";
type Detector = { detect(image: HTMLCanvasElement): { landmarks: Landmark[][] }; close(): void };
type Vision = {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> };
  PoseLandmarker: { createFromOptions(files: unknown, options: object): Promise<Detector> };
};
export async function createDetector(): Promise<Detector> {
  const base = window.location.origin + "/pose-poc/assets";
  const vision = (await import(/* webpackIgnore: true */ base + "/vision_bundle.mjs")) as Vision;
  const files = await vision.FilesetResolver.forVisionTasks(base + "/wasm");
  return vision.PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: base + "/pose_landmarker_lite.task", delegate: "CPU" },
    runningMode: "IMAGE",
    numPoses: 2,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
  });
}
export type { Detector };
