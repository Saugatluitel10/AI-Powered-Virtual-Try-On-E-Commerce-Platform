import Image from "next/image";
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="clo-wrap grid gap-0 py-6 lg:min-h-[650px] lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-[#ad8c71] lg:block">
        <Image
          src="/editorial/nepal-campaign.jpg"
          alt=""
          fill
          priority
          className="object-cover"
          sizes="55vw"
        />
        <div className="absolute inset-x-0 bottom-0 dhaka-border" />
      </div>
      <section className="clo-panel flex items-center justify-center px-6 py-12 sm:px-12 lg:py-16">
        <div className="w-full max-w-md">{children}</div>
      </section>
    </div>
  );
}
