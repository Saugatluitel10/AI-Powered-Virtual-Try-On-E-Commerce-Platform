"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, Suspense } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { StorefrontSkeleton } from "@/components/ui/storefront";
import { CatalogueContext } from "@/lib/catalogue-context";
import { localApi } from "@/lib/local-api";
import type { LocalUser } from "@/lib/local-auth";
import type { Product } from "@/types/product";
const PUBLIC_PATHS = new Set(["/login", "/signup", "/privacy"]);

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } }),
  );
  const [catalogue, setCatalogue] = useState<Product[] | null>(null);
  const [error, setError] = useState("");
  const pathname = usePathname(),
    router = useRouter();
  const { user, loading, setAuth } = useAuthStore();
  useEffect(() => {
    let live = true;
    // Phase 2 browser-wide data is not read or imported into any new account.
    Promise.all([
      localApi<{ user: LocalUser | null }>("auth/session"),
      localApi<{ products: Product[] }>("products"),
    ])
      .then(async ([session, products]) => {
        if (!live) return;
        useCartStore.getState().reset();
        if (session.user) await useCartStore.getState().fetchCart();
        if (live) {
          setCatalogue(products.products);
          setAuth(session.user);
        }
      })
      .catch(() => {
        if (live) {
          setError("Local database unavailable. Run pnpm db:setup and reload.");
          setAuth(null);
        }
      });
    return () => {
      live = false;
    };
  }, [setAuth]);
  useEffect(() => {
    if (!loading && !error && !user && !PUBLIC_PATHS.has(pathname))
      router.replace("/login?next=" + encodeURIComponent(pathname + window.location.search));
  }, [loading, error, pathname, router, user]);
  const pending = !catalogue || loading || (!PUBLIC_PATHS.has(pathname) && !user);
  return (
    <QueryClientProvider client={queryClient}>
      <CatalogueContext.Provider value={catalogue ?? []}>
        <Suspense fallback={<StorefrontSkeleton />}>
          {error ? (
            <div className="clo-wrap py-20">
              <p role="alert">{error}</p>
              <button className="clo-btn mt-4" onClick={() => window.location.reload()}>
                Retry
              </button>
            </div>
          ) : pending ? (
            <StorefrontSkeleton />
          ) : (
            children
          )}
        </Suspense>
      </CatalogueContext.Provider>
    </QueryClientProvider>
  );
}
