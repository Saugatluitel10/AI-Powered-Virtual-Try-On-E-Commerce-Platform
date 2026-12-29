"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { safeReturnPath } from "@/lib/safe-return-path";
import { useCopy, useLocalErrorText } from "@/lib/storefront-i18n";
export default function SignupPage() {
  const localError = useLocalErrorText();
  const t = useCopy(),
    router = useRouter(),
    params = useSearchParams(),
    { signUp } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" }),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setError(t("Name must contain at least 2 characters.", "नाममा कम्तीमा २ अक्षर हुनुपर्छ।"));
      return;
    }
    if (!/^[^@]+@[^@]+\.[^@]+$/.test(form.email)) {
      setError(t("Enter a valid email address.", "मान्य इमेल राख्नुहोस्।"));
      return;
    }
    if (form.password.length < 8 || !/[A-Z]/.test(form.password) || !/\d/.test(form.password)) {
      setError(
        t(
          "Password must be 8+ characters with an uppercase letter and a number.",
          "पासवर्डमा कम्तीमा ८ अक्षर, ठूलो अंग्रेजी अक्षर र अंक हुनुपर्छ।",
        ),
      );
      return;
    }
    if (form.password !== form.confirm) {
      setError(t("Passwords do not match.", "पासवर्ड मिलेन।"));
      return;
    }
    setLoading(true);
    setError("");
    const result = await signUp(form.email, form.password, form.name);
    setLoading(false);
    if (result.error) setError(localError(result.error.message));
    else router.push(safeReturnPath(params.get("next"), "/shop"));
  }
  return (
    <>
      <p className="clo-kicker">{t("Join us", "हामीसँग जोडिनुहोस्")}</p>
      <h1 className="mt-4 font-display text-4xl sm:text-5xl">
        {t("Create your account", "आफ्नो खाता बनाउनुहोस्")}
      </h1>
      <p className="mt-3 text-sm text-neutral-600">
        {t(
          "No email verification or external service required.",
          "इमेल प्रमाणीकरण वा बाह्य सेवा आवश्यक छैन।",
        )}
      </p>
      <form onSubmit={submit} className="mt-7 space-y-4">
        {error && (
          <p role="alert" className="border border-red-300 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {(
          [
            { key: "name", label: t("Full name", "पूरा नाम"), type: "text", auto: "name" },
            { key: "email", label: t("Email", "इमेल"), type: "email", auto: "email" },
            {
              key: "password",
              label: t("Password", "पासवर्ड"),
              type: "password",
              auto: "new-password",
            },
            {
              key: "confirm",
              label: t("Confirm password", "पासवर्ड पुष्टि गर्नुहोस्"),
              type: "password",
              auto: "new-password",
            },
          ] as const
        ).map((f) => (
          <label key={f.key} className="block text-sm font-semibold">
            {f.label}
            <input
              required
              className="clo-field mt-2"
              type={f.type}
              value={form[f.key]}
              autoComplete={f.auto}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
            />
          </label>
        ))}
        <button disabled={loading} className="clo-btn w-full">
          {loading
            ? t("Creating account...", "खाता बन्दैछ...")
            : t("Create account", "खाता बनाउनुहोस्")}
        </button>
      </form>
      <p className="mt-7 text-center text-sm">
        {t("Already have an account?", "पहिले नै खाता छ?")}{" "}
        <Link
          href={
            params.get("next")
              ? "/login?next=" + encodeURIComponent(safeReturnPath(params.get("next")))
              : "/login"
          }
          className="font-bold text-[#9d1833] underline"
        >
          {t("Sign in", "लग इन")}
        </Link>
      </p>
    </>
  );
}
