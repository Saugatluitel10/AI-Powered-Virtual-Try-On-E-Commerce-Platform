"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { safeReturnPath } from "@/lib/safe-return-path";
import { useCopy, useLocalErrorText } from "@/lib/storefront-i18n";
export default function LoginPage() {
  const localError = useLocalErrorText();
  const t = useCopy(),
    router = useRouter(),
    params = useSearchParams(),
    { signIn } = useAuth();
  const [email, setEmail] = useState("demo@prashna.clo"),
    [password, setPassword] = useState("Demo@123"),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError(t("Email and password are required.", "इमेल र पासवर्ड आवश्यक छ।"));
      return;
    }
    setLoading(true);
    setError("");
    const result = await signIn(email, password);
    setLoading(false);
    if (result.error) setError(localError(result.error.message));
    else {
      router.push(safeReturnPath(params.get("next")));
    }
  }
  return (
    <>
      <p className="clo-kicker">{t("Welcome back", "फेरि स्वागत छ")}</p>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">
        {t("Sign in to prashna.clo", "prashna.clo मा लग इन गर्नुहोस्")}
      </h1>
      <p className="mt-3 text-sm text-neutral-600">
        {t(
          "Your account is stored in the local database.",
          "तपाईंको खाता स्थानीय डाटाबेसमा सुरक्षित हुन्छ।",
        )}
      </p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {error && (
          <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        <label className="block text-sm font-semibold">
          {t("Email", "इमेल")}
          <input
            className="clo-field mt-2"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block text-sm font-semibold">
          {t("Password", "पासवर्ड")}
          <input
            className="clo-field mt-2"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button disabled={loading} className="clo-btn w-full">
          {loading ? t("Signing in...", "लग इन हुँदैछ...") : t("Sign in", "लग इन")}
        </button>
      </form>
      <div className="mt-5 border-l-2 border-[#9b7949] bg-[#ede3d3] p-4 text-sm">
        <strong>{t("Demo account", "डेमो खाता")}</strong>
        <p className="mt-1 break-words">demo@prashna.clo · Demo@123</p>
      </div>
      <p className="mt-7 text-center text-sm">
        {t("New here?", "नयाँ हुनुहुन्छ?")}{" "}
        <Link
          href={
            params.get("next")
              ? "/signup?next=" + encodeURIComponent(safeReturnPath(params.get("next"), "/shop"))
              : "/signup"
          }
          className="font-bold text-[#9d1833] underline"
        >
          {t("Create an account", "खाता बनाउनुहोस्")}
        </Link>
      </p>
    </>
  );
}
