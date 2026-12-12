import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/components/store/store-provider";
import { baseMetadata, organizationJsonLd } from "@/lib/seo";

export const metadata: Metadata = baseMetadata();

export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#101010",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-32 top-[-10%] size-[520px] rounded-full bg-[radial-gradient(circle,rgba(255,117,24,0.20),transparent_65%)] blur-2xl animate-aurora" />
          <div className="absolute -right-24 top-[18%] size-[460px] rounded-full bg-[radial-gradient(circle,rgba(255,198,41,0.14),transparent_65%)] blur-2xl animate-aurora [animation-delay:-8s]" />
          <div className="absolute bottom-[-10%] left-[30%] size-[520px] rounded-full bg-[radial-gradient(circle,rgba(217,91,24,0.16),transparent_65%)] blur-2xl animate-aurora [animation-delay:-15s]" />
          <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(255,255,255,0.045),transparent_60%)]" />
        </div>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }}
        />
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
