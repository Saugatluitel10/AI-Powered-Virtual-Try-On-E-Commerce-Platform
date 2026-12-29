import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { SESSION_COOKIE, sessionUser } from "@/lib/server/auth";
import AdminSummary from "./summary";
export default async function LocalAdmin() {
  const user = await sessionUser((await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login?next=/local-admin");
  const ne = (await getLocale()) === "ne";
  const t = (en: string, nepali: string) => (ne ? nepali : en);
  if (user.role !== "ADMIN")
    return (
      <div className="clo-wrap py-20">
        <h1 className="font-display text-4xl">
          {t("Administrator access required", "प्रशासक पहुँच आवश्यक छ")}
        </h1>
        <Link href="/profile" className="clo-btn mt-5">
          {t("Back to profile", "प्रोफाइलमा फर्कनुहोस्")}
        </Link>
      </div>
    );
  return <AdminSummary />;
}
