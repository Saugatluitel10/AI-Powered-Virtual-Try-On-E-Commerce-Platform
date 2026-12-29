"use client";
import { useCopy } from "@/lib/storefront-i18n";
export default function PrivacyPolicyPage() {
  const t = useCopy();
  return (
    <article className="clo-wrap max-w-3xl space-y-5 py-12 text-sm leading-relaxed">
      <h1 className="font-display text-5xl">{t("Privacy", "गोपनीयता")}</h1>
      <p>
        {t(
          "This is a local academic demonstration. No actual payments or deliveries occur.",
          "यो स्थानीय शैक्षिक डेमो हो। वास्तविक भुक्तानी वा डेलिभरी हुँदैन।",
        )}
      </p>
      <h2 className="font-display text-2xl">
        {t("Accounts and shopping data", "खाता र किनमेल विवरण")}
      </h2>
      <p>
        {t(
          "Account details, password hashes, carts, simulated orders and addresses are stored in the local SQLite database. Each account has its own data. Use fictional details.",
          "खाता विवरण, पासवर्ड ह्यास, कार्ट, डेमो अर्डर र ठेगाना स्थानीय SQLite डाटाबेसमा सुरक्षित हुन्छन्। प्रत्येक खाताको विवरण अलग हुन्छ। काल्पनिक विवरण प्रयोग गर्नुहोस्।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Photographs", "फोटोहरू")}</h2>
      <p>
        {t(
          "Style Match, Pose Lab and the fitting room analyse images in the browser. Original fitting-room photos are not uploaded or retained. Only previews you explicitly save and profile photos are kept privately in the local SQLite database. Delete saved previews from Try-on history. No photos are sent to a cloud service.",
          "स्टाइल म्याच, पोज ल्याब र फिटिङ रुमले फोटो ब्राउजरमा विश्लेषण गर्छन्। मूल फोटो अपलोड हुँदैन। तपाईंले सुरक्षित गरेका प्रिभ्यु र प्रोफाइल फोटो मात्र स्थानीय SQLite डाटाबेसमा रहन्छन्। इतिहासबाट प्रिभ्यु हटाउन सकिन्छ। क्लाउडमा फोटो पठाइँदैन।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Payments", "भुक्तानी")}</h2>
      <p>
        {t(
          "All payments are simulated. Never use real card or payment credentials.",
          "सबै भुक्तानी डेमो हुन्। वास्तविक कार्ड वा भुक्तानी विवरण नराख्नुहोस्।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Removing data", "विवरण हटाउनुहोस्")}</h2>
      <p>
        {t(
          "Sign out to end your session. Remove your profile photo separately, or delete your account from Profile to erase your active database records. Browser storage removal does not delete the database. Backups may retain copies.",
          "सत्र समाप्त गर्न लग आउट गर्नुहोस्। प्रोफाइल फोटो अलग हटाउन वा प्रोफाइलबाट खाता हटाउन सकिन्छ। ब्राउजर डाटा हटाउँदा डाटाबेस हट्दैन। ब्याकअपमा प्रतिलिपि रहन सक्छ।",
        )}
      </p>
      <h2 className="font-display text-2xl">{t("Limitations", "सीमितताहरू")}</h2>
      <p>
        {t(
          "Local sessions are intended for an academic demonstration, not a production deployment. Use localhost or trusted HTTPS, especially with the camera.",
          "स्थानीय सत्र शैक्षिक डेमोका लागि हो, उत्पादनका लागि होइन। क्यामेराका लागि localhost वा भरपर्दो HTTPS प्रयोग गर्नुहोस्।",
        )}
      </p>
    </article>
  );
}
