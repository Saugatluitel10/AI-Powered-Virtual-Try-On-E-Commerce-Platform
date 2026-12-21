"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";

const LOCALES = [
  { code: "en", label: "EN", ariaLabel: "English" },
  { code: "ne", label: "ने", ariaLabel: "नेपाली" },
] as const;

export default function LanguageSwitcher() {
  const locale = useLocale();
  const router = useRouter();

  function switchLocale(newLocale: string) {
    if (newLocale === locale) return;
    document.cookie = `locale=${newLocale};path=/;max-age=31536000;samesite=lax`;
    router.refresh();
  }

  return (
    <div
      className="flex items-center gap-1"
      role="group"
      aria-label="Language selection / भाषा चयन"
    >
      {LOCALES.map(({ code, label, ariaLabel }) => (
        <button
          key={code}
          onClick={() => switchLocale(code)}
          className={`text-xs px-2 py-2 transition-colors ${
            locale === code
              ? "text-primary font-bold border-b border-primary"
              : "text-on-surface-variant hover:text-primary"
          }`}
          aria-pressed={locale === code}
          aria-label={ariaLabel}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
