"use client";
import FitGuidance from "@/components/catalog/FitGuidance";
import CompleteLook from "@/components/catalog/CompleteLook";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCatalogue } from "@/lib/catalogue-context";
import { useAuthStore } from "@/store/authStore";
import { useCopy, useProductText } from "@/lib/storefront-i18n";
import { garmentFor } from "@/lib/try-on/garments";
import {
  analysePose,
  DEFAULT_ADJUSTMENT,
  paint,
  type Pose,
  type Adjustment,
} from "@/lib/try-on/geometry";
import { createDetector, type Detector } from "@/lib/try-on/model";
import { decodePhoto, normalizedPhoto } from "@/lib/try-on/image";
import { canvasBlob, downloadBlob, savePreview } from "@/lib/try-on/export";

type Preview = { photo: HTMLCanvasElement; pose: Pose };
type Mode = "before" | "after" | "analysis";
type Issue =
  | "size"
  | "format"
  | "dimensions"
  | "quality"
  | "decode"
  | "model"
  | "pose"
  | "multiple"
  | "camera"
  | "asset"
  | "save"
  | "export"
  | "history";
const issues: Record<Issue, [string, string]> = {
  size: ["Photo must be under 6 MB.", "फोटो ६ एमबीभन्दा सानो हुनुपर्छ।"],
  format: [
    "Choose a valid JPG, PNG or WebP still photo.",
    "मान्य JPG, PNG वा WebP फोटो छान्नुहोस्।",
  ],
  dimensions: [
    "Choose a photo at least 200 × 200 pixels, at most 20 megapixels and 8192 pixels per side, without extreme cropping.",
    "कम्तीमा २०० × २०० पिक्सेल, बढीमा २० मेगापिक्सेल र प्रत्येकतर्फ ८१९२ पिक्सेलभित्रको सामान्य आकारको फोटो छान्नुहोस्।",
  ],
  quality: [
    "The photo is too dark, bright or low contrast. Try another photo.",
    "फोटो धेरै अँध्यारो, उज्यालो वा अस्पष्ट छ। अर्को फोटो छान्नुहोस्।",
  ],
  decode: ["The photo could not be decoded. Try another.", "फोटो पढ्न सकिएन। अर्को छान्नुहोस्।"],
  model: [
    "Local pose model unavailable. Run pnpm pose:setup and pnpm pose:check, then reload the page.",
    "स्थानीय मोडेल उपलब्ध छैन। pnpm pose:setup र pnpm pose:check चलाएर पृष्ठ पुनः लोड गर्नुहोस्।",
  ],
  pose: [
    "No reliable frontal torso detected. Use a well-lit photo showing both shoulders and hips, facing the camera.",
    "भरपर्दो शरीरको मुद्रा भेटिएन। दुवै काँध र कम्मर देखिने सीधा, उज्यालो फोटो प्रयोग गर्नुहोस्।",
  ],
  multiple: [
    "More than one person detected. Choose a single-person photo.",
    "एकभन्दा बढी व्यक्ति भेटिए। एक जनाको मात्र फोटो छान्नुहोस्।",
  ],
  camera: [
    "Camera unavailable or permission denied. Upload a photo instead.",
    "क्यामेरा उपलब्ध छैन वा अनुमति छैन। फोटो अपलोड गर्नुहोस्।",
  ],
  asset: [
    "Garment asset could not load. Choose another garment or retry the page.",
    "लुगाको चित्र लोड भएन। अर्को लुगा छान्नुहोस् वा पृष्ठ पुनः लोड गर्नुहोस्।",
  ],
  save: [
    "Could not save the preview. Check your session and local database, or delete an older preview if history is full.",
    "प्रिभ्यु सुरक्षित भएन। सत्र र स्थानीय डाटाबेस जाँच्नुहोस् वा पुरानो प्रिभ्यु हटाउनुहोस्।",
  ],
  export: [
    "Could not export the image. Please retry.",
    "चित्र डाउनलोड भएन। पुनः प्रयास गर्नुहोस्।",
  ],
  history: [
    "History is full. Delete a saved preview before saving.",
    "इतिहास भरियो। सुरक्षित प्रिभ्यु हटाएर पुनः प्रयास गर्नुहोस्।",
  ],
};
export default function FittingRoom() {
  const t = useCopy(),
    p = useProductText(),
    catalogue = useCatalogue(),
    params = useSearchParams();
  const accountId = useAuthStore((state) => state.user?.id);
  const supported = catalogue.filter((item) => item.isTryonEnabled && garmentFor(item.id));
  const [choice, setChoice] = useState(params.get("product") ?? "");
  const selected = supported.find((item) => item.id === choice) ?? supported[0];
  const garment = selected ? garmentFor(selected.id) : undefined;
  const [loaded, setLoaded] = useState<{ id: string; image: HTMLImageElement } | null>(null);
  const [assetError, setAssetError] = useState("");
  const [assetRetry, setAssetRetry] = useState(0);
  const asset = loaded?.id === garment?.id ? loaded?.image : undefined;
  const [preview, setPreview] = useState<Preview | null>(null);
  const [adjustment, setAdjustment] = useState<Adjustment>(DEFAULT_ADJUSTMENT);
  const [mode, setMode] = useState<Mode>("after");
  const [mask, setMask] = useState(false);
  const [stage, setStage] = useState<"idle" | "decode" | "model" | "detect">("idle");
  const [issue, setIssue] = useState<Issue | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [camera, setCamera] = useState<"closed" | "opening" | "open">("closed");
  const [videoReady, setVideoReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    video = useRef<HTMLVideoElement>(null),
    input = useRef<HTMLInputElement>(null);
  const detector = useRef<Detector | null>(null),
    operation = useRef(0),
    cameraOperation = useRef(0),
    stream = useRef<MediaStream | null>(null);
  const busy = stage !== "idle";
  const canExport = Boolean(
    accountId && preview && asset && garment && !busy && !saving && camera === "closed",
  );

  useEffect(() => {
    if (!garment) return;
    let alive = true;
    const img = new window.Image();
    img.onload = () => {
      if (alive) {
        setLoaded({ id: garment.id, image: img });
        setAssetError("");
      }
    };
    img.onerror = () => {
      if (alive) setAssetError(garment.id);
    };
    img.src = garment.src;
    return () => {
      alive = false;
    };
  }, [garment, assetRetry]);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (preview && asset && garment && ctx) {
      ctx.canvas.width = preview.photo.width;
      ctx.canvas.height = preview.photo.height;
      paint(ctx, preview.photo, preview.pose, asset, garment, adjustment, mode, mask);
    }
  }, [preview, asset, garment, adjustment, mode, mask]);
  useEffect(
    () => () => {
      operation.current++;
      cameraOperation.current++;
      stream.current?.getTracks().forEach((track) => track.stop());
      detector.current?.close();
      detector.current = null;
    },
    [],
  );
  useEffect(() => {
    if (camera !== "open" || !video.current || !stream.current) return;
    const v = video.current,
      s = stream.current;
    v.srcObject = s;
    let active = true;
    const fail = () => {
      if (!active) return;
      s.getTracks().forEach((track) => track.stop());
      if (stream.current === s) stream.current = null;
      setCamera("closed");
      setVideoReady(false);
      setIssue("camera");
    };
    const tracks = s.getVideoTracks();
    tracks.forEach((track) => track.addEventListener("ended", fail));
    const timer = window.setTimeout(() => {
      if (v.readyState < 2) fail();
    }, 8000);
    void v.play().catch(fail);
    return () => {
      active = false;
      clearTimeout(timer);
      tracks.forEach((track) => track.removeEventListener("ended", fail));
      v.srcObject = null;
    };
  }, [camera]);
  useEffect(() => {
    function hide() {
      if (document.hidden) {
        cameraOperation.current++;
        stream.current?.getTracks().forEach((track) => track.stop());
        stream.current = null;
        setCamera("closed");
        setVideoReady(false);
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  function closeCamera() {
    cameraOperation.current++;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    setCamera("closed");
    setVideoReady(false);
  }
  async function openCamera() {
    closeCamera();
    const token = ++cameraOperation.current;
    setIssue(null);
    setPreview(null);
    setSaved(false);
    setAdjustment(DEFAULT_ADJUSTMENT);
    setMask(false);
    setCamera("opening");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("camera");
      const active = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      if (token !== cameraOperation.current) {
        active.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = active;
      setCamera("open");
    } catch {
      if (token === cameraOperation.current) {
        setCamera("closed");
        setIssue("camera");
      }
    }
  }
  async function analyse(getPhoto: () => Promise<HTMLCanvasElement>) {
    closeCamera();
    const token = ++operation.current;
    setPreview(null);
    setIssue(null);
    setSaved(false);
    setAdjustment(DEFAULT_ADJUSTMENT);
    setMask(false);
    setMode("after");
    setStage("decode");
    let current: Issue = "decode";
    try {
      const photo = await getPhoto();
      if (token !== operation.current) return;
      current = "model";
      if (!detector.current) {
        setStage("model");
        const model = await createDetector();
        if (token !== operation.current) {
          model.close();
          return;
        }
        detector.current = model;
      }
      setStage("detect");
      current = "pose";
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      if (token !== operation.current) return;
      const poses = detector.current.detect(photo).landmarks;
      if (poses.length > 1) {
        setIssue("multiple");
        return;
      }
      const pose = analysePose(poses[0] ?? [], photo.width, photo.height);
      if (!pose) {
        setIssue("pose");
        return;
      }
      setPreview({ photo, pose });
    } catch (error) {
      if (token === operation.current) {
        const message = error instanceof Error ? error.message : "";
        setIssue(
          current === "decode" && ["size", "format", "dimensions", "quality"].includes(message)
            ? (message as Issue)
            : current,
        );
      }
    } finally {
      if (token === operation.current) setStage("idle");
    }
  }
  function capture() {
    const v = video.current;
    if (!v || v.readyState < 2) return;
    let photo: HTMLCanvasElement;
    try {
      photo = normalizedPhoto(v, v.videoWidth, v.videoHeight);
    } catch (error) {
      void analyse(async () => {
        throw error;
      });
      return;
    }
    void analyse(async () => photo);
  }
  function clear() {
    operation.current++;
    closeCamera();
    setPreview(null);
    setIssue(null);
    setSaved(false);
    setStage("idle");
    setAdjustment(DEFAULT_ADJUSTMENT);
    setMask(false);
    setMode("after");
    if (input.current) input.current.value = "";
  }
  async function exportResult(save: boolean) {
    if (!canExport || !preview || !asset || !garment || !accountId) return;
    const token = operation.current;
    setSaving(true);
    setIssue(null);
    setSaved(false);
    try {
      const out = document.createElement("canvas");
      out.width = preview.photo.width;
      out.height = preview.photo.height;
      const ctx = out.getContext("2d");
      if (!ctx) throw new Error("Export");
      paint(ctx, preview.photo, preview.pose, asset, garment, adjustment, "after", mask);
      const blob = await canvasBlob(out);
      // Navigation or account changes can invalidate the asynchronous encoder.
      if (token !== operation.current || useAuthStore.getState().user?.id !== accountId) return;
      if (save) {
        await savePreview(garment.id, blob, accountId);
        setSaved(true);
      } else downloadBlob(blob, "prashna-try-on." + (blob.type === "image/webp" ? "webp" : "png"));
    } catch (error) {
      setIssue(
        save
          ? error instanceof Error && error.message.startsWith("History is full")
            ? "history"
            : "save"
          : "export",
      );
    } finally {
      setSaving(false);
    }
  }
  const status =
    stage === "decode"
      ? t("Checking photo…", "फोटो जाँच हुँदैछ…")
      : stage === "model"
        ? t("Loading local MediaPipe model…", "स्थानीय MediaPipe मोडेल लोड हुँदैछ…")
        : stage === "detect"
          ? t("Detecting body landmarks…", "शरीरको मुद्रा पत्ता लगाउँदै…")
          : "";
  return (
    <div className="clo-wrap py-8 sm:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="clo-kicker">{t("prashna.clo studio", "प्रश्ना स्टुडियो")}</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">
            {t("AI-assisted virtual fitting room", "एआई भर्चुअल फिटिङ रुम")}
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-neutral-700">
            {t(
              "Try an illustrated garment overlay aligned to your actual pose. This is a 2D style preview, not a photorealistic replacement or a size guarantee.",
              "आफ्नो मुद्रासँग मिलाएर लुगाको चित्र लगाएर हेर्नुहोस्। यो 2D शैलीको प्रिभ्यु हो, वास्तविक फोटो परिवर्तन वा साइजको ग्यारेन्टी होइन।",
            )}
          </p>
        </div>
        <Link href="/try-on/history" className="clo-btn clo-btn-outline">
          {t("Try-on history", "फिटिङ इतिहास")}
        </Link>
      </div>
      {!supported.length ? (
        <p className="mt-10" role="status">
          {t("No supported garments available.", "समर्थित लुगा उपलब्ध छैन।")}
        </p>
      ) : (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
          <section className="border border-[#ded4c5] bg-[#fffdf7] p-4 sm:p-6">
            <div className="flex flex-wrap gap-3">
              <label className="clo-btn cursor-pointer focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-[#9d1833]">
                {t("Upload photo", "फोटो अपलोड गर्नुहोस्")}
                <input
                  ref={input}
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={t("Upload photo", "फोटो अपलोड गर्नुहोस्")}
                  disabled={busy || saving || camera !== "closed"}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void analyse(() => decodePhoto(file));
                  }}
                />
              </label>
              <button
                className="clo-btn clo-btn-outline"
                disabled={busy || saving || camera !== "closed"}
                onClick={() => void openCamera()}
              >
                {t("Open camera", "क्यामेरा खोल्नुहोस्")}
              </button>
              <button className="clo-btn clo-btn-outline" disabled={saving} onClick={clear}>
                {t("Clear photo", "फोटो हटाउनुहोस्")}
              </button>
            </div>
            <p className="mt-3 text-xs text-neutral-600">
              {t(
                "Use one person, facing forward, with both shoulders and hips visible. JPG, PNG or WebP, up to 6 MB. Only use photos you have permission to use.",
                "एक जनाको दुवै काँध र कम्मर देखिने सीधा फोटो प्रयोग गर्नुहोस्। JPG, PNG वा WebP, बढीमा ६ एमबी। अनुमति भएको फोटो मात्र प्रयोग गर्नुहोस्।",
              )}
            </p>
            {camera !== "closed" && (
              <div className="mt-5 border border-[#ded4c5] p-3">
                {camera === "opening" ? (
                  <p role="status">
                    {t("Waiting for camera permission…", "क्यामेराको अनुमति पर्खँदै…")}
                  </p>
                ) : (
                  <video
                    ref={video}
                    autoPlay
                    playsInline
                    muted
                    className="max-h-[480px] w-full bg-black"
                    onLoadedData={() => setVideoReady(true)}
                    aria-label={t("Camera preview", "क्यामेरा प्रिभ्यु")}
                  />
                )}
                <div className="mt-3 flex gap-3">
                  <button className="clo-btn" disabled={!videoReady} onClick={capture}>
                    {t("Capture photo", "फोटो खिच्नुहोस्")}
                  </button>
                  <button className="clo-btn clo-btn-outline" onClick={closeCamera}>
                    {t("Cancel camera", "क्यामेरा बन्द गर्नुहोस्")}
                  </button>
                </div>
              </div>
            )}
            {busy && (
              <p role="status" className="mt-5 rounded bg-[#eee4d4] p-4">
                {status}
              </p>
            )}
            {issue && (
              <p role="alert" className="mt-4 border-l-4 border-[#9d1833] bg-[#faf0ee] p-3 text-sm">
                {t(...issues[issue])}
              </p>
            )}
            {assetError === garment?.id && !asset && (
              <p role="alert" className="mt-4 text-[#9d1833]">
                {t(...issues.asset)}{" "}
                <button
                  type="button"
                  className="underline"
                  onClick={() => {
                    setAssetError("");
                    setAssetRetry((n) => n + 1);
                  }}
                >
                  {t("Retry", "पुनः प्रयास")}
                </button>
              </p>
            )}
            {preview && asset && garment ? (
              <div className="mt-5">
                <div
                  className="mb-3 flex flex-wrap gap-2"
                  aria-label={t("Preview view", "प्रिभ्यु दृश्य")}
                >
                  {(["before", "after", "analysis"] as const).map((view, i) => (
                    <button
                      key={view}
                      aria-pressed={mode === view}
                      className={
                        "min-h-11 border px-4 py-2 text-sm " +
                        (mode === view
                          ? "border-[#9d1833] bg-[#9d1833] text-white"
                          : "border-[#ded4c5]")
                      }
                      onClick={() => setMode(view)}
                    >
                      {
                        [t("Before", "पहिले"), t("After", "पछि"), t("Landmarks", "शरीरका बिन्दु")][
                          i
                        ]
                      }
                    </button>
                  ))}
                </div>
                <canvas
                  ref={canvas}
                  className="mx-auto block max-h-[640px] max-w-full object-contain"
                  aria-label={t("Virtual try-on preview", "भर्चुअल फिटिङ प्रिभ्यु")}
                />
                <p role="status" className="mt-3 text-sm text-neutral-700">
                  {t("Pose detected", "मुद्रा पत्ता लाग्यो")} ·{" "}
                  {Math.round(preview.pose.confidence * 100)}%{" "}
                  {t("minimum torso landmark confidence", "शरीरका बिन्दुको न्यूनतम विश्वास")}
                </p>
                {mode === "analysis" && (
                  <p className="mt-2 text-xs text-neutral-600">
                    {t("Shoulder", "काँध")}: {Math.round(preview.pose.shoulderWidth)} px ·{" "}
                    {t("Hip", "कम्मर")}: {Math.round(preview.pose.hipWidth)} px ·{" "}
                    {t("Torso", "शरीर")}: {Math.round(preview.pose.torsoHeight)} px ·{" "}
                    {t("Shoulder tilt", "काँधको ढल्काइ")}:{" "}
                    {Math.round((preview.pose.angle * 180) / Math.PI)}° ·{" "}
                    {t("Torso tilt", "शरीरको ढल्काइ")}:{" "}
                    {Math.round((preview.pose.torsoAngle * 180) / Math.PI)}°
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-5 grid min-h-[230px] place-items-center border border-dashed border-[#cdbda6] bg-[#f5eee2] p-6 text-center">
                <p className="text-sm text-neutral-600">
                  {busy
                    ? status
                    : preview
                      ? t("Loading garment…", "लुगा लोड हुँदैछ…")
                      : t(
                          "Your photo and fitting preview will appear here.",
                          "तपाईंको फोटो र फिटिङ प्रिभ्यु यहाँ देखिन्छ।",
                        )}
                </p>
              </div>
            )}
          </section>
          <aside className="space-y-5 border border-[#ded4c5] bg-[#fffdf7] p-5">
            <div>
              <label htmlFor="garment" className="font-semibold">
                {t("Choose garment", "लुगा छान्नुहोस्")}
              </label>
              <select
                id="garment"
                className="mt-2 w-full border border-[#cdbda6] bg-white p-3"
                value={selected?.id}
                disabled={saving}
                onChange={(event) => {
                  setChoice(event.target.value);
                  setAdjustment(DEFAULT_ADJUSTMENT);
                  setSaved(false);
                }}
              >
                {supported.map((item) => (
                  <option key={item.id} value={item.id}>
                    {p.name(item)}
                  </option>
                ))}
              </select>
              {selected && (
                <Link href={"/shop/" + selected.id} className="mt-2 inline-block text-sm underline">
                  {t("View product", "उत्पादन हेर्नुहोस्")}
                </Link>
              )}
              <p className="mt-2 text-xs text-neutral-600">
                {t(
                  "Garment illustrations approximate the catalogue colours and silhouette. Trousers and dupattas are not overlaid.",
                  "लुगाका चित्रले रङ र आकारको अनुमान दिन्छन्। सुरुवाल र दुपट्टा देखाइँदैन।",
                )}
              </p>
            </div>
            {selected && <FitGuidance product={selected} />}
            <fieldset
              disabled={!preview || saving}
              className="space-y-3 border-t border-[#ded4c5] pt-4"
            >
              <legend className="font-semibold">{t("Fine tune fit", "फिटिङ मिलाउनुहोस्")}</legend>
              {(
                [
                  {
                    key: "x",
                    label: t("Horizontal position", "तेर्सो स्थान"),
                    min: -0.65,
                    max: 0.65,
                    step: 0.01,
                  },
                  {
                    key: "y",
                    label: t("Vertical position", "ठाडो स्थान"),
                    min: -0.65,
                    max: 0.65,
                    step: 0.01,
                  },
                  { key: "scale", label: t("Scale", "आकार"), min: 0.65, max: 1.55, step: 0.01 },
                  {
                    key: "rotation",
                    label: t("Rotation", "घुमाउनुहोस्"),
                    min: -30,
                    max: 30,
                    step: 1,
                  },
                ] as const
              ).map((control) => (
                <label key={control.key} className="block text-sm">
                  <span className="flex justify-between">
                    {control.label}
                    <output>{adjustment[control.key]}</output>
                  </span>
                  <input
                    type="range"
                    className="w-full accent-[#9d1833]"
                    aria-label={control.label}
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    value={adjustment[control.key]}
                    onChange={(event) => {
                      setAdjustment((old) => ({
                        ...old,
                        [control.key]: Number(event.target.value),
                      }));
                      setMode("after");
                      setSaved(false);
                    }}
                  />
                </label>
              ))}
              <label className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={mask}
                  onChange={(event) => {
                    setMask(event.target.checked);
                    setMode("after");
                    setSaved(false);
                  }}
                />
                {t(
                  "Preserve foreground hands (experimental)",
                  "अगाडिका हात देखाउनुहोस् (प्रयोगात्मक)",
                )}
              </label>
              <button
                className="clo-btn clo-btn-outline w-full"
                onClick={() => {
                  setAdjustment(DEFAULT_ADJUSTMENT);
                  setMask(false);
                  setSaved(false);
                  setMode("after");
                }}
              >
                {t("Reset alignment", "फिटिङ रिसेट गर्नुहोस्")}
              </button>
            </fieldset>
            <div className="space-y-3 border-t border-[#ded4c5] pt-4">
              <button
                className="clo-btn w-full"
                disabled={!canExport}
                onClick={() => void exportResult(true)}
              >
                {saving
                  ? t("Working…", "प्रक्रिया हुँदैछ…")
                  : t("Save preview locally", "स्थानीय प्रिभ्यु सुरक्षित गर्नुहोस्")}
              </button>
              <button
                className="clo-btn clo-btn-outline w-full"
                disabled={!canExport}
                onClick={() => void exportResult(false)}
              >
                {t("Download result", "नतिजा डाउनलोड गर्नुहोस्")}
              </button>
              {saved && (
                <p role="status" className="text-sm text-green-800">
                  {t("Preview saved to your history.", "प्रिभ्यु इतिहासमा सुरक्षित भयो।")}
                </p>
              )}
              <p className="text-xs leading-relaxed text-neutral-600">
                {t(
                  "Original photos stay in browser memory. Save and Download always export the After view. Saving keeps the rendered overlay, which includes your likeness, in your private local database (up to 20). You can delete saved results from history.",
                  "मूल फोटो ब्राउजरमै रहन्छ। सुरक्षित गर्दा र डाउनलोड गर्दा पछिको दृश्य प्रयोग हुन्छ। तपाईंको अनुहारसहित तयार प्रिभ्यु निजी स्थानीय डाटाबेसमा रहन्छ (बढीमा २०)। इतिहासबाट हटाउन सकिन्छ।",
                )}
              </p>
            </div>
          </aside>
        </div>
      )}
      {selected && <CompleteLook product={selected} />}
    </div>
  );
}
