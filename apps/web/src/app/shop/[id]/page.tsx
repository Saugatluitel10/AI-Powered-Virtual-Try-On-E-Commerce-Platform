"use client";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { garmentFor } from "@/lib/try-on/garments";
import { useCatalogue } from "@/lib/catalogue-context";
import { COLLECTIONS } from "@/data/collections";
import { useCartStore } from "@/store/cartStore";
import FitGuidance from "@/components/catalog/FitGuidance";
import CompleteLook from "@/components/catalog/CompleteLook";
import ProductCard from "@/components/catalog/ProductCard";
import { EmptyState } from "@/components/ui/storefront";
import { useLocalErrorText, useCopy, useProductText } from "@/lib/storefront-i18n";
export default function ProductPage() {
  const catalogue = useCatalogue();
  const localError = useLocalErrorText();
  const { id } = useParams<{ id: string }>(),
    t = useCopy(),
    p = useProductText();
  const cartError = useCartStore((s) => s.error);
  const busy = useCartStore((s) => s.isLoading);
  const product = catalogue.find((item) => item.id === id || item.slug === id);
  const [size, setSize] = useState(""),
    [added, setAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  if (!product)
    return (
      <div className="clo-wrap py-16">
        <EmptyState
          title={t("Product not found", "उत्पादन भेटिएन")}
          action={t("Back to shop", "किनमेलमा फर्कनुहोस्")}
          href="/shop"
        />
      </div>
    );
  const selectedSize = product.sizes.includes(size)
    ? size
    : product.sizes.length === 1
      ? product.sizes[0]
      : "";
  // Prefer the same garment type, then pieces from the same collection.
  // A unique accessory such as Dhaka Topi still has useful outfit suggestions.
  const otherProducts = catalogue.filter((item) => item.id !== product.id);
  const sameType = otherProducts.filter((item) => item.garmentType === product.garmentType);
  const sharedCollectionCount = (item: (typeof catalogue)[number]) =>
    item.collections?.filter((collection) => product.collections?.includes(collection)).length ?? 0;
  const sameCollection = otherProducts
    .filter((item) => item.garmentType !== product.garmentType && sharedCollectionCount(item) > 0)
    .sort((a, b) => sharedCollectionCount(b) - sharedCollectionCount(a));
  const related = [...sameType, ...sameCollection].slice(0, 4);
  return (
    <div className="clo-wrap py-8 sm:py-12">
      <Link href="/shop" className="mb-6 inline-flex items-center gap-2 text-sm text-[#806038]">
        <ArrowLeft size={16} />
        {t("Back to shop", "किनमेलमा फर्कनुहोस्")}
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_.8fr] lg:gap-20">
        <div className="relative aspect-[4/5] max-h-[760px] overflow-hidden bg-[#eae1d5]">
          {product.primaryImageUrl && (
            <Image
              src={product.primaryImageUrl}
              alt={p.name(product)}
              fill
              priority
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 55vw"
            />
          )}
        </div>
        <section className="lg:py-8">
          <p className="clo-kicker">{product.brandName}</p>
          <h1 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">
            {p.name(product)}
          </h1>
          <p className="mt-4 text-2xl font-semibold text-[#9d1833]">{p.price(product.price)}</p>
          <p className="mt-6 leading-relaxed text-neutral-700">{p.description(product)}</p>
          <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-[#ded4c5] py-5 text-sm">
            {[
              { label: t("Category", "श्रेणी"), value: product.garmentType },
              { label: t("Style", "शैली"), value: product.style },
              { label: t("Gender", "लिङ्ग"), value: product.gender },
              { label: t("Colour", "रङ"), value: product.color },
            ].map((i) => (
              <div key={i.label}>
                <dt className="text-neutral-600">{i.label}</dt>
                <dd className="mt-1 font-semibold capitalize">{p.value(i.value ?? "")}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-7">
            <p className="text-sm font-semibold">
              {product.sizes.length
                ? t("Select size", "साइज छान्नुहोस्")
                : t("All sizes are sold out", "सबै साइज सकिएका छन्")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  aria-pressed={selectedSize === s}
                  className={
                    "min-h-12 min-w-12 border px-4 py-2 text-sm " +
                    (selectedSize === s
                      ? "border-[#9d1833] bg-[#9d1833] text-white"
                      : "border-[#ded4c5] bg-[#fffdf7]")
                  }
                >
                  {p.value(s)}
                </button>
              ))}
            </div>
          </div>
          <FitGuidance product={product} onChoose={setSize} />
          <button
            disabled={!selectedSize || busy}
            onClick={async () => {
              const ok = await addItem({
                productId: product.id,
                productName: product.name,
                productImage: product.primaryImageUrl,
                brandName: product.brandName,
                size: selectedSize,
                quantity: 1,
                unitPrice: product.price,
                currency: product.currency,
              });
              if (!ok) return;
              setAdded(true);
              setTimeout(() => setAdded(false), 1800);
            }}
            className="clo-btn mt-7 w-full"
          >
            {added ? (
              <>
                <Check size={19} />
                {t("Added to cart", "कार्टमा थपियो")}
              </>
            ) : (
              <>
                <ShoppingBag size={19} />
                {selectedSize
                  ? t("Add to cart", "कार्टमा थप्नुहोस्")
                  : product.sizes.length
                    ? t("Choose a size", "साइज छान्नुहोस्")
                    : t("Sold out", "सकियो")}
              </>
            )}
          </button>
          {cartError && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {localError(cartError)}
            </p>
          )}
          <p role="status" className="sr-only">
            {added ? t("Added to cart", "कार्टमा थपियो") : ""}
          </p>
          {product.isTryonEnabled && garmentFor(product.id) && (
            <Link
              href={"/try-on?product=" + product.id}
              className="clo-btn clo-btn-outline mt-3 w-full"
            >
              {t("Try On", "लगाएर हेर्नुहोस्")}
            </Link>
          )}
          <Link href="/checkout" className="clo-btn clo-btn-outline mt-3 w-full">
            {t("Go to checkout", "चेकआउटमा जानुहोस्")}
          </Link>
          <p className="mt-4 text-xs text-neutral-600">
            {t(
              "Demo store · No real payment or fulfilment.",
              "डेमो पसल · वास्तविक भुक्तानी वा डेलिभरी छैन।",
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {COLLECTIONS.filter((c) => product.collections?.includes(c.id)).map((c) => (
              <Link
                key={c.id}
                href={"/shop?collection=" + c.id}
                className="border border-[#ded4c5] px-3 py-2 text-xs text-[#806038]"
              >
                {t(c.name, c.nameNe)}
              </Link>
            ))}
          </div>
        </section>
      </div>
      <CompleteLook product={product} />
      {related.length > 0 && (
        <section className="mt-16 border-t border-[#ded4c5] pt-9">
          <h2 className="mb-6 font-display text-3xl sm:text-4xl">
            {t("You may also like", "तपाईंलाई मन पर्न सक्छ")}
          </h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
