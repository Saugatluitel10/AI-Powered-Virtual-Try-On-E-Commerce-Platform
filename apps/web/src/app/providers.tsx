"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, useEffect, Suspense, Fragment } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { StorefrontSkeleton } from "@/components/ui/storefront";
import { CatalogueContext } from "@/lib/catalogue-context";
import { localApi, AUTH_CHANGED, CART_CHANGED, CATALOGUE_CHANGED } from "@/lib/local-api";
import { useCopy } from "@/lib/storefront-i18n";
import type { LocalUser } from "@/lib/local-auth";
import type { Product } from "@/types/product";
const PUBLIC_PATHS = new Set(["/login", "/signup", "/privacy"]);

export default function Providers({ children }: { children: React.ReactNode }) {
  const t = useCopy();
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
    let live = true;
    let catalogueRequest = 0;
    const refreshCatalogue = async () => {
      const sequence = ++catalogueRequest;
      try {
        const { products } = await localApi<{ products: Product[] }>("products");
        if (live && !invalidated && sequence === catalogueRequest) setCatalogue(products);
      } catch {
        /* keep last known catalogue; checkout still validates server stock */
      }
    };
    const refreshCart = () => {
      const auth = useAuthStore.getState();
      // Preserve the reviewed quote while checkout is open. The API rejects stale quotes.
      if (!invalidated && !auth.loading && auth.user && window.location.pathname !== "/checkout")
        void useCartStore.getState().fetchCart(auth.user.id);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_CHANGED) invalidate();
      if (event.key === CART_CHANGED) refreshCart();
      if (event.key === CATALOGUE_CHANGED) void refreshCatalogue();
    };
    const onCatalogueChange = () => void refreshCatalogue();
    const checkSession = async () => {
      if (
        checking ||
        invalidated ||
        useAuthStore.getState().loading ||
        document.visibilityState !== "visible"
      )
        return;
      checking = true;
      const previousId = useAuthStore.getState().user?.id;
      try {
        const { user: current } = await localApi<{ user: LocalUser | null }>("auth/session");
        if (
          !live ||
          useAuthStore.getState().loading ||
          previousId !== useAuthStore.getState().user?.id
        )
          return;
        if (current?.id !== previousId) invalidate();
        else {
          refreshCart();
          void refreshCatalogue();
        }
      } catch {
        /* offline: private API requests still require a valid session */
      } finally {
        checking = false;
      }
    };
    window.addEventListener(AUTH_CHANGED, invalidate);
    window.addEventListener(CATALOGUE_CHANGED, onCatalogueChange);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", checkSession);
    window.addEventListener("pageshow", checkSession);
    document.addEventListener("visibilitychange", checkSession);
    return () => {
      live = false;
      window.removeEventListener(AUTH_CHANGED, invalidate);
      window.removeEventListener(CATALOGUE_CHANGED, onCatalogueChange);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", checkSession);
      window.removeEventListener("pageshow", checkSession);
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
              <p role="alert">
                {t(error, "स्थानीय डाटाबेस उपलब्ध छैन। pnpm db:setup चलाएर पुनः लोड गर्नुहोस्।")}
              </p>
              <button className="clo-btn mt-4" onClick={() => window.location.reload()}>
                {t("Retry", "फेरि प्रयास गर्नुहोस्")}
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
