"use client";

import Link from "next/link";
import { PackageCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { paymentLabel, type LocalOrder } from "@/lib/local-orders";
import { localApi } from "@/lib/local-api";
import { useLocalErrorText, useCopy, useProductText, useOrderText } from "@/lib/storefront-i18n";

export default function OrdersPage() {
  const localError = useLocalErrorText();
  const t = useCopy(),
    p = useProductText(),
    status = useOrderText();
  const [orders, setOrders] = useState<LocalOrder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    localApi<{ orders: LocalOrder[] }>("orders")
      .then((data) => setOrders(data.orders))
      .catch((error) => setError(error.message))
      .finally(() => setLoaded(true));
  }, []);
  if (error)
    return (
      <p role="alert" className="clo-wrap py-20">
        {localError(error)}
      </p>
    );
  if (!loaded)
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
        <p className="text-xs font-bold uppercase text-[#b61f32]">
          {t("Stored in your local account", "तपाईंको स्थानीय खातामा सुरक्षित")}
        </p>
        <h1 className="mt-2 font-display text-4xl">{t("Your orders", "तपाईंका अर्डर")}</h1>
        <p className="mt-8 text-sm text-neutral-500">
          {t("Loading your local orders...", "अर्डरहरू लोड हुँदैछ...")}
        </p>
      </div>
    );
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
      <p className="text-xs font-bold uppercase text-[#b61f32]">
        {t("Stored in your local account", "तपाईंको स्थानीय खातामा सुरक्षित")}
      </p>
      <h1 className="mt-2 font-display text-4xl">{t("Your orders", "तपाईंका अर्डर")}</h1>
      {orders.length === 0 ? (
        <div className="mt-10 border border-dashed border-black/30 py-16 text-center">
          <PackageCheck className="mx-auto h-12 w-12 text-neutral-300" />
          <h2 className="mt-4 font-display text-2xl">
            {t("No orders yet", "अहिलेसम्म अर्डर छैन")}
          </h2>
          <Link
            href="/shop"
            className="mt-5 inline-block bg-black px-5 py-3 text-sm font-bold uppercase text-white"
          >
            {t("Start shopping", "किनमेल सुरु गर्नुहोस्")}
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {orders.map((order) => (
            <article key={`${order.id}-${order.createdAt}`} className="clo-panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-bold">{order.id}</p>
                  <p className="mt-1 text-sm text-neutral-500">
                    {p.date(order.createdAt)} · {order.items.length}{" "}
                    {t("item types", "सामानका प्रकार")}
                  </p>
                </div>
                <span className="bg-green-100 px-3 py-1 text-xs font-bold uppercase text-green-800">
                  {status(order.orderStatus)}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap justify-between gap-3 border-t border-black/10 pt-4 text-sm">
                <p>
                  {status(paymentLabel(order.paymentMethod))} · {status(order.paymentStatus)}
                </p>
                <p className="font-bold">{p.price(order.total)}</p>
              </div>
              <Link
                className="clo-btn clo-btn-outline mt-4"
                href={"/checkout/confirmation?id=" + encodeURIComponent(order.id) + "&view=receipt"}
              >
                {t("View order details", "अर्डर विवरण हेर्नुहोस्")}
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
