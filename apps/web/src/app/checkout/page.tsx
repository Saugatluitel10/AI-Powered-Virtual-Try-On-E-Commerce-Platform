"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Loader2, Smartphone, Truck, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useCartStore } from "@/store/cartStore";
import { type PaymentMethod, paymentLabel } from "@/lib/local-orders";
import { normalizeNepaliDigits, isValidDemoCard } from "@/lib/demo-checkout";
import type { LocalOrder } from "@/lib/local-orders";
import {
  localApi,
  LocalApiError,
  broadcastCartChange,
  broadcastCatalogueChange,
} from "@/lib/local-api";
import { useAuthStore } from "@/store/authStore";
import { CheckoutModal } from "@/components/ui/checkout-modal";
import { useCopy, useProductText, useLocalErrorText } from "@/lib/storefront-i18n";

const DELIVERY_FEE = 150;
const paymentMethods: { id: PaymentMethod; note: string }[] = [
  { id: "fonepay", note: "Demo mobile payment" },
  { id: "esewa", note: "Demo wallet payment" },
  { id: "khalti", note: "Demo wallet payment" },
  { id: "card", note: "Demo card form" },
  { id: "cod", note: "Demo pay on delivery" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const localError = useLocalErrorText();
  const t = useCopy(),
    p = useProductText();
  const pay = (method: PaymentMethod) =>
    t(
      paymentLabel(method),
      method === "card"
        ? "क्रेडिट वा डेबिट कार्ड"
        : method === "cod"
          ? "डेलिभरीमा नगद"
          : paymentLabel(method),
    );
  const { items, getSubtotal, fetchCart, isLoading, error: cartError } = useCartStore();
  const [method, setMethod] = useState<PaymentMethod>("fonepay");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentState, setPaymentState] = useState<"ready" | "loading">("ready");
  const [error, setError] = useState("");
  const user = useAuthStore((s) => s.user);
  const [customer, setCustomer] = useState({
    fullName: user?.name ?? "",
    phone: user?.phone ?? "",
    address: user?.address ?? "",
    city: user?.city || "Kathmandu",
  });
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const submitting = useRef(false);
  const requestId = useRef<string | null>(null);
  const paymentTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(paymentTimer.current), []);
  const subtotal = getSubtotal();
  const deliveryFee = items.length ? DELIVERY_FEE : 0;
  const total = subtotal + deliveryFee;

  function validate() {
    if (
      !customer.fullName.trim() ||
      !/^9\d{9}$/.test(normalizeNepaliDigits(customer.phone).trim()) ||
      !customer.address.trim() ||
      !customer.city.trim()
    ) {
      setError(
        t(
          "Enter your name, a valid 10-digit Nepal phone number, address, and city.",
          "नाम, मान्य १० अंकको नेपाली फोन नम्बर, ठेगाना र सहर राख्नुहोस्।",
        ),
      );
      return false;
    }
    setError("");
    return true;
  }

  async function finishOrder() {
    try {
      requestId.current ??= crypto.randomUUID();
      const quote = items.map(({ productId, size, quantity, unitPrice }) => ({
        productId,
        size,
        quantity,
        unitPrice,
      }));
      const { order } = await localApi<{ order: LocalOrder }>("orders", "POST", {
        requestId: requestId.current,
        customer,
        method,
        quote,
      });
      broadcastCartChange();
      broadcastCatalogueChange();
      router.push("/checkout/confirmation?id=" + encodeURIComponent(order.id));
      await fetchCart();
    } catch (error) {
      submitting.current = false;
      setPaymentState("ready");
      if (
        error instanceof LocalApiError &&
        error.status === 409 &&
        error.code !== "ACCOUNT_CHANGED"
      ) {
        requestId.current = null;
        setPaymentOpen(false);
        await fetchCart();
        broadcastCatalogueChange();
      }
      setError(localError((error as Error).message));
    }
  }

  function placeOrder() {
    if (!items.length || submitting.current) return;
    if (method === "card" && !isValidDemoCard(card)) {
      setError(
        t(
          "Use the sample card number, expiry and CVV shown below. Never enter real card details.",
          "देखाइएको नमुना कार्ड नम्बर, म्याद र CVV मात्र प्रयोग गर्नुहोस्। वास्तविक कार्ड विवरण नराख्नुहोस्।",
        ),
      );
      return;
    }
    submitting.current = true;
    setError("");
    setPaymentState("loading");
    paymentTimer.current = window.setTimeout(finishOrder, 1200);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current || !validate() || !items.length) return;
    if (method === "cod") {
      submitting.current = true;
      finishOrder();
      return;
    }
    setPaymentState("ready");
    setPaymentOpen(true);
  }

  if (isLoading && !items.length)
    return <p className="clo-wrap py-20">{t("Loading cart...", "कार्ट लोड हुँदैछ...")}</p>;
  if (cartError && !items.length)
    return (
      <div className="clo-wrap py-20">
        <p role="alert">
          {t("Cart unavailable. Please refresh.", "कार्ट उपलब्ध छैन। पुनः लोड गर्नुहोस्।")}
        </p>
        <button className="clo-btn mt-4" onClick={() => void fetchCart()}>
          {t("Refresh cart", "कार्ट पुनः लोड गर्नुहोस्")}
        </button>
      </div>
    );
  if (!items.length)
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-4xl">{t("Your cart is empty", "तपाईंको कार्ट खाली छ")}</h1>
        <p className="mt-3 text-neutral-500">
          {t("Add something you love before checking out.", "चेकआउट अघि मनपर्ने सामान थप्नुहोस्।")}
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-block bg-black px-6 py-3 text-sm font-bold uppercase text-white"
        >
          {t("Go to shop", "किनमेलमा जानुहोस्")}
        </Link>
      </div>
    );

  return (
    <div className="clo-wrap max-w-[1200px] py-10 sm:py-14">
      <p className="text-xs font-bold uppercase text-[#b61f32]">
        {t("Secure local demo", "सुरक्षित स्थानीय डेमो")}
      </p>
      <h1 className="mt-2 font-display text-5xl">{t("Checkout", "चेकआउट")}</h1>
      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          <section className="clo-panel p-5 sm:p-8">
            <h2 className="font-display text-2xl">{t("Delivery details", "डेलिभरी विवरण")}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field
                label={t("Full name", "पूरा नाम")}
                autoComplete="name"
                value={customer.fullName}
                onChange={(value) => setCustomer({ ...customer, fullName: value })}
              />
              <Field
                label={t("Phone", "फोन")}
                value={customer.phone}
                onChange={(value) => setCustomer({ ...customer, phone: value })}
                placeholder="98XXXXXXXX"
                inputMode="tel"
                autoComplete="tel"
              />
              <div className="sm:col-span-2">
                <Field
                  label={t("Street address", "ठेगाना")}
                  autoComplete="street-address"
                  value={customer.address}
                  onChange={(value) => setCustomer({ ...customer, address: value })}
                />
              </div>
              <Field
                label={t("City", "सहर")}
                autoComplete="address-level2"
                value={customer.city}
                onChange={(value) => setCustomer({ ...customer, city: value })}
              />
            </div>
          </section>
          <section className="clo-panel p-5 sm:p-8">
            <h2 className="font-display text-2xl">{t("Payment method", "भुक्तानी विधि")}</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {t(
                "All online payments are simulations. No money is processed.",
                "सबै अनलाइन भुक्तानी डेमो हुन्। वास्तविक पैसा काटिँदैन।",
              )}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {paymentMethods.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={method === item.id}
                  onClick={() => setMethod(item.id)}
                  className={`flex min-h-20 items-center gap-3 border p-4 text-left ${method === item.id ? "border-[#9d1833] bg-[#f9e9e6]" : "border-black/15"}`}
                >
                  {item.id === "cod" ? (
                    <Truck />
                  ) : item.id === "card" ? (
                    <CreditCard />
                  ) : (
                    <Smartphone />
                  )}
                  <span>
                    <strong className="block">{pay(item.id)}</strong>
                    <span className="text-xs text-neutral-500">
                      {t(
                        item.note,
                        item.id === "cod"
                          ? "डेलिभरीमा तिर्नुहोस्"
                          : item.id === "card"
                            ? "डेमो कार्ड फारम"
                            : "डेमो मोबाइल भुक्तानी",
                      )}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </section>
          {error && !paymentOpen && (
            <p role="alert" className="border border-red-300 bg-red-50 p-4 text-sm text-red-800">
              {error}
            </p>
          )}
        </div>
        <aside className="clo-panel h-fit p-6 lg:sticky lg:top-32">
          <h2 className="font-display text-2xl">{t("Your order", "तपाईंको अर्डर")}</h2>
          <div className="mt-5 space-y-4">
            {items.map((item) => (
              <div key={`${item.productId}-${item.size}`} className="flex gap-3">
                {item.productImage && (
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-neutral-100">
                    <Image
                      src={item.productImage}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                )}
                <div className="min-w-0 text-sm">
                  <p className="font-semibold">{p.itemName(item.productId, item.productName)}</p>
                  <p className="text-neutral-500">
                    {t("Size", "साइज")} {p.value(item.size)} · {t("Qty", "मात्रा")} {item.quantity}
                  </p>
                  <p className="mt-1 font-bold">{p.price(item.unitPrice * item.quantity)}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 space-y-2 border-t border-black/10 pt-4 text-sm">
            <Row label={t("Subtotal", "उपजम्मा")} value={p.price(subtotal)} />
            <Row label={t("Delivery", "डेलिभरी")} value={p.price(deliveryFee)} />
            <div className="flex justify-between pt-2 text-lg font-bold">
              <span>{t("Total", "कुल")}</span>
              <span>{p.price(total)}</span>
            </div>
          </div>
          <button type="submit" className="clo-btn mt-6 w-full">
            {method === "cod"
              ? t("Confirm order", "अर्डर पुष्टि गर्नुहोस्")
              : t("Continue with " + pay(method), pay(method) + " बाट जारी राख्नुहोस्")}
          </button>
        </aside>
      </form>
      {paymentOpen && (
        <CheckoutModal
          label={t("Demo Payment", "डेमो भुक्तानी")}
          onClose={() => {
            setPaymentOpen(false);
            setError("");
            setCard({ name: "", number: "", expiry: "", cvv: "" });
          }}
          locked={paymentState !== "ready"}
        >
          <button
            disabled={paymentState !== "ready"}
            onClick={() => {
              setPaymentOpen(false);
              setError("");
              setCard({ name: "", number: "", expiry: "", cvv: "" });
            }}
            className="ml-auto grid h-9 w-9 place-items-center"
            aria-label={t("Close payment", "भुक्तानी बन्द गर्नुहोस्")}
          >
            <X />
          </button>
          {paymentState === "ready" && (
            <>
              <p className="text-xs font-bold uppercase text-[#b61f32]">
                {t("Demo Payment", "डेमो भुक्तानी")}
              </p>
              <h2 className="mt-2 font-display text-4xl">{pay(method)}</h2>
              <p className="mt-4 text-2xl font-bold">{p.price(total)}</p>
              <p className="mt-2 text-sm text-neutral-500">
                {t(
                  "This is a local demonstration. No real transaction will be processed.",
                  "यो स्थानीय डेमो हो। वास्तविक कारोबार हुँदैन।",
                )}
              </p>
              {method === "card" && (
                <div className="mt-5 space-y-3">
                  <Field
                    label={t("Cardholder name", "कार्डधारकको नाम")}
                    value={card.name}
                    onChange={(value) => setCard({ ...card, name: value })}
                  />
                  <Field
                    label={t("Card number", "कार्ड नम्बर")}
                    value={card.number}
                    onChange={(value) => setCard({ ...card, number: value })}
                    placeholder="4242 4242 4242 4242"
                    inputMode="numeric"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label={t("Expiry", "म्याद")}
                      value={card.expiry}
                      onChange={(value) => setCard({ ...card, expiry: value })}
                      placeholder="12/30"
                    />
                    <Field
                      label={t("CVV", "CVV")}
                      value={card.cvv}
                      onChange={(value) => setCard({ ...card, cvv: value })}
                      placeholder="123"
                      inputMode="numeric"
                    />
                  </div>
                  <p className="text-xs text-neutral-500">
                    {t(
                      "Use sample 4242 4242 4242 4242, expiry 12/30 and CVV 123. Never enter real card details. Values are not stored or sent.",
                      "नमुना 4242 4242 4242 4242, म्याद 12/30 र CVV 123 प्रयोग गर्नुहोस्। वास्तविक कार्ड विवरण नराख्नुहोस्।",
                    )}
                  </p>
                </div>
              )}
              {error && (
                <p role="alert" className="mt-4 text-sm text-red-700">
                  {error}
                </p>
              )}
              <button onClick={placeOrder} className="clo-btn mt-6 w-full">
                {t("Continue to Demo Payment", "डेमो भुक्तानी जारी राख्नुहोस्")}
              </button>
            </>
          )}
          {paymentState === "loading" && (
            <div className="py-16 text-center">
              <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#b61f32]" />
              <h2 className="mt-5 font-display text-2xl">
                {t("Completing demo payment...", "डेमो भुक्तानी हुँदैछ...")}
              </h2>
            </div>
          )}
        </CheckoutModal>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
  autoComplete = "off",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  inputMode?: "tel" | "numeric";
  autoComplete?: string;
}) {
  return (
    <label className="block text-xs font-bold uppercase">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        autoComplete={autoComplete}
        className="clo-field mt-2 text-sm font-normal normal-case"
      />
    </label>
  );
}
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-neutral-500">{label}</span>
      <span>{value}</span>
    </div>
  );
}
