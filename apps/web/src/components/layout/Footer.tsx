"use client";
import Link from "next/link";
import { useCopy } from "@/lib/storefront-i18n";
import { COLLECTIONS } from "@/data/collections";
export default function Footer() {
  const t = useCopy();
  return (
    <footer className="mt-12 bg-[#26231e] text-[#fbf7ef]">
      <div className="dhaka-border" />
      <div className="clo-wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <Link href="/" className="font-display text-4xl font-bold tracking-tight">
            prashna<span className="text-[#dc838e]">.clo</span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#d4c7b7]">
            {t(
              "An independent academic fashion experience inspired by the colours, culture and craft of Nepal.",
              "नेपालको रङ, संस्कृति र सीपबाट प्रेरित स्वतन्त्र शैक्षिक फेसन अनुभव।",
            )}
          </p>
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl text-[#ddbd90]">
            {t("Collections", "संग्रहहरू")}
          </h2>
          {COLLECTIONS.map((c) => (
            <Link
              key={c.id}
              href={"/shop?collection=" + c.id}
              className="block py-1.5 text-sm hover:underline"
            >
              {t(c.name, c.nameNe)}
            </Link>
          ))}
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl text-[#ddbd90]">{t("Explore", "खोज्नुहोस्")}</h2>
          {[
            { href: "/shop", label: t("Shop all", "सबै पहिरन") },
            { href: "/try-on", label: t("Virtual fitting room", "भर्चुअल फिटिङ रुम") },
            { href: "/stylist", label: t("Style Match", "स्टाइल म्याच") },
            { href: "/orders", label: t("Your orders", "तपाईंका अर्डर") },
            { href: "/privacy", label: t("Privacy", "गोपनीयता") },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="block py-1.5 text-sm hover:underline">
              {l.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="clo-wrap flex flex-wrap justify-between gap-2 py-5 text-xs text-[#d4c7b7]">
          <span>© {new Date().getFullYear()} prashna.clo</span>
          <span>
            {t("Academic demo · No real payments", "शैक्षिक डेमो · वास्तविक भुक्तानी छैन")}
          </span>
        </div>
      </div>
    </footer>
  );
}
