"use client";
import { useCopy } from "@/lib/storefront-i18n";
export default function PrivacyPolicyPage() {
  const t = useCopy();
  return (
    <article className="clo-wrap max-w-3xl space-y-5 py-12 text-sm leading-relaxed">
      <h1 className="font-display text-5xl">{t("Privacy", "गोपनीयता")}</h1>
      <p>
        {t(
          "This edition of prashna.clo is a local, academic e-commerce demonstration. It does not process real payments or fulfil orders.",
          "prashna.clo को यो संस्करण स्थानीय शैक्षिक ई-कमर्स डेमो हो। वास्तविक भुक्तानी वा डेलिभरी हुँदैन।",
        )}
      </p>
      <h2 className="font-display text-2xl">
        {t("Accounts and shopping data", "खाता र किनमेल विवरण")}
      </h2>
      <p>
        {t(
          "Account information, password hashes, shopping carts, simulated orders and delivery details are stored in this browser. Cart and order history are currently shared within the same browser profile, even between demo accounts. Use fictional names, addresses and payment details.",
          "खाता विवरण, पासवर्ड ह्यास, कार्ट, डेमो अर्डर र डेलिभरी विवरण यही ब्राउजरमा सुरक्षित हुन्छन्। एउटै ब्राउजरका डेमो खाताहरूबीच कार्ट र अर्डर इतिहास साझा हुन्छ। काल्पनिक नाम, ठेगाना र भुक्तानी विवरण प्रयोग गर्नुहोस्।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Photographs", "फोटोहरू")}</h2>
      <p>
        {t(
          "Style Match and the optional Pose Lab analyse selected images locally; photos are not sent to a cloud AI service or saved by these features.",
          "स्टाइल म्याच र वैकल्पिक पोज ल्याबले फोटो यही ब्राउजरमा विश्लेषण गर्छन्; फोटो क्लाउड AI सेवामा पठाइँदैन वा सुरक्षित गरिँदैन।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Payments and services", "भुक्तानी र सेवाहरू")}</h2>
      <p>
        {t(
          "eSewa, Khalti, Fonepay and card checkout are simulations. No money is transferred. Do not enter actual card numbers or payment credentials. Legacy cloud integrations are not part of this demonstration.",
          "eSewa, Khalti, Fonepay र कार्ड भुक्तानी डेमो मात्र हुन्। पैसा पठाइँदैन। वास्तविक कार्ड नम्बर वा भुक्तानी विवरण नराख्नुहोस्।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Removing your data", "विवरण हटाउनुहोस्")}</h2>
      <p>
        {t(
          "Sign out to end your local session. Clear browser/site data to remove all demo accounts and orders in this browser profile.",
          "सत्र समाप्त गर्न लग आउट गर्नुहोस्। सबै डेमो खाता र अर्डर हटाउन ब्राउजरको साइट डाटा हटाउनुहोस्।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Limitations", "सीमितताहरू")}</h2>
      <p>
        {t(
          "Local browser accounts are not production-grade authentication. The project does not offer real order processing or accurate physical body measurements. Use localhost or trusted HTTPS, especially when using the camera.",
          "स्थानीय ब्राउजर खाता उत्पादनस्तरको प्रमाणीकरण होइन। परियोजनाले वास्तविक अर्डर वा सही शारीरिक नाप प्रदान गर्दैन। क्यामेरा प्रयोग गर्दा localhost वा भरपर्दो HTTPS प्रयोग गर्नुहोस्।",
        )}
      </p>
    </article>
  );
}
