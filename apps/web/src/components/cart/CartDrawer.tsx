"use client";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useCartStore } from "@/store/cartStore";
import { useLocalErrorText, useCopy, useProductText } from "@/lib/storefront-i18n";
export default function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const localError = useLocalErrorText();
  const t = useCopy(),
    p = useProductText(),
    dialog = useRef<HTMLDialogElement>(null);
  const { items, removeItem, updateQuantity, getSubtotal, isLoading, error, fetchCart } =
    useCartStore();
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="cart-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) onClose();
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-md bg-[#fbf7ef] p-0 shadow-2xl backdrop:bg-black/50"
    >
      <aside className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[#ded4c5] p-5">
          <h2 id="cart-title" className="font-display text-3xl">
            {t("Your cart", "तपाईंको कार्ट")}
          </h2>
          <button
            onClick={onClose}
            className="grid h-11 w-11 place-items-center"
            aria-label={t("Close cart", "कार्ट बन्द गर्नुहोस्")}
          >
            <X />
          </button>
        </div>
        {error && (
          <div className="px-5 py-2 text-red-700">
            <p role="alert">{localError(error)}</p>
            <button disabled={isLoading} onClick={() => void fetchCart()} className="underline">
              {t("Refresh cart", "कार्ट पुनः लोड गर्नुहोस्")}
            </button>
          </div>
        )}
        {items.length === 0 ? (
          <div className="grid flex-1 place-items-center px-6 text-center">
            <div>
              <ShoppingBag className="mx-auto h-12 w-12 text-[#9b7949]" strokeWidth={1.1} />
              <h3 className="mt-4 font-display text-2xl">
                {t("Your cart is empty", "तपाईंको कार्ट खाली छ")}
              </h3>
              <Link href="/shop" onClick={onClose} className="clo-btn mt-6">
                {t("Browse shop", "किनमेल गर्नुहोस्")}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {items.map((item) => (
                <div
                  key={item.productId + "-" + item.size}
                  className="flex gap-4 border-b border-[#ded4c5] pb-4"
                >
                  {item.productImage && (
                    <div className="relative h-28 w-22 shrink-0 overflow-hidden bg-[#eae1d5]">
                      <Image
                        src={item.productImage}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="88px"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg leading-tight">
                      {p.itemName(item.productId, item.productName)}
                    </p>
                    <p className="mt-1 text-xs text-neutral-600">
                      {t("Size", "साइज")} {p.value(item.size)}
                    </p>
                    <p className="mt-2 font-semibold text-[#9d1833]">
                      {p.price(item.unitPrice * item.quantity)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item.productId, item.size, item.quantity - 1)}
                        disabled={isLoading || item.quantity <= 1}
                        className="grid h-10 w-10 place-items-center border border-[#ded4c5] disabled:opacity-40"
                        aria-label={t("Decrease quantity", "मात्रा घटाउनुहोस्")}
                      >
                        <Minus size={15} />
                      </button>
                      <span className="w-6 text-center">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.size, item.quantity + 1)}
                        disabled={isLoading || item.quantity >= 10}
                        className="grid h-10 w-10 place-items-center border border-[#ded4c5] disabled:opacity-40"
                        aria-label={t("Increase quantity", "मात्रा बढाउनुहोस्")}
                      >
                        <Plus size={15} />
                      </button>
                      <button
                        disabled={isLoading}
                        onClick={() => removeItem(item.productId, item.size)}
                        className="ml-auto grid h-10 w-10 place-items-center text-[#9d1833]"
                        aria-label={t("Remove item", "सामान हटाउनुहोस्")}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-[#ded4c5] bg-[#fffdf7] p-5">
              <div className="flex justify-between font-semibold">
                <span>{t("Subtotal", "उपजम्मा")}</span>
                <span>{p.price(getSubtotal())}</span>
              </div>
              <p className="mt-2 text-xs text-neutral-600">
                {t("Delivery is calculated at checkout.", "डेलिभरी शुल्क चेकआउटमा गणना हुन्छ।")}
              </p>
              <Link href="/checkout" onClick={onClose} className="clo-btn mt-5 w-full">
                {t("Proceed to checkout", "चेकआउटमा जानुहोस्")}
              </Link>
            </div>
          </>
        )}
      </aside>
    </dialog>
  );
}
