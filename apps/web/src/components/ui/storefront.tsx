"use client";
import { ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCopy } from "@/lib/storefront-i18n";
export function EmptyState({
  title,
  detail,
  action,
  href,
  onClick,
}: {
  title: string;
  detail?: string;
  action: string;
  href?: string;
  onClick?: () => void;
}) {
  return (
    <div className="clo-panel px-5 py-16 text-center">
      <ShoppingBag
        aria-hidden="true"
        className="mx-auto mb-5 h-9 w-9 text-[#9b7949]"
        strokeWidth={1.3}
      />
      <h2 className="font-display text-3xl">{title}</h2>
      {detail && <p className="mt-3 text-sm text-neutral-600">{detail}</p>}
      {href ? (
        <Link href={href} className="clo-btn mt-6">
          {action}
        </Link>
      ) : (
        <button onClick={onClick} className="clo-btn mt-6">
          {action}
        </button>
      )}
    </div>
  );
}
export function StorefrontSkeleton() {
  const t = useCopy();
  return (
    <div role="status" aria-label={t("Loading", "लोड हुँदैछ")} className="clo-wrap py-12">
      <div className="clo-skeleton h-10 w-1/2 max-w-sm" />
      <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i}>
            <div className="clo-skeleton aspect-[3/4]" />
            <div className="clo-skeleton mt-3 h-4 w-3/4" />
            <div className="clo-skeleton mt-2 h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
