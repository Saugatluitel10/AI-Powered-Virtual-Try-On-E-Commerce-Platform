"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, Suspense } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getLocalSession } from "@/lib/local-auth";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";

import { StorefrontSkeleton } from "@/components/ui/storefront";

const PUBLIC_PATHS = new Set(["/login", "/signup", "/privacy"]);

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60 * 1000, retry: 1 },
        },
      }),
  );

  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, setAuth } = useAuthStore();

  useEffect(() => {
    setAuth(getLocalSession());
    void useCartStore.persist.rehydrate();
  }, [setAuth]);

  useEffect(() => {
    if (!loading && !user && !PUBLIC_PATHS.has(pathname)) {
      router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
    }
  }, [loading, pathname, router, user]);

  const protectedPathPending = !PUBLIC_PATHS.has(pathname) && (loading || !user);

  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<StorefrontSkeleton />}>
        {protectedPathPending ? <StorefrontSkeleton /> : children}
      </Suspense>
    </QueryClientProvider>
  );
}
