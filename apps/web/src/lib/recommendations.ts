import type { Product } from "@/types/product";
import type { ImageTone } from "./style-matching";

export const OCCASIONS = [
  "casual",
  "formal",
  "streetwear",
  "outdoor",
  "dashain",
  "tihar",
  "wedding",
  "traditional",
] as const;
export type Preferences = {
  section: string;
  category: string;
  occasion: string;
  budget: number | null;
  color: string;
  style: string;
  size: string;
};
export const DEFAULT_PREFERENCES: Preferences = {
  section: "all",
  category: "",
  occasion: "casual",
  budget: null,
  color: "",
  style: "",
  size: "",
};
export type PhotoPalette = { color: string; tone: ImageTone };
export type MatchReason =
  | "occasion"
  | "colour"
  | "photo"
  | "tone"
  | "style"
  | "budget"
  | "category"
  | "size"
  | "section"
  | "complement"
  | "collection"
  | "available";
const deep = new Set(["black", "navy", "charcoal", "emerald", "olive", "rust"]);
const light = new Set(["white", "ivory", "coral", "pink", "gold"]);
export function matchesOccasion(product: Product, occasion: string) {
  if (occasion === "dashain" || occasion === "tihar")
    return product.collections?.includes("dashain-tihar") ?? false;
  if (occasion === "wedding" || occasion === "traditional")
    return product.collections?.includes(occasion) ?? false;
  return product.style === occasion;
}
export function rankProducts(
  products: Product[],
  pref: Preferences,
  photo?: PhotoPalette | null,
  limit = 6,
) {
  return products
    .flatMap((product, index) => {
      if (
        !product.sizes.length ||
        (pref.section !== "all" && product.gender !== pref.section) ||
        (pref.category && product.garmentType !== pref.category) ||
        (pref.budget !== null && product.price > pref.budget) ||
        (pref.size && !product.sizes.includes(pref.size))
      )
        return [];
      const reasons: MatchReason[] = [];
      let score = 0;
      const add = (reason: MatchReason, points: number) => {
        reasons.push(reason);
        score += points;
      };
      if (pref.occasion && matchesOccasion(product, pref.occasion)) add("occasion", 5);
      if (pref.color && (product.color === pref.color || product.colors.includes(pref.color)))
        add("colour", 4);
      if (
        !pref.color &&
        photo &&
        (product.color === photo.color || product.colors.includes(photo.color))
      )
        add("photo", 4);
      if (
        photo &&
        ((photo.tone === "deep" && deep.has(product.color)) ||
          (photo.tone === "light" && light.has(product.color)))
      )
        add("tone", 2);
      if (pref.style && product.style === pref.style) add("style", 3);
      if (pref.budget !== null) add("budget", 1);
      if (pref.category) add("category", 1);
      if (pref.size) add("size", 1);
      if (pref.section !== "all") add("section", 1);
      if (!reasons.length) reasons.push("available");
      return [{ product, score, reasons, index }];
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, limit));
}
const complement: Record<string, string[]> = {
  tops: ["bottoms", "accessories", "outerwear"],
  bottoms: ["tops", "accessories", "outerwear"],
  dresses: ["accessories", "outerwear"],
  outerwear: ["tops", "bottoms", "accessories"],
  accessories: ["tops", "bottoms", "dresses", "sets"],
  sets: ["accessories"],
};
export function completeLook(products: Product[], selected: Product, limit = 8) {
  const types = complement[selected.garmentType ?? ""] ?? [];
  return products
    .flatMap((product, index) => {
      if (
        product.id === selected.id ||
        !product.sizes.length ||
        !types.includes(product.garmentType ?? "") ||
        (product.gender !== selected.gender &&
          product.gender !== "unisex" &&
          selected.gender !== "unisex")
      )
        return [];
      const reasons: MatchReason[] = ["complement"];
      let score = 5;
      if (product.collections?.some((c) => selected.collections?.includes(c))) {
        reasons.push("collection");
        score += 4;
      }
      if (product.style === selected.style) {
        reasons.push("style");
        score += 3;
      }
      return [{ product, score, reasons, index }];
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, Math.max(0, limit));
}
