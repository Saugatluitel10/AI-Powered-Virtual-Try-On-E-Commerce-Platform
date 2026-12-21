import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy | prashna.clo",
  description: "Data handling for the local academic demonstration.",
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed" lang="en">
      <h1 className="font-display text-4xl">Privacy</h1>
      <p className="text-neutral-600">This edition of prashna.clo is a local, academic e-commerce demonstration. It does not process real payments or fulfil orders.</p>

      <h2 className="font-display text-2xl">Accounts and shopping data</h2>
      <p>Account information, password hashes, shopping carts, simulated orders and delivery details are stored in this browser. Cart and order history are currently shared within the same browser profile, even between demo accounts. Use fictional names, addresses and payment details.</p>

      <h2 className="font-display text-2xl">Photographs</h2>
      <p>Style Match analyses the selected image locally in your browser. The optional Pose Lab also performs its computer vision analysis locally after the model and runtime have been installed. Selected photographs are not sent to a cloud AI service or saved by these features.</p>

      <h2 className="font-display text-2xl">Payments and services</h2>
      <p>eSewa, Khalti, Fonepay and card checkout are simulations. No money is transferred. Do not enter actual card numbers or payment credentials. The optional legacy cloud integrations are not part of this demonstration.</p>

      <h2 className="font-display text-2xl">Removing your data</h2>
      <p>Sign out to end your local session. To remove all stored demonstration data, clear the browser/site data for this application. This also removes other demonstration accounts and orders in that browser profile.</p>

      <h2 className="font-display text-2xl">Limitations</h2>
      <p>Local browser accounts are not production-grade authentication. The project does not claim to offer real-world order processing or accurate physical body measurements. Use localhost or a trusted HTTPS connection, especially when using the camera.</p>
    </article>
  );
}
