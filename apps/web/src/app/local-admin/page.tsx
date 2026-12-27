import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getLocale } from "next-intl/server";
import { SESSION_COOKIE, sessionUser } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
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
  const [customers, products, orders, stock] = await Promise.all([
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.product.count(),
    db.order.count(),
    db.inventory.aggregate({ _sum: { quantity: true } }),
  ]);
  return (
    <div className="clo-wrap py-12">
      <h1 className="font-display text-5xl">
        {t("Local admin overview", "स्थानीय प्रशासक विवरण")}
      </h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [t("Customers", "ग्राहक"), customers],
          [t("Products", "उत्पादन"), products],
          [t("Orders", "अर्डर"), orders],
          [t("Stock units", "स्टक"), stock._sum.quantity ?? 0],
        ].map(([label, value]) => (
          <div key={label} className="clo-panel p-6">
            <p>{label}</p>
            <p className="mt-2 font-display text-4xl">{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm">
        {t(
          "Read-only Phase 3 overview. Full administration is planned for Phase 7.",
          "चरण ३ को अवलोकन। पूर्ण प्रशासन चरण ७ मा हुनेछ।",
        )}
      </p>
    </div>
  );
}
