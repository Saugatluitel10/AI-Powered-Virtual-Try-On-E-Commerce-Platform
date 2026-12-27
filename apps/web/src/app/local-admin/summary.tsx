"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { localApi } from "@/lib/local-api";
import { useCopy, useLocalErrorText } from "@/lib/storefront-i18n";

interface Summary {
  customers: number;
  products: number;
  orders: number;
  stock: number;
}
export default function AdminSummary() {
  const role = useAuthStore((s) => s.user?.role);
  const t = useCopy();
  const localError = useLocalErrorText();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (role !== "ADMIN") return;
    let live = true;
    localApi<Summary>("admin/summary")
      .then((data) => {
        if (live) setSummary(data);
      })
      .catch((error) => {
        if (live) setError(error.message);
      });
    return () => {
      live = false;
    };
  }, [role, retry]);
  // Never display an administrator snapshot from a previous session or cached route.
  if (role !== "ADMIN")
    return (
      <div className="clo-wrap py-20">
        <h1 className="font-display text-4xl">
          {t("Administrator access required", "प्रशासक पहुँच आवश्यक छ")}
        </h1>
        <Link href="/profile" className="clo-btn mt-5">
          {t("Back to profile", "प्रोफाइलमा फर्कनुहोस्")}
        </Link>
      </div>
    );
  return (
    <div className="clo-wrap py-12">
      <h1 className="font-display text-5xl">
        {t("Local admin overview", "स्थानीय प्रशासक विवरण")}
      </h1>
      {error ? (
        <div className="mt-6">
          <p role="alert">{localError(error)}</p>
          <button
            className="clo-btn mt-4"
            onClick={() => {
              setError("");
              setRetry((v) => v + 1);
            }}
          >
            {t("Retry", "फेरि प्रयास गर्नुहोस्")}
          </button>
        </div>
      ) : !summary ? (
        <p role="status" className="mt-6">
          {t("Loading local summary...", "स्थानीय विवरण लोड हुँदैछ...")}
        </p>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [t("Customers", "ग्राहक"), summary.customers],
            [t("Products", "उत्पादन"), summary.products],
            [t("Orders", "अर्डर"), summary.orders],
            [t("Stock units", "स्टक"), summary.stock],
          ].map(([label, value]) => (
            <div key={label} className="clo-panel p-6">
              <p>{label}</p>
              <p className="mt-2 font-display text-4xl">{value}</p>
            </div>
          ))}
        </div>
      )}
      <p className="mt-6 text-sm">
        {t(
          "Read-only Phase 3 overview. Full administration is planned for Phase 7.",
          "चरण ३ को अवलोकन। पूर्ण प्रशासन चरण ७ मा हुनेछ।",
        )}
      </p>
    </div>
  );
}
