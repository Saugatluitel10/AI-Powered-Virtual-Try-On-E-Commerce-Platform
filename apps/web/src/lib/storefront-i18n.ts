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

// Translate common server messages without exposing raw validator wording in Nepali.
const NE_LOCAL_ERRORS: Record<string, string> = {
  "Sign in required.": "लग इन गर्नुहोस्।",
  "Invalid email or password.": "इमेल वा पासवर्ड मिलेन।",
  "Incorrect password.": "पासवर्ड मिलेन।",
  "Too many attempts. Try again in 10 minutes.":
    "धेरै प्रयास भयो। १० मिनेटपछि फेरि प्रयास गर्नुहोस्।",
  "A record with these details already exists.": "यी विवरण पहिले नै दर्ता भएका छन्।",
  "Requested quantity is unavailable.": "मागिएको मात्रा उपलब्ध छैन।",
  "Product size not found.": "यो साइज उपलब्ध छैन।",
  "Your cart is empty.": "तपाईंको कार्ट खाली छ।",
  "Your cart or prices changed. Review your cart before checking out.":
    "कार्ट वा मूल्य परिवर्तन भयो। चेकआउट अघि कार्ट जाँच गर्नुहोस्।",
  "Some items are no longer available. Update your cart.":
    "केही सामान उपलब्ध छैनन्। कार्ट अद्यावधिक गर्नुहोस्।",
  "Order not found.": "अर्डर भेटिएन।",
  "Request too large.": "फाइल वा अनुरोध धेरै ठूलो छ।",
  "Choose a valid static JPG, PNG or WebP image (maximum 20 megapixels).":
    "मान्य JPG, PNG वा WebP स्थिर फोटो छान्नुहोस् (अधिकतम २० मेगापिक्सेल)।",
  "Password exceeds bcrypt's 72-byte limit": "पासवर्डको लम्बाइ ७२ बाइटभन्दा बढी हुनु हुँदैन।",
  "Use an uppercase letter and a number": "ठूलो अंग्रेजी अक्षर र अंक प्रयोग गर्नुहोस्।",
  "Local database request failed. Please try again.":
    "स्थानीय डाटाबेसमा अनुरोध असफल भयो। फेरि प्रयास गर्नुहोस्।",
};
export function useLocalErrorText() {
  const t = useCopy();
  return (message: string) =>
    t(
      message,
      NE_LOCAL_ERRORS[message] ?? "अनुरोध पूरा भएन। विवरण जाँच गरेर फेरि प्रयास गर्नुहोस्।",
    );
}
