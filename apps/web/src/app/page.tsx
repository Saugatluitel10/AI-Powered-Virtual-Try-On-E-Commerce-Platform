"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Camera, ShieldCheck, ShoppingBag } from "lucide-react";
import ProductCard from "@/components/catalog/ProductCard";
import { useCatalogue } from "@/lib/catalogue-context";
import { COLLECTIONS } from "@/data/collections";
import { useCopy } from "@/lib/storefront-i18n";

export default function Home() {
  const catalogue = useCatalogue();
  const t = useCopy();
  return (
    <>
      <section className="clo-wrap grid min-h-[580px] gap-0 py-5 lg:grid-cols-[.88fr_1.12fr] lg:py-8">
        <div className="relative flex flex-col justify-center bg-[#ede3d3] px-6 py-14 sm:px-12 lg:px-16">
          <div className="absolute inset-x-0 top-0 dhaka-border" />
          <p className="clo-kicker">{t("The Nepal edit", "नेपालको विशेष संग्रह")}</p>
          <h1 className="mt-5 font-display text-[clamp(3.3rem,6vw,6rem)] leading-[1.02] tracking-tight">
            {t("Rooted in Nepal.", "नेपालको माटोमा।")}
            <br />
            <span className="italic text-[#9d1833]">{t("Made for you.", "तपाईंका लागि।")}</span>
          </h1>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-neutral-700">
            {t(
              "From the courtyards of Kathmandu to the celebrations that bring us together. Discover fashion with a story.",
              "काठमाडौंका चोकदेखि हामीलाई जोड्ने चाडपर्वसम्म। आफ्नै कथा भएको पहिरन खोज्नुहोस्।",
            )}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop" className="clo-btn">
              {t("Shop the collection", "संग्रह हेर्नुहोस्")} <ArrowRight size={17} />
            </Link>
            <Link href="/shop?collection=traditional" className="clo-btn clo-btn-outline">
              {t("Traditional wear", "परम्परागत पहिरन")}
            </Link>
          </div>
          <Link
            href="/try-on"
            className="mt-5 inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#9d1833] underline underline-offset-4"
          >
            {t("Open virtual fitting room", "भर्चुअल फिटिङ रुम खोल्नुहोस्")}{" "}
            <ArrowRight size={16} />
          </Link>
        </div>
        <div className="relative min-h-[370px] overflow-hidden bg-[#ad8c71] lg:min-h-[580px]">
          <Image
            src="/editorial/nepal-campaign.jpg"
            alt={t(
              "Nepali models wearing contemporary traditional clothing in a Newari courtyard",
              "नेवारी चोकमा परम्परागत नेपाली पहिरन लगाएका मोडलहरू",
            )}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 55vw"
            className="object-cover object-center"
          />
        </div>
      </section>
      <section className="clo-wrap py-12 sm:py-20" id="collections">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="clo-kicker">{t("Discover Nepal", "नेपाल चिनौं")}</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl">
              {t("Shop by collection", "संग्रह अनुसार किनमेल")}
            </h2>
          </div>
          <Link className="flex items-center gap-2 text-sm font-bold text-[#9d1833]" href="/shop">
            {t("View all pieces", "सबै पहिरन हेर्नुहोस्")} <ArrowRight size={16} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-5">
          {COLLECTIONS.map((c) => (
            <Link
              key={c.id}
              href={"/shop?collection=" + c.id}
              className="group relative flex min-h-[250px] flex-col justify-end overflow-hidden bg-[#4a312b] p-4 text-white sm:min-h-[330px]"
            >
              <Image
                src={c.image}
                alt=""
                fill
                sizes="(max-width: 1024px) 50vw, 20vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              <div className="relative">
                <h3 className="font-display text-2xl leading-tight">{t(c.name, c.nameNe)}</h3>
                <p className="mt-2 hidden text-xs text-white/90 sm:block">
                  {t(c.description, c.descriptionNe)}
                </p>
                <ArrowUpRight className="mt-3" size={18} />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="border-y border-[#ded4c5] bg-[#fffdf7]">
        <div className="clo-wrap py-14 sm:py-20">
          <div className="mb-7 flex items-end justify-between gap-4">
            <div>
              <p className="clo-kicker">{t("Heritage, reimagined", "सम्पदाको नयाँ रूप")}</p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl">
                {t("The festive edit", "चाडपर्वको संग्रह")}
              </h2>
            </div>
            <Link
              href="/shop?collection=dashain-tihar"
              className="text-sm font-bold text-[#9d1833] underline"
            >
              {t("Explore more", "थप हेर्नुहोस्")}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {catalogue.slice(30).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>
      <section className="clo-wrap py-16 sm:py-20">
        <div className="grid gap-8 bg-[#26231e] p-8 text-[#fbf7ef] sm:p-12 md:grid-cols-[1.2fr_1fr]">
          <div>
            <Camera size={30} className="text-[#d4ae78]" />
            <h2 className="mt-4 font-display text-4xl">
              {t("Try Nepal-inspired fashion.", "नेपालबाट प्रेरित पहिरन लगाएर हेर्नुहोस्।")}
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#e0d5c6]">
              {t(
                "Preview supported garments with AI-assisted 2D pose alignment. Use Style Match separately for colour-based outfit suggestions. Your original photo stays in your browser.",
                "एआईको सहायताले मिलाइएको 2D पहिरन हेर्नुहोस्। रङमा आधारित सुझावका लागि स्टाइल म्याच प्रयोग गर्नुहोस्। मूल फोटो ब्राउजरमै रहन्छ।",
              )}
            </p>
            <Link href="/try-on" className="clo-btn mt-6">
              {t("Open fitting room", "फिटिङ रुम खोल्नुहोस्")} <ArrowRight size={17} />
            </Link>
            <Link
              href="/stylist"
              className="ml-0 mt-4 block text-sm underline sm:ml-4 sm:inline-block"
            >
              {t("Try Style Match", "स्टाइल म्याच प्रयोग गर्नुहोस्")} <ArrowRight size={17} />
            </Link>
          </div>
          <div className="space-y-6 self-center border-t border-white/20 pt-6 md:border-l md:border-t-0 md:pl-8 md:pt-0">
            <div className="flex gap-4">
              <ShoppingBag className="shrink-0 text-[#d4ae78]" />
              <p>
                {t(
                  "Shop in Nepali rupees with a local catalogue.",
                  "स्थानीय संग्रहमा नेपाली रुपैयाँमा किनमेल।",
                )}
              </p>
            </div>
            <div className="flex gap-4">
              <ShieldCheck className="shrink-0 text-[#d4ae78]" />
              <p>
                {t(
                  "Simulated payments only — no money is processed.",
                  "डेमो भुक्तानी मात्र — वास्तविक पैसा काटिँदैन।",
                )}
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
