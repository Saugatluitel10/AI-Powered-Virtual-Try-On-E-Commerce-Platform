"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { localApi } from "@/lib/local-api";
import { useCopy, useProductText } from "@/lib/storefront-i18n";
import {
  EMPTY_MEASUREMENTS,
  MEASUREMENTS,
  MEASUREMENT_LIMITS,
  recommendSize,
  type BodyMeasurements,
} from "@/lib/size-recommendation";
import type { Product } from "@/types/product";

export default function FitGuidance({
  product,
  onChoose,
}: {
  product: Product;
  onChoose?: (size: string) => void;
}) {
  const account = useAuthStore((s) => s.user?.id);
  return (
    <FitPanel key={account ?? "guest"} account={account} product={product} onChoose={onChoose} />
  );
}
export function MeasurementEditor() {
  const account = useAuthStore((s) => s.user?.id);
  return <FitPanel key={account ?? "guest"} account={account} />;
}

function FitPanel({
  account,
  product,
  onChoose,
}: {
  account?: string;
  product?: Product;
  onChoose?: (size: string) => void;
}) {
  const t = useCopy(),
    p = useProductText();
  const [measurements, setMeasurements] = useState<BodyMeasurements>(EMPTY_MEASUREMENTS);
  const [loading, setLoading] = useState(Boolean(account));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!account) return;
    let active = true;
    localApi<{ measurements: BodyMeasurements | null }>(
      "profile/measurements",
      "GET",
      undefined,
      account,
    )
      .then((r) => {
        if (active) setMeasurements(r.measurements ?? EMPTY_MEASUREMENTS);
      })
      .catch(() => {
        if (active) setError("load");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [account]);
  const labels = {
    bustCm: t("Chest / bust", "छाती"),
    waistCm: t("Waist", "कम्मर"),
    hipsCm: t("Hips", "नितम्ब"),
  };
  const result = product
    ? recommendSize(measurements, product.sizeChart ?? [], product.sizes)
    : null;
  async function persist(remove = false) {
    if (!account) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      if (remove) {
        await localApi("profile/measurements", "DELETE", undefined, account);
        setMeasurements(EMPTY_MEASUREMENTS);
      } else {
        const data = await localApi<{ measurements: BodyMeasurements }>(
          "profile/measurements",
          "PUT",
          measurements,
          account,
        );
        setMeasurements(data.measurements);
      }
      setSaved(true);
    } catch {
      setError("save");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="mt-5 border border-[#ded4c5] bg-[#fffdf7] p-4 space-y-3"
      aria-label={t("Size guidance", "साइज सुझाव")}
    >
      <h2 className="font-display text-xl">{t("Size guidance", "साइज सुझाव")}</h2>
      <p className="text-xs text-neutral-600">
        {t(
          "Enter your body measurements in centimetres. This uses illustrative demo size charts, not measurements from your photo or a guaranteed fit.",
          "शरीरको नाप सेन्टिमिटरमा लेख्नुहोस्। यो डेमो साइज तालिकामा आधारित सुझाव हो, फोटोबाट नाप वा फिटको ग्यारेन्टी होइन।",
        )}
      </p>
      {product && !product.sizeChart?.length ? (
        <p className="text-sm">
          {t(
            "No measurement chart for this item. Check the product details.",
            "यो उत्पादनको नाप तालिका उपलब्ध छैन।",
          )}
        </p>
      ) : (
        <>
          {loading ? (
            <p role="status">{t("Loading measurements…", "नाप लोड हुँदैछ…")}</p>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void persist();
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {MEASUREMENTS.map((key) => (
                  <label className="text-xs font-semibold" key={key}>
                    {labels[key]} (cm)
                    <input
                      type="number"
                      min={MEASUREMENT_LIMITS.min}
                      max={MEASUREMENT_LIMITS.max}
                      step="0.1"
                      value={measurements[key] ?? ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        setMeasurements((m) => ({
                          ...m,
                          [key]: value === "" ? null : Number(value),
                        }));
                        setSaved(false);
                      }}
                      className="mt-1 w-full min-w-0 border border-[#ded4c5] bg-white p-2 text-sm"
                    />
                  </label>
                ))}
              </div>
              {account ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={busy || error === "load"}
                    className="border border-[#9d1833] px-3 py-2 text-sm font-semibold text-[#9d1833] disabled:opacity-50"
                  >
                    {t("Save measurements", "नाप सुरक्षित गर्नुहोस्")}
                  </button>
                  <button
                    type="button"
                    disabled={busy || error === "load"}
                    onClick={() => void persist(true)}
                    className="px-2 py-2 text-sm underline"
                  >
                    {t("Delete saved measurements", "सुरक्षित नाप मेटाउनुहोस्")}
                  </button>
                </div>
              ) : (
                <p className="text-xs">
                  <Link href="/login" className="underline">
                    {t("Sign in to save your measurements.", "नाप सुरक्षित गर्न लगइन गर्नुहोस्।")}
                  </Link>{" "}
                  {t("Guest entries are temporary.", "अतिथिको नाप अस्थायी हुन्छ।")}
                </p>
              )}
            </form>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-800">
              {t(
                error === "load"
                  ? "Could not load your measurements. Reload and retry."
                  : "Could not save measurements. Check the values and retry.",
                "नाप लोड वा सुरक्षित गर्न सकिएन। पुनः प्रयास गर्नुहोस्।",
              )}
            </p>
          )}
          {saved && (
            <p role="status" className="text-sm text-green-800">
              {t("Measurements updated.", "नाप अद्यावधिक भयो।")}
            </p>
          )}
          {result && product && (
            <div aria-live="polite" className="text-sm space-y-2">
              {result.status === "missing" ? (
                <p>
                  {t(
                    "Enter at least one relevant measurement to compare sizes.",
                    "साइज तुलना गर्न कम्तीमा एउटा नाप दिनुहोस्।",
                  )}
                </p>
              ) : result.status === "no-chart" ? (
                <p>
                  {t("No in-stock size has a usable chart.", "स्टकमा नाप तालिका भएको साइज छैन।")}
                </p>
              ) : result.status === "no-match" ? (
                <p>
                  {t(
                    "None of the available charted sizes matches all entered measurements. Check the chart instead of relying on a guess.",
                    "दिइएका सबै नापसँग कुनै उपलब्ध साइज मिलेन। तालिका हेर्नुहोस्।",
                  )}
                </p>
              ) : (
                <>
                  <p className="font-semibold text-[#9d1833]">
                    {t(
                      result.status === "uncertain" ? "Tentative suggestion" : "Suggested size",
                      result.status === "uncertain" ? "अनिश्चित सुझाव" : "सुझाइएको साइज",
                    )}
                    : {p.value(result.size)}
                  </p>
                  {result.status === "uncertain" && (
                    <p>
                      {t(
                        "Some measurements are missing or sizes score equally. Review the chart.",
                        "केही नाप छुटेका छन् वा साइजको अंक बराबर छ। तालिका हेर्नुहोस्।",
                      )}
                    </p>
                  )}
                  {onChoose && (
                    <button
                      type="button"
                      className="border border-[#9d1833] px-3 py-2 text-sm text-[#9d1833]"
                      onClick={() => onChoose(result.size)}
                    >
                      {t("Select suggested size", "सुझाइएको साइज छान्नुहोस्")}
                    </button>
                  )}
                </>
              )}
              {result.details && (
                <ul className="list-disc pl-5 text-xs">
                  {result.details.map((d) => (
                    <li key={d.key}>
                      {labels[d.key]}: {d.value} cm · {d.range.join("–")} cm ·{" "}
                      {d.matches
                        ? t("within range", "दायराभित्र")
                        : t("outside range", "दायराबाहिर")}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {product?.sizeChart?.length ? (
            <details className="text-xs">
              <summary className="cursor-pointer font-semibold">
                {t("View demo size chart (cm)", "डेमो साइज तालिका (सेमी)")}
              </summary>
              <div className="overflow-x-auto">
                <table className="mt-2 w-full text-left">
                  <thead>
                    <tr>
                      <th>{t("Size", "साइज")}</th>
                      {MEASUREMENTS.map((k) => (
                        <th key={k}>{labels[k]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {product.sizeChart.map((r) => (
                      <tr key={r.size} className="border-t border-[#ded4c5]">
                        <th className="py-2">
                          {p.value(r.size)}
                          {!product.sizes.includes(r.size) && " · " + t("Sold out", "सकियो")}
                        </th>
                        {MEASUREMENTS.map((k) => (
                          <td key={k}>{r.ranges[k]?.join("–") ?? "—"}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ) : null}
        </>
      )}
    </section>
  );
}
