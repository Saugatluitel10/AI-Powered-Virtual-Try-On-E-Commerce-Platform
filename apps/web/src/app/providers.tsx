"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, Suspense, Fragment } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { StorefrontSkeleton } from "@/components/ui/storefront";
import { CatalogueContext } from "@/lib/catalogue-context";
import { localApi, AUTH_CHANGED } from "@/lib/local-api";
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
        if (session.user) await useCartStore.getState().fetchCart(session.user.id);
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
  useEffect(() => {
    let checking = false;
    let invalidated = false;
    const invalidate = () => {
      if (invalidated) return;
      invalidated = true;
      useCartStore.getState().reset();
      useAuthStore.getState().setLoading(true);
      queryClient.clear();
      window.location.reload();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_CHANGED) invalidate();
    };
    const checkSession = async () => {
      if (
        checking ||
        invalidated ||
        useAuthStore.getState().loading ||
        document.visibilityState !== "visible"
      )
        return;
      checking = true;
      try {
        const { user: current } = await localApi<{ user: LocalUser | null }>("auth/session");
        if (current?.id !== useAuthStore.getState().user?.id) invalidate();
      } catch {
        /* offline: private API requests still require a valid session */
      } finally {
        checking = false;
      }
    };
    window.addEventListener(AUTH_CHANGED, invalidate);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", checkSession);
    document.addEventListener("visibilitychange", checkSession);
    return () => {
      window.removeEventListener(AUTH_CHANGED, invalidate);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", checkSession);
      document.removeEventListener("visibilitychange", checkSession);
    };
  }, [queryClient]);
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
            <Fragment key={user?.id ?? "anonymous"}>{children}</Fragment>
          )}
        </Suspense>
      </CatalogueContext.Provider>
    </QueryClientProvider>
  );
}
