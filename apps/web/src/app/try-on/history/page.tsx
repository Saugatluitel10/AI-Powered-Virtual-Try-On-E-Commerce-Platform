"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCopy, useProductText } from "@/lib/storefront-i18n";
import { accountHeaders, localApi, readLocalResponse } from "@/lib/local-api";
import { useAuthStore } from "@/store/authStore";
import { downloadBlob } from "@/lib/try-on/export";
type Session = {
  id: string;
  productId: string;
  createdAt: string;
  product: { name: string; nameNe: string | null };
};
export default function History() {
  const t = useCopy(),
    p = useProductText();
  const accountId = useAuthStore((state) => state.user?.id);
  const [sessions, setSessions] = useState<Session[] | null>(null),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<{ id: string; url: string } | null>(null);
  const urlRef = useRef(""),
    seq = useRef(0);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    if (!accountId) return;
    let alive = true;
    localApi<{ sessions: Session[] }>("try-on", "GET", undefined, accountId)
      .then((data) => {
        if (alive) setSessions(data.sessions);
      })
      .catch(() => {
        if (alive) setError(true);
      });
    return () => {
      alive = false;
    };
  }, [reload, accountId]);
  useEffect(
    () => () => {
      seq.current++;
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );
  function close() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = "";
    setSelected(null);
  }
  async function act(id: string, action: "view" | "download" | "delete") {
    if (!accountId) return;
    const token = ++seq.current;
    setBusy(true);
    setError(false);
    try {
      if (action === "delete") {
        await localApi("try-on?id=" + encodeURIComponent(id), "DELETE", undefined, accountId);
        if (token !== seq.current || useAuthStore.getState().user?.id !== accountId) return;
        if (selected?.id === id) close();
        setSessions((old) => old?.filter((s) => s.id !== id) ?? []);
      } else {
        const response = await fetch("/api/try-on?id=" + encodeURIComponent(id), {
          headers: accountHeaders(accountId),
          cache: "no-store",
        });
        if (!response.ok) await readLocalResponse(response);
        const blob = await response.blob();
        if (token !== seq.current || useAuthStore.getState().user?.id !== accountId) return;
        if (action === "download") downloadBlob(blob, "prashna-try-on.webp");
        else {
          close();
          urlRef.current = URL.createObjectURL(blob);
          setSelected({ id, url: urlRef.current });
        }
      }
    } catch {
      if (token === seq.current) setError(true);
    } finally {
      if (token === seq.current) setBusy(false);
    }
  }
  return (
    <div className="clo-wrap py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl">{t("Try-on history", "फिटिङ इतिहास")}</h1>
        <Link href="/try-on" className="clo-btn">
          {t("Open fitting room", "फिटिङ रुम खोल्नुहोस्")}
        </Link>
      </div>
      <p className="mt-3 text-sm text-neutral-600">
        {t(
          "Your private local previews. Download or delete them at any time.",
          "तपाईंका निजी स्थानीय प्रिभ्यु। जुनसुकै बेला डाउनलोड वा हटाउन सकिन्छ।",
        )}
      </p>
      {error && (
        <div role="alert" className="mt-4 text-[#9d1833]">
          {t(
            "Could not access history. Please retry.",
            "इतिहास खोल्न सकिएन। पुनः प्रयास गर्नुहोस्।",
          )}{" "}
          <button
            className="underline"
            onClick={() => {
              setError(false);
              setReload((n) => n + 1);
            }}
          >
            {t("Retry", "पुनः प्रयास")}
          </button>
        </div>
      )}
      {!sessions && !error && (
        <p role="status" className="mt-8">
          {t("Loading history…", "इतिहास लोड हुँदैछ…")}
        </p>
      )}
      {sessions && sessions.length > 0 && (
        <p className="mt-4 text-sm text-neutral-600">
          {sessions.length} / 20 {t("saved previews", "सुरक्षित प्रिभ्यु")}
        </p>
      )}
      {sessions?.length === 0 && (
        <p className="mt-8 border border-[#ded4c5] p-6">
          {t("No saved previews yet.", "अहिलेसम्म सुरक्षित प्रिभ्यु छैन।")}
        </p>
      )}
      {selected && (
        <section className="mt-6 border border-[#ded4c5] p-4">
          <button disabled={busy} onClick={close} className="clo-btn clo-btn-outline mb-3">
            {t("Close preview", "प्रिभ्यु बन्द गर्नुहोस्")}
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- private in-memory blob URL */}
          <img
            src={selected.url}
            alt={t("Saved try-on result", "सुरक्षित फिटिङ नतिजा")}
            className="mx-auto max-h-[600px] max-w-full"
          />
        </section>
      )}
      <ul className="mt-6 space-y-3">
        {sessions?.map((session) => (
          <li
            key={session.id}
            className="flex flex-wrap items-center justify-between gap-4 border border-[#ded4c5] bg-[#fffdf7] p-4"
          >
            <div>
              <p className="font-semibold">
                {t(session.product.name, session.product.nameNe ?? session.product.name)}
              </p>
              <p className="text-sm text-neutral-600">{p.date(session.createdAt)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={busy}
                className="clo-btn clo-btn-outline"
                onClick={() => void act(session.id, "view")}
              >
                {t("View", "हेर्नुहोस्")}
              </button>
              <button
                disabled={busy}
                className="clo-btn clo-btn-outline"
                onClick={() => void act(session.id, "download")}
              >
                {t("Download", "डाउनलोड")}
              </button>
              <button
                disabled={busy}
                className="clo-btn clo-btn-outline"
                onClick={() => {
                  if (
                    window.confirm(t("Delete this saved preview?", "यो सुरक्षित प्रिभ्यु हटाउने?"))
                  )
                    void act(session.id, "delete");
                }}
              >
                {t("Delete", "हटाउनुहोस्")}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
