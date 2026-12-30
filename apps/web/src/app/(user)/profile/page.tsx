"use client";
import { MeasurementEditor } from "@/components/catalog/FitGuidance";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, type FormEvent } from "react";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import { localApi, accountHeaders, readLocalResponse, broadcastAuthChange } from "@/lib/local-api";
import type { LocalUser } from "@/lib/local-auth";
import { useLocalErrorText, useCopy } from "@/lib/storefront-i18n";

export default function ProfilePage() {
  const localError = useLocalErrorText();
  const t = useCopy(),
    router = useRouter();
  const { user, setAuth } = useAuthStore();
  const [form, setForm] = useState({
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    address: user?.address ?? "",
    city: user?.city ?? "",
  });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [deletePassword, setDeletePassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [imageVersion, setImageVersion] = useState(0);
  const accountId = user?.id;
  const avatarUrl = user?.avatarUrl;
  const [avatar, setAvatar] = useState<{ url: string; owner: string; version: number } | null>(
    null,
  );
  const [avatarError, setAvatarError] = useState(false);
  useEffect(() => {
    if (!accountId || !avatarUrl) return;
    let active = true;
    let objectUrl = "";
    const abort = new AbortController();
    setAvatarError(false);
    void (async () => {
      try {
        const response = await fetch(avatarUrl, {
          headers: accountHeaders(accountId),
          cache: "no-store",
          signal: abort.signal,
        });
        if (!response.ok) await readLocalResponse(response);
        const blob = await response.blob();
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setAvatar({ url: objectUrl, owner: accountId, version: imageVersion });
      } catch {
        if (active) setAvatarError(true);
      }
    })();
    return () => {
      active = false;
      abort.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accountId, avatarUrl, imageVersion]);
  async function run(task: () => Promise<void>, success: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await task();
      setMessage(success);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const save = (e: FormEvent) => {
    e.preventDefault();
    void run(
      async () => {
        const { user } = await localApi<{ user: LocalUser }>("profile", "PATCH", form);
        setAuth(user);
      },
      t("Profile saved.", "प्रोफाइल सुरक्षित भयो।"),
    );
  };
  const password = (e: FormEvent) => {
    e.preventDefault();
    void run(
      async () => {
        await localApi("profile/password", "POST", passwords);
        setPasswords({ currentPassword: "", newPassword: "" });
      },
      t("Password changed. Other sessions signed out.", "पासवर्ड बदलियो। अन्य सत्र बन्द भए।"),
    );
  };
  const remove = (e: FormEvent) => {
    e.preventDefault();
    if (
      !window.confirm(
        t(
          "Permanently delete your account and local data?",
          "खाता र स्थानीय डाटा स्थायी रूपमा हटाउने?",
        ),
      )
    )
      return;
    void run(async () => {
      await localApi("profile", "DELETE", { password: deletePassword });
      useCartStore.getState().reset();
      setAuth(null);
      broadcastAuthChange();
      router.replace("/login");
    }, "");
  };
  if (!user) return null;
  return (
    <div className="clo-wrap max-w-4xl py-12">
      <p className="clo-kicker">{t("Your local account", "तपाईंको स्थानीय खाता")}</p>
      <h1 className="mt-3 font-display text-5xl">{t("Your profile", "तपाईंको प्रोफाइल")}</h1>
      <MeasurementEditor />
      <p className="mt-3 text-sm text-neutral-600">
        {user.email} ·{" "}
        {user.role === "ADMIN" ? t("Administrator", "प्रशासक") : t("Customer", "ग्राहक")}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link className="clo-btn clo-btn-outline" href="/orders">
          {t("Your orders", "तपाईंका अर्डर")}
        </Link>
        <Link className="clo-btn clo-btn-outline" href="/try-on/history">
          {t("Try-on history", "फिटिङ इतिहास")}
        </Link>
        {user.role === "ADMIN" && (
          <Link className="clo-btn clo-btn-outline" href="/local-admin">
            {t("Admin overview", "प्रशासक विवरण")}
          </Link>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-4 border border-red-300 bg-red-50 p-3 text-red-800">
          {localError(error)}
        </p>
      )}
      {message && (
        <p role="status" className="mt-4 border border-green-300 bg-green-50 p-3 text-green-800">
          {message}
        </p>
      )}
      <section className="clo-panel mt-6 p-6">
        <h2 className="font-display text-2xl">{t("Profile photo", "प्रोफाइल फोटो")}</h2>
        {user.avatarUrl && avatar?.owner === user.id && avatar.version === imageVersion && (
          // eslint-disable-next-line @next/next/no-img-element -- authenticated, private object URL
          <img
            src={avatar.url}
            width={96}
            height={96}
            className="mt-4 h-24 w-24 rounded-full object-cover"
            alt={t("Your profile photo", "तपाईंको प्रोफाइल फोटो")}
          />
        )}
        {user.avatarUrl && avatarError && (
          <p role="alert" className="mt-2 text-sm text-[#9d1833]">
            {t("Could not load your photo.", "फोटो लोड भएन।")}{" "}
            <button className="underline" onClick={() => setImageVersion((v) => v + 1)}>
              {t("Retry", "पुनः प्रयास")}
            </button>
          </p>
        )}
        <label className="mt-4 block text-sm">
          {t("Upload local photo (max 2 MB)", "स्थानीय फोटो (अधिकतम २ MB)")}
          <input
            disabled={busy}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="clo-field mt-2"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              e.target.value = "";
              void run(
                async () => {
                  const response = await fetch("/api/profile/avatar", {
                    method: "POST",
                    body: file,
                    headers: accountHeaders(user.id),
                  });
                  const data = await readLocalResponse<{ user: LocalUser }>(response);
                  setAuth(data.user);
                  setImageVersion((v) => v + 1);
                },
                t("Photo saved.", "फोटो सुरक्षित भयो।"),
              );
            }}
          />
        </label>
        {user.avatarUrl && (
          <button
            disabled={busy}
            className="mt-3 underline"
            onClick={() =>
              void run(
                async () => {
                  const { user: updated } = await localApi<{ user: LocalUser }>(
                    "profile/avatar",
                    "DELETE",
                    undefined,
                    user.id,
                  );
                  setAuth(updated);
                  setAvatar(null);
                  setImageVersion((v) => v + 1);
                },
                t("Photo removed.", "फोटो हटाइयो।"),
              )
            }
          >
            {t("Remove photo", "फोटो हटाउनुहोस्")}
          </button>
        )}
      </section>
      <form onSubmit={save} className="clo-panel mt-5 space-y-4 p-6">
        <h2 className="font-display text-2xl">
          {t("Personal and delivery details", "व्यक्तिगत र डेलिभरी विवरण")}
        </h2>
        {(
          [
            ["name", t("Full name", "पूरा नाम")],
            ["phone", t("Phone", "फोन")],
            ["address", t("Address", "ठेगाना")],
            ["city", t("City", "सहर")],
          ] as const
        ).map(([key, label]) => (
          <label className="block text-sm font-semibold" key={key}>
            {label}
            <input
              className="clo-field mt-2"
              required={key === "name"}
              value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
            />
          </label>
        ))}
        <button disabled={busy} className="clo-btn">
          {t("Save profile", "प्रोफाइल सुरक्षित गर्नुहोस्")}
        </button>
      </form>
      <form onSubmit={password} className="clo-panel mt-5 space-y-4 p-6">
        <h2 className="font-display text-2xl">{t("Change password", "पासवर्ड बदल्नुहोस्")}</h2>
        <label className="block text-sm">
          {t("Current password", "हालको पासवर्ड")}
          <input
            required
            className="clo-field mt-2"
            type="password"
            autoComplete="current-password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
          />
        </label>
        <label className="block text-sm">
          {t("New password", "नयाँ पासवर्ड")}
          <input
            required
            minLength={8}
            className="clo-field mt-2"
            type="password"
            autoComplete="new-password"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
          />
        </label>
        <button disabled={busy} className="clo-btn">
          {t("Change password", "पासवर्ड बदल्नुहोस्")}
        </button>
      </form>
      <form onSubmit={remove} className="clo-panel mt-5 space-y-4 p-6">
        <h2 className="font-display text-2xl text-[#9d1833]">
          {t("Delete account", "खाता हटाउनुहोस्")}
        </h2>
        <p className="text-sm">
          {t(
            "Permanently removes your account, sessions, orders, cart, profile photo and saved try-on previews from the active local database.",
            "सक्रिय स्थानीय डाटाबेसबाट खाता, सत्र, अर्डर, कार्ट, प्रोफाइल फोटो र सुरक्षित फिटिङ प्रिभ्यु स्थायी रूपमा हटाउँछ।",
          )}
        </p>
        <label className="block text-sm">
          {t("Password to confirm", "पुष्टि गर्न पासवर्ड")}
          <input
            required
            className="clo-field mt-2"
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
          />
        </label>
        <button disabled={busy} className="clo-btn clo-btn-outline">
          {t("Delete my account", "मेरो खाता हटाउनुहोस्")}
        </button>
      </form>
    </div>
  );
}
