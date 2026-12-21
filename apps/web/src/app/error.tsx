"use client";
import { EmptyState } from "@/components/ui/storefront";
import { useCopy } from "@/lib/storefront-i18n";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useCopy();
  return (
    <div className="clo-wrap py-14">
      <EmptyState
        title={t("Something went wrong", "केही गलत भयो")}
        detail={t("Please try again.", "फेरि प्रयास गर्नुहोस्।")}
        action={t("Try again", "फेरि प्रयास गर्नुहोस्")}
        onClick={reset}
      />
    </div>
  );
}
