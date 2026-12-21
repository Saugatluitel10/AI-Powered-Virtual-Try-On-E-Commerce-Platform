"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, CreditCard, Loader2, Smartphone, Truck, X } from "lucide-react";
import { FormEvent, useState } from "react";
import { useCartStore } from "@/store/cartStore";
import { createLocalOrder, type PaymentMethod, paymentLabel } from "@/lib/local-orders";
import { CheckoutModal } from "@/components/ui/checkout-modal";
import { useCopy, useProductText } from "@/lib/storefront-i18n";

const DELIVERY_FEE = 150;
const paymentMethods: { id: PaymentMethod; note: string }[] = [
  { id: "fonepay", note: "Demo mobile payment" },
  { id: "esewa", note: "Demo wallet payment" },
  { id: "khalti", note: "Demo wallet payment" },
  { id: "card", note: "Demo card form" },
  { id: "cod", note: "Pay when your order arrives" },
];

export default function CheckoutPage() {
  const router = useRouter();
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
  const { items, getSubtotal, clearLocal } = useCartStore();
  const [method, setMethod] = useState<PaymentMethod>("fonepay");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [paymentState, setPaymentState] = useState<"ready" | "loading" | "success">("ready");
  const [error, setError] = useState("");
  const [customer, setCustomer] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "Kathmandu",
  });
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const subtotal = getSubtotal();
  const deliveryFee = items.length ? DELIVERY_FEE : 0;
  const total = subtotal + deliveryFee;

  function validate() {
    if (
      !customer.fullName.trim() ||
      !/^9\d{9}$/.test(customer.phone) ||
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

  function placeOrder() {
    if (!items.length) return;
    if (
      method === "card" &&
      (!card.name.trim() ||
        card.number.replace(/\s/g, "").length < 12 ||
        !/^\d{2}\/\d{2}$/.test(card.expiry) ||
        !/^\d{3,4}$/.test(card.cvv))
    ) {
      setError(
        t(
          "Enter valid demo card details. They are checked only in this browser and are never stored.",
          "मान्य डेमो कार्ड विवरण राख्नुहोस्। विवरण सुरक्षित हुँदैन।",
        ),
      );
      return;
    }
    setError("");
    setPaymentState("loading");
    window.setTimeout(() => {
      setPaymentState("success");
      window.setTimeout(() => {
        const transactionId = `DEMO-${method.toUpperCase()}-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
        createLocalOrder({
          customer,
          items: [...items],
          subtotal,
          deliveryFee,
          total,
          paymentMethod: method,
          paymentStatus: "Demo paid",
          transactionId,
        });
        clearLocal();
        router.push("/checkout/confirmation");
      }, 900);
    }, 1200);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!validate() || !items.length) return;
    if (method === "cod") {
      createLocalOrder({
        customer,
        items: [...items],
        subtotal,
        deliveryFee,
        total,
        paymentMethod: method,
        paymentStatus: "Payment on delivery",
      });
      clearLocal();
      router.push("/checkout/confirmation");
      return;
    }
    setPaymentState("ready");
    setPaymentOpen(true);
  }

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
                value={customer.fullName}
                onChange={(value) => setCustomer({ ...customer, fullName: value })}
              />
              <Field
                label={t("Phone", "फोन")}
                value={customer.phone}
                onChange={(value) => setCustomer({ ...customer, phone: value })}
                placeholder="98XXXXXXXX"
              />
              <div className="sm:col-span-2">
                <Field
                  label={t("Street address", "ठेगाना")}
                  value={customer.address}
                  onChange={(value) => setCustomer({ ...customer, address: value })}
                />
              </div>
              <Field
                label={t("City", "सहर")}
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
          {error && (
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
          label={t("Demo Payment", "Demo payment")}
          onClose={() => setPaymentOpen(false)}
          locked={paymentState !== "ready"}
        >
          <button
            disabled={paymentState !== "ready"}
            onClick={() => setPaymentOpen(false)}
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
                    />
                  </div>
                  <p className="text-xs text-neutral-500">
                    {t(
                      "Card values are not stored or sent anywhere.",
                      "कार्ड विवरण सुरक्षित वा पठाइँदैन।",
                    )}
                  </p>
                </div>
              )}
              {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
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
          {paymentState === "success" && (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
              <h2 className="mt-5 font-display text-3xl">
                {t("Payment Successful", "भुक्तानी सफल भयो")}
              </h2>
              <p className="mt-2 text-sm text-neutral-500">
                {t(
                  "Demo payment only. No real transaction was processed.",
                  "डेमो भुक्तानी मात्र। वास्तविक कारोबार भएको छैन।",
                )}
              </p>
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
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block text-xs font-bold uppercase">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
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
