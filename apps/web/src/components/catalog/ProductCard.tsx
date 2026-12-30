"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import { useState } from "react";
import type { ProductListItem } from "@/types/product";
import { useCartStore } from "@/store/cartStore";
import { useCopy, useProductText, useLocalErrorText } from "@/lib/storefront-i18n";
export default function ProductCard({
  product,
  reason,
  priority = false,
}: {
  product: ProductListItem;
  reason?: string;
  priority?: boolean;
}) {
  const t = useCopy(),
    p = useProductText(),
    addItem = useCartStore((s) => s.addItem),
    [added, setAdded] = useState(false);
  const localError = useLocalErrorText();
  const size = product.sizes[0] ?? "ONE_SIZE";
  const busy = useCartStore((s) => s.isLoading);
  const [failure, setFailure] = useState("");
  return (
    <article className="group min-w-0">
      <Link
        href={"/shop/" + product.id}
        className="relative block aspect-[3/4] overflow-hidden bg-[#eae1d5]"
      >
        {product.primaryImageUrl && (
          <Image
            src={product.primaryImageUrl}
            alt={p.name(product)}
            fill
            priority={priority}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw, 25vw"
          />
        )}
        <span className="absolute left-2 top-2 bg-[#fffdf7] px-2 py-1 text-[10px] font-semibold uppercase tracking-wide sm:left-3 sm:top-3">
          {p.value(product.style)}
        </span>
      </Link>
      <div className="pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#806038]">
          {product.brandName}
        </p>
        <div className="mt-1 flex items-start justify-between gap-2">
          <Link
            href={"/shop/" + product.id}
            className="min-w-0 font-display text-lg leading-snug hover:text-[#9d1833] sm:text-xl"
          >
            {p.name(product)}
          </Link>
          <Link
            href={"/shop/" + product.id}
            aria-label={t("View " + product.name, p.name(product) + " हेर्नुहोस्")}
            className="shrink-0 p-1 text-[#9d1833]"
          >
            <ArrowUpRight size={19} />
          </Link>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="font-semibold text-[#9d1833]">{p.price(product.price)}</p>
          {product.sizes.length === 0 ? (
            <span className="text-xs text-neutral-600">{t("Sold out", "सकियो")}</span>
          ) : product.sizes.length > 1 ? (
            <Link
              href={"/shop/" + product.id}
              className="border border-[#ded4c5] px-2 py-2 text-xs font-semibold hover:bg-[#ede3d3]"
              aria-label={t(
                "Choose size for " + product.name,
                p.name(product) + " को साइज छान्नुहोस्",
              )}
            >
              {t("Choose size", "साइज छान्नुहोस्")}
            </Link>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setFailure("");
                const ok = await addItem({
                  productId: product.id,
                  productName: product.name,
                  productImage: product.primaryImageUrl,
                  brandName: product.brandName,
                  size,
                  quantity: 1,
                  unitPrice: product.price,
                  currency: product.currency,
                });
                if (!ok) {
                  setFailure(useCartStore.getState().error || "Cart unavailable.");
                  return;
                }
                setAdded(true);
                setTimeout(() => setAdded(false), 1500);
              }}
              className="grid h-10 w-10 shrink-0 place-items-center border border-[#ded4c5] hover:bg-[#ede3d3]"
              aria-label={t(
                "Add " + product.name + " to cart (" + size + ")",
                p.name(product) + " कार्टमा थप्नुहोस् (" + p.value(size) + ")",
              )}
              title={t("Quick add · " + size, "छिटो थप्नुहोस् · " + p.value(size))}
            >
              {added ? <Check size={17} /> : <Plus size={18} />}
            </button>
          )}
        </div>
        {failure && (
          <p role="alert" className="mt-2 text-xs text-red-700">
            {localError(failure)}
          </p>
        )}
        <span className="sr-only" role="status">
          {added ? t("Added to cart", "कार्टमा थपियो") : ""}
        </span>
        {reason && product.isTryonEnabled && (
          <Link
            href={"/try-on?product=" + product.id}
            aria-label={t("Try on " + product.name, p.name(product) + " लगाएर हेर्नुहोस्")}
            className="mt-3 block text-sm font-semibold text-[#9d1833] underline"
          >
            {t("Try On", "लगाएर हेर्नुहोस्")}
          </Link>
        )}
        {reason && (
          <p className="mt-3 border-t border-[#ded4c5] pt-3 text-xs leading-relaxed text-[#9d1833]">
            {reason}
          </p>
        )}
      </div>
    </article>
  );
}
