import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/store/pagination";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const PAGES: Record<string, { title: string; key: keyof ReturnType<typeof getSettings>["legal"] }> = {
  terminos: { title: "Términos y condiciones", key: "terms" },
  privacidad: { title: "Política de privacidad", key: "privacy" },
  garantia: { title: "Garantía", key: "warranty" },
  devoluciones: { title: "Cambios y devoluciones", key: "returns" },
  envios: { title: "Política de envíos", key: "shippingPolicy" },
  nosotros: { title: "Sobre LAZER", key: "about" },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) return { title: "Página no encontrada" };
  return { title: page.title, description: page.title, alternates: { canonical: `/legal/${slug}` } };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();
  const settings = getSettings();
  const content = String(settings.legal[page.key] ?? "");

  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ name: page.title }]} />
      <div className="mx-auto max-w-3xl">
        <h1 className="display-2 text-white">{page.title}</h1>
        <div className="card mt-6 p-6 sm:p-8">
          <div className="space-y-4 text-[14px] leading-relaxed text-white/60">
            {content.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-7 rounded-xl border border-white/8 bg-white/[0.02] p-4 text-[12.5px] text-white/45">
            <p className="font-semibold text-white/70">{settings.store.legalName}</p>
            <p className="mt-1">
              {settings.store.address} · WhatsApp {settings.store.whatsapp.replace(/\D/g, "").replace(/^57/, "")}
            </p>
            <p>{settings.store.email}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
