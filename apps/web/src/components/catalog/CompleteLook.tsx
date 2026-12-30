"use client";
import ProductCard from "./ProductCard";
import { completeLook, type MatchReason } from "@/lib/recommendations";
import { useCatalogue } from "@/lib/catalogue-context";
import { useCopy } from "@/lib/storefront-i18n";
import type { Product } from "@/types/product";
export function useMatchReasons() {
  const t = useCopy();
  const labels: Record<MatchReason, string> = {
    occasion: t("Occasion match", "अवसर मिल्यो"),
    colour: t("Preferred colour", "रोजेको रङ"),
    photo: t("Photo colour match", "फोटोको रङ मिल्यो"),
    tone: t("Photo tone pairing", "फोटोको टोन मिल्यो"),
    style: t("Style match", "शैली मिल्यो"),
    budget: t("Within budget", "बजेटभित्र"),
    category: t("Selected category", "रोजेको श्रेणी"),
    size: t("Selected size available", "रोजेको साइज उपलब्ध"),
    section: t("Selected section", "रोजेको खण्ड"),
    complement: t("Complementary garment type", "पूरक पहिरन"),
    collection: t("Shared collection", "एउटै संग्रह"),
    available: t("Available catalogue option; no scored match", "उपलब्ध विकल्प; अंक मिलेन"),
  };
  return (reasons: MatchReason[]) => reasons.map((r) => labels[r]).join(" · ");
}
export default function CompleteLook({ product }: { product: Product }) {
  const t = useCopy(),
    why = useMatchReasons(),
    catalogue = useCatalogue();
  const matches = completeLook(catalogue, product, 4);
  return (
    <section className="mt-10 border-t border-[#ded4c5] pt-6">
      <h2 className="font-display text-3xl">{t("Complete the Look", "पूरक पहिरन")}</h2>
      <p className="mt-2 text-sm text-neutral-600">
        {t(
          "Compatible categories and collections; individual fit and availability may vary.",
          "मिल्ने श्रेणी र संग्रह; फिट र उपलब्धता फरक हुन सक्छ।",
        )}
      </p>
      {matches.length ? (
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-4">
          {matches.map((m) => (
            <ProductCard key={m.product.id} product={m.product} reason={why(m.reasons)} />
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm">
          {t("No complementary items are currently available.", "अहिले पूरक पहिरन उपलब्ध छैन।")}
        </p>
      )}
    </section>
  );
}
