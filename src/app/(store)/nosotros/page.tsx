import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { getSettings } from "@/lib/settings";
import { countProducts } from "@/lib/queries";
import { Breadcrumbs } from "@/components/store/pagination";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sobre LAZER",
  description: "Somos importadores y distribuidores directos de tecnología, hogar y belleza en Colombia.",
  alternates: { canonical: "/nosotros" },
};

export default function AboutPage() {
  const settings = getSettings();
  const counts = countProducts();
  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ name: "Nosotros" }]} />
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <span className="eyebrow">La marca</span>
          <h1 className="display-1 mt-3 text-white">
            Tecnología que <span className="accent-text">sí rinde</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/55">{settings.legal.about}</p>
          <div className="mt-7 grid max-w-lg grid-cols-3 gap-3">
            {[
              { value: counts.active.toLocaleString("es-CO"), label: "Referencias" },
              { value: "24-48h", label: "Despacho" },
              { value: "3 meses", label: "Garantía" },
            ].map((stat) => (
              <div key={stat.label} className="card p-4">
                <p className="price-tag text-xl text-gold">{stat.value}</p>
                <p className="mt-0.5 text-[10.5px] uppercase tracking-widest text-white/35">{stat.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Link href="/catalogo" className="btn btn-primary">
              Ver catálogo <Icon.arrowRight size={16} />
            </Link>
            <Link href="/contacto" className="btn btn-ghost">
              Hablar con un asesor
            </Link>
          </div>
        </div>
        <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(140deg,#1a1005,#101012)] p-8">
          <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-orange-bright/25 blur-3xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={settings.store.logo} alt={settings.store.legalName} className="relative mx-auto w-[85%]" />
          <p className="relative mt-6 text-center text-[11px] uppercase tracking-[0.2em] text-white/35">
            {settings.store.tagline} · {settings.store.city}
          </p>
        </div>
      </div>

      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            icon: Icon.shield,
            title: "Importación directa",
            text: "Compramos directo a fábrica, sin intermediarios. Eso se traduce en precio y disponibilidad real.",
          },
          {
            icon: Icon.truck,
            title: "Logística propia en Bogotá",
            text: "Despachamos el mismo día en la ciudad y coordinamos transportadora a nivel nacional.",
          },
          {
            icon: Icon.chat,
            title: "Atención humana",
            text: "Detrás de cada pedido hay una persona real que responde por WhatsApp y acompaña la entrega.",
          },
          {
            icon: Icon.tag,
            title: "Precio por unidad",
            text: "Vendemos por unidad y con precio final visible. Sin mínimos de compra ni costos escondidos.",
          },
          {
            icon: Icon.box,
            title: "Inventario verificable",
            text: "El stock publicado se actualiza desde el panel. Si aparece agotado, es porque se agotó.",
          },
          {
            icon: Icon.refresh,
            title: "Postventa clara",
            text: "Garantía de 3 meses y política de cambios publicada, sin letra pequeña.",
          },
        ].map((item) => (
          <div key={item.title} className="card p-5">
            <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-orange-bright/20 to-gold/10 text-gold">
              <item.icon size={19} />
            </span>
            <h2 className="mt-4 font-display text-[15px] font-extrabold text-white">{item.title}</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-white/45">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
