"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import ProductCard from "@/components/catalog/ProductCard";
import { EmptyState } from "@/components/ui/storefront";
import { useCatalogue } from "@/lib/catalogue-context";
import { COLLECTIONS } from "@/data/collections";
import { filterAndSortProducts, type CatalogSort } from "@/lib/catalog";
import { useCopy, useProductText } from "@/lib/storefront-i18n";
const unique = (values: (string | null)[]) =>
  Array.from(new Set(values.filter((v): v is string => !!v))).sort();
export default function ShopPage() {
  const catalogue = useCatalogue();
  const categories = unique(catalogue.map((p) => p.garmentType)),
    colors = unique(catalogue.map((p) => p.color)),
    styles = unique(catalogue.map((p) => p.style));
  const sizes = unique(catalogue.flatMap((p) => p.sizes));

  const t = useCopy(),
    p = useProductText(),
    params = useSearchParams(),
    router = useRouter();
  const collection = COLLECTIONS.find((c) => c.id === params.get("collection"));
  const [query, setQuery] = useState(""),
    [category, setCategory] = useState(""),
    [gender, setGender] = useState(""),
    [color, setColor] = useState(""),
    [size, setSize] = useState(""),
    [style, setStyle] = useState(""),
    [maxPrice, setMaxPrice] = useState("15000"),
    [sort, setSort] = useState<CatalogSort>("featured"),
    [filtersOpen, setFiltersOpen] = useState(false);
  const reset = () => {
    setQuery("");
    setCategory("");
    setGender("");
    setColor("");
    setSize("");
    setStyle("");
    setMaxPrice("15000");
    setSort("featured");
    router.replace("/shop");
  };
  const products = useMemo(
    () =>
      filterAndSortProducts(
        catalogue,
        {
          query,
          category,
          gender,
          color,
          size,
          style,
          maxPrice: Number(maxPrice),
          collection: collection?.id,
        },
        sort,
      ),
    [catalogue, query, category, gender, color, size, style, maxPrice, collection, sort],
  );
  const active =
    [query, category, gender, color, size, style].filter(Boolean).length +
    (maxPrice !== "15000" ? 1 : 0);
  const controls = (
    <div className="space-y-4">
      {[
        { label: t("Category", "श्रेणी"), value: category, set: setCategory, options: categories },
        {
          label: t("Gender", "लिङ्ग"),
          value: gender,
          set: setGender,
          options: ["mens", "womens", "unisex"],
        },
        { label: t("Colour", "रङ"), value: color, set: setColor, options: colors },
        { label: t("Size", "साइज"), value: size, set: setSize, options: sizes },
        { label: t("Style", "शैली"), value: style, set: setStyle, options: styles },
      ].map((f) => (
        <label key={f.label} className="block text-sm font-medium">
          {f.label}
          <select
            value={f.value}
            onChange={(e) => f.set(e.target.value)}
            className="clo-field mt-2 capitalize"
          >
            <option value="">{t("All", "सबै")}</option>
            {f.options.map((o) => (
              <option key={o} value={o}>
                {p.value(o)}
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className="block text-sm font-medium">
        {t("Maximum price", "अधिकतम मूल्य")}: {p.price(Number(maxPrice))}
        <input
          type="range"
          min="1000"
          max="15000"
          step="500"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          className="mt-3 w-full accent-[#9d1833]"
        />
      </label>
      <button onClick={reset} className="clo-btn clo-btn-outline w-full">
        {t("Reset filters", "फिल्टर हटाउनुहोस्")}
      </button>
    </div>
  );
  return (
    <div className="clo-wrap py-9 sm:py-14">
      <div className="border-b border-[#ded4c5] pb-8">
        <p className="clo-kicker">{t("The collection", "संग्रह")}</p>
        <h1 className="mt-2 font-display text-4xl sm:text-6xl">
          {collection
            ? t(collection.name, collection.nameNe)
            : t("Discover your next favourite.", "तपाईंको अर्को मनपर्ने पहिरन खोज्नुहोस्।")}
        </h1>
        <p className="mt-3 text-sm text-neutral-600">
          {collection
            ? t(collection.description, collection.descriptionNe)
            : t(
                "Everyday essentials, traditional pieces and occasion wear.",
                "दैनिक, परम्परागत र विशेष अवसरका पहिरन।",
              )}
        </p>
        <nav aria-label={t("Collections", "संग्रहहरू")} className="mt-6 flex flex-wrap gap-2">
          {[{ id: "", name: "All pieces", nameNe: "सबै पहिरन" }, ...COLLECTIONS].map((c) => (
            <Link
              href={c.id ? "/shop?collection=" + c.id : "/shop"}
              key={c.id}
              aria-current={(collection?.id ?? "") === c.id ? "page" : undefined}
              className={
                "border px-3 py-2 text-xs font-semibold sm:text-sm " +
                ((collection?.id ?? "") === c.id
                  ? "border-[#9d1833] bg-[#9d1833] text-white"
                  : "border-[#ded4c5] bg-[#fffdf7] hover:border-[#9d1833]")
              }
            >
              {t(c.name, c.nameNe)}
            </Link>
          ))}
        </nav>
      </div>
      <div className="mt-7 grid gap-3 sm:grid-cols-[1fr_220px]">
        <label className="relative">
          <span className="sr-only">{t("Search clothing", "लुगा खोज्नुहोस्")}</span>
          <Search size={19} className="absolute left-3 top-3.5 text-[#806038]" />
          <input
            id="search"
            className="clo-field pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("Search clothing", "लुगा खोज्नुहोस्")}
          />
        </label>
        <label>
          <span className="sr-only">{t("Sort products", "क्रम मिलाउनुहोस्")}</span>
          <select
            className="clo-field"
            value={sort}
            onChange={(e) => setSort(e.target.value as CatalogSort)}
          >
            <option value="featured">{t("Featured", "विशेष")}</option>
            <option value="price-asc">{t("Price: low to high", "मूल्य: कमदेखि बढी")}</option>
            <option value="price-desc">{t("Price: high to low", "मूल्य: बढी देखि कम")}</option>
            <option value="name-asc">{t("Name: A to Z", "नाम: A देखि Z")}</option>
          </select>
        </label>
      </div>
      <div className="my-6 flex items-center justify-between">
        <p role="status" className="text-sm text-neutral-600">
          {products.length}{" "}
          {products.length === 1 ? t("product", "उत्पादन") : t("products", "उत्पादनहरू")}
        </p>
        <button
          onClick={() => setFiltersOpen(!filtersOpen)}
          aria-expanded={filtersOpen}
          aria-controls="mobile-filters"
          className="clo-btn clo-btn-outline lg:hidden"
        >
          <SlidersHorizontal size={17} />
          {t("Filters", "फिल्टर")} {active > 0 && "(" + active + ")"}
        </button>
      </div>
      {filtersOpen && (
        <div id="mobile-filters" className="clo-panel mb-6 p-5 lg:hidden">
          <div className="mb-3 flex justify-between">
            <h2 className="font-display text-xl">{t("Filters", "फिल्टर")}</h2>
            <button
              onClick={() => setFiltersOpen(false)}
              aria-label={t("Close filters", "फिल्टर बन्द गर्नुहोस्")}
            >
              <X />
            </button>
          </div>
          {controls}
        </div>
      )}
      <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <h2 className="mb-4 font-display text-2xl">{t("Refine", "फिल्टर गर्नुहोस्")}</h2>
          {controls}
        </aside>
        <div>
          {products.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 xl:grid-cols-3">
              {products.map((product, index) => (
                <ProductCard key={product.id} product={product} priority={index < 2} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={t("No pieces match those filters", "कुनै पहिरन भेटिएन")}
              detail={t(
                "Clear one or more filters and try again.",
                "फिल्टर हटाएर फेरि खोज्नुहोस्।",
              )}
              action={t("Clear filters", "फिल्टर हटाउनुहोस्")}
              onClick={reset}
            />
          )}
        </div>
      </div>
    </div>
  );
}
