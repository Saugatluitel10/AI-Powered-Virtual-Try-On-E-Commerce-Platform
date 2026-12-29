"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { useAuth } from "@/hooks/useAuth";
import CartDrawer from "@/components/cart/CartDrawer";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useCopy } from "@/lib/storefront-i18n";
import { COLLECTIONS } from "@/data/collections";

export default function Navbar() {
  const t = useCopy(),
    pathname = usePathname(),
    router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false),
    [cartOpen, setCartOpen] = useState(false),
    [mounted, setMounted] = useState(false);
  const user = useAuthStore((s) => s.user),
    count = useCartStore((s) => s.getItemCount());
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  async function logout() {
    setSigningOut(true);
    setSignOutError(false);
    try {
      await signOut();
      setMenuOpen(false);
      router.push("/login");
    } catch {
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  }
  const visibleCount = mounted ? count : 0;
  useEffect(() => setMounted(true), []);
  const links = [
    { href: "/shop", label: t("Shop", "किनमेल") },
    { href: "/#collections", label: t("Collections", "संग्रहहरू") },
    { href: "/stylist", label: t("Style Match", "स्टाइल म्याच") },
    { href: "/try-on", label: t("Fitting room", "फिटिङ रुम") },
  ];
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#ded4c5] bg-[#fbf7ef]/98">
        <div className="bg-[#9d1833] py-1.5 text-center text-[11px] text-white">
          {t(
            "Nepali fashion · Prices in NPR · Demo store",
            "नेपाली फेसन · नेपाली रुपैयाँमा मूल्य · डेमो पसल",
          )}
        </div>
        <div className="clo-wrap flex h-[76px] items-center justify-between gap-1 sm:gap-5">
          <Link
            href="/"
            className="shrink-0 font-display text-[27px] font-bold tracking-[-.06em] sm:text-[34px]"
            aria-label="prashna.clo home"
          >
            prashna<span className="text-[#9d1833]">.clo</span>
          </Link>
          <nav
            aria-label={t("Main navigation", "मुख्य नेभिगेसन")}
            className="hidden items-center gap-5 lg:flex"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={
                  "text-sm font-semibold hover:text-[#9d1833] " +
                  (pathname === l.href ? "text-[#9d1833]" : "")
                }
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-0.5 sm:gap-2">
            <LanguageSwitcher />
            <Link
              href="/shop#search"
              aria-label={t("Search clothing", "लुगा खोज्नुहोस्")}
              className="hidden h-10 w-10 place-items-center sm:grid"
            >
              <Search size={20} />
            </Link>
            <button
              onClick={() => setCartOpen(true)}
              className="relative grid h-11 w-10 place-items-center"
              aria-label={t(
                "Cart with " + visibleCount + " items",
                visibleCount + " सामान भएको कार्ट",
              )}
            >
              <ShoppingBag size={21} />
              {visibleCount > 0 && (
                <span className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-[#9d1833] px-1 text-[10px] text-white">
                  {visibleCount}
                </span>
              )}
            </button>
            {user ? (
              <>
                <Link
                  href="/profile"
                  aria-label={t("Your profile", "तपाईंको प्रोफाइल")}
                  className="hidden h-10 w-10 place-items-center sm:grid"
                >
                  <User size={20} />
                </Link>
                <button
                  onClick={logout}
                  disabled={signingOut}
                  aria-label={t("Log out", "लग आउट")}
                  className="hidden h-10 w-10 place-items-center lg:grid"
                >
                  <LogOut size={19} />
                </button>
              </>
            ) : (
              <Link
                href="/login"
                aria-label={t("Sign in", "लग इन")}
                className="grid h-10 w-10 place-items-center"
              >
                <User size={20} />
              </Link>
            )}
            <button
              className="grid h-11 w-10 place-items-center lg:hidden"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={t("Toggle menu", "मेनु खोल्नुहोस्")}
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <div className="dhaka-border" />
        {menuOpen && (
          <nav
            id="mobile-navigation"
            className="clo-wrap max-h-[70vh] overflow-auto py-4 lg:hidden"
          >
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className="block border-b border-[#ded4c5] py-3 font-medium"
              >
                {l.label}
              </Link>
            ))}
            {COLLECTIONS.map((c) => (
              <Link
                key={c.id}
                href={"/shop?collection=" + c.id}
                onClick={() => setMenuOpen(false)}
                className="block py-2 text-sm"
              >
                {t(c.name, c.nameNe)}
              </Link>
            ))}
            {user && (
              <>
                <Link href="/profile" onClick={() => setMenuOpen(false)} className="block py-3">
                  {t("Your profile", "तपाईंको प्रोफाइल")}
                </Link>
                <Link href="/orders" onClick={() => setMenuOpen(false)} className="block py-3">
                  {t("Your orders", "तपाईंका अर्डर")}
                </Link>
                <button
                  onClick={logout}
                  disabled={signingOut}
                  className="block py-3 text-[#9d1833]"
                >
                  {t("Log out", "लग आउट")}
                </button>
              </>
            )}
          </nav>
        )}
      </header>
      {signOutError && (
        <p role="alert" className="clo-wrap py-2 text-red-700">
          {t("Could not log out. Please try again.", "लग आउट हुन सकेन। फेरि प्रयास गर्नुहोस्।")}
        </p>
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
