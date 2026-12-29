"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { paymentLabel, type LocalOrder } from "@/lib/local-orders";
import { localApi } from "@/lib/local-api";
import { useLocalErrorText, useCopy, useProductText, useOrderText } from "@/lib/storefront-i18n";

export default function ConfirmationPage() {
  const params = useSearchParams();
  const orderId = params.get("id");
  const receipt = params.get("view") === "receipt";
  return <OrderConfirmation key={orderId ?? ""} orderId={orderId} receipt={receipt} />;
}
function OrderConfirmation({ orderId, receipt }: { orderId: string | null; receipt: boolean }) {
  const localError = useLocalErrorText();
  const t = useCopy(),
    p = useProductText(),
    status = useOrderText();
  const [order, setOrder] = useState<LocalOrder | null>(null);
  const [loaded, setLoaded] = useState(!orderId);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    if (!orderId) return;
    localApi<{ order: LocalOrder }>("orders?id=" + encodeURIComponent(orderId))
      .then((data) => {
        if (live) setOrder(data.order);
      })
      .catch((error) => {
        if (live) setError(error.message);
      })
      .finally(() => {
        if (live) setLoaded(true);
      });
    return () => {
      live = false;
    };
  }, [orderId]);
  if (error)
    return (
      <p role="alert" className="clo-wrap py-20">
        {localError(error)}
      </p>
    );
  if (!loaded)
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <p className="text-sm text-neutral-500">
          {t("Loading your local order...", "तपाईंको अर्डर लोड हुँदैछ...")}
        </p>
      </div>
    );
  if (!order)
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-4xl">{t("No order selected", "अर्डर छानिएको छैन")}</h1>
        <Link href="/shop" className="mt-6 inline-block bg-black px-5 py-3 text-white">
          {t("Continue shopping", "किनमेल जारी राख्नुहोस्")}
        </Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-green-600" />
        <p className="mt-4 text-xs font-bold uppercase text-green-700">
          {t("Order confirmed", "अर्डर पुष्टि भयो")}
        </p>
        <h1 className="mt-2 font-display text-4xl">
          {receipt
            ? t("Order details", "अर्डर विवरण")
            : t("Thank you for your order.", "तपाईंको अर्डरको लागि धन्यवाद।")}
        </h1>
        <p className="mt-3 text-neutral-500">
          {order.id} · {p.date(order.createdAt)}
        </p>
      </div>
      <div className="clo-panel mt-10 p-5 sm:p-8">
        <h2 className="font-display text-2xl">{t("Order summary", "अर्डर सारांश")}</h2>
        <div className="mt-5 space-y-4">
          {order.items.map((item) => (
            <div
              key={`${item.productId}-${item.size}`}
              className="flex items-center gap-4 border-b border-black/10 pb-4"
            >
              {item.productImage && (
                <div className="relative h-20 w-16 overflow-hidden">
                  <Image
                    src={item.productImage}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </div>
              )}
              <div className="flex-1">
                <p className="font-semibold">{p.itemName(item.productId, item.productName)}</p>
                <p className="text-sm text-neutral-500">
                  {t("Size", "साइज")} {p.value(item.size)} · {t("Quantity", "मात्रा")}{" "}
                  {item.quantity}
                </p>
              </div>
              <p className="font-bold">{p.price(item.unitPrice * item.quantity)}</p>
            </div>
          ))}
        </div>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <Info label={t("Subtotal", "उपकुल")} value={p.price(order.subtotal)} />
          <Info label={t("Delivery fee", "डेलिभरी शुल्क")} value={p.price(order.deliveryFee)} />
          <Info label={t("Total", "कुल")} value={p.price(order.total)} />
          <Info
            label={t("Payment Method", "भुक्तानी विधि")}
            value={status(paymentLabel(order.paymentMethod))}
          />
          <Info
            label={t("Payment Status", "भुक्तानी स्थिति")}
            value={status(order.paymentStatus)}
          />
          <Info label={t("Order Status", "अर्डर स्थिति")} value={status(order.orderStatus)} />
          {order.transactionId && (
            <Info label={t("Transaction ID", "कारोबार आईडी")} value={order.transactionId} />
          )}
        </dl>
        {order.transactionId && (
          <p className="mt-6 border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
            {t(
              "Demo payment only. No real transaction was processed.",
              "डेमो भुक्तानी मात्र। वास्तविक कारोबार भएको छैन।",
            )}
          </p>
        )}
      </div>
      <div className="clo-panel mt-6 p-5 sm:p-8">
        <h2 className="font-display text-2xl">
          {t("Delivery details (demo)", "डेलिभरी विवरण (डेमो)")}
        </h2>
        <p className="mt-3">{order.customer.fullName}</p>
        <p>
          {order.customer.address}, {order.customer.city}
        </p>
        <p>{order.customer.phone}</p>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/orders" className="clo-btn clo-btn-outline">
          {t("Your orders", "तपाईंका अर्डर")}
        </Link>
        <Link href="/shop" className="clo-btn">
          {t("Continue shopping", "किनमेल जारी राख्नुहोस्")}
        </Link>
      </div>
    </div>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-neutral-500">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );
}
