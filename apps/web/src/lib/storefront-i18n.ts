"use client";
import { useLocale } from "next-intl";
import type { ProductListItem } from "@/types/product";
import { useCatalogue } from "@/lib/catalogue-context";

export function useCopy() {
  const nepali = useLocale() === "ne";
  return (english: string, ne: string) => (nepali ? ne : english);
}
export function useProductText() {
  const catalogue = useCatalogue();
  const t = useCopy();
  return {
    name: (product: Pick<ProductListItem, "name" | "nameNe">) =>
      t(product.name, product.nameNe || product.name),
    description: (product: ProductListItem) =>
      t(product.description, product.descriptionNe || product.description),
    itemName: (id: string, fallback: string) => {
      const product = catalogue.find((p) => p.id === id);
      return t(fallback, product?.nameNe || fallback);
    },
    date: (date: string) =>
      new Date(date).toLocaleDateString(t("en-NP", "ne-NP"), {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    price: (amount: number) =>
      t("Rs. " + amount.toLocaleString("en-NP"), "रु. " + amount.toLocaleString("ne-NP")),
    value: (value: string) =>
      t(
        (
          { ONE_SIZE: "One size", mens: "Men", womens: "Women", unisex: "Unisex" } as Record<
            string,
            string
          >
        )[value] || value,
        NE_VALUES[value] || value,
      ),
  };
}
const NE_VALUES: Record<string, string> = {
  light: "हल्का",
  deep: "गाढा",
  balanced: "सन्तुलित",
  neutral: "तटस्थ",
  tops: "माथिल्लो लुगा",
  bottoms: "तल्लो लुगा",
  dresses: "ड्रेस",
  sets: "सेट",
  outerwear: "बाहिरी लुगा",
  accessories: "सामान",
  mens: "पुरुष",
  womens: "महिला",
  unisex: "सबैका लागि",
  casual: "दैनिक",
  formal: "औपचारिक",
  streetwear: "स्ट्रिटवेयर",
  outdoor: "बाहिरी गतिविधि",
  black: "कालो",
  white: "सेतो",
  navy: "गाढा निलो",
  blue: "निलो",
  pink: "गुलाबी",
  red: "रातो",
  gold: "सुनौलो",
  ivory: "हात्ती दाँत रङ",
  khaki: "खाकी",
  emerald: "पन्ना हरियो",
  olive: "जैतुन हरियो",
  rust: "खिया रङ",
  charcoal: "गाढा खरानी",
  ONE_SIZE: "एकै साइज",
};

export function useOrderText() {
  const t = useCopy();
  return (value: string) =>
    t(
      value,
      (
        {
          "Demo paid": "डेमो भुक्तानी भयो",
          "Payment on delivery": "डेलिभरीमा भुक्तानी",
          Confirmed: "पुष्टि भयो",
          confirmed: "पुष्टि भयो",
          "Credit or Debit Card": "क्रेडिट वा डेबिट कार्ड",
          "Cash on Delivery": "डेलिभरीमा नगद",
        } as Record<string, string>
      )[value] || value,
    );
}
