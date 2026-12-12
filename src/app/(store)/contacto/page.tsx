import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { Breadcrumbs } from "@/components/store/pagination";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Escríbenos por WhatsApp, correo o visítanos en Bogotá. Atención personalizada LAZER.",
  alternates: { canonical: "/contacto" },
};

const FAQ = [
  {
    q: "¿Puedo comprar una sola unidad?",
    a: "Sí. Todos los precios publicados son por unidad y no exigimos compra mínima.",
  },
  {
    q: "¿Cómo pago mi pedido?",
    a: "Puedes pagar contraentrega en ciudades principales o por transferencia bancaria. Confirmamos el pago por WhatsApp.",
  },
  {
    q: "¿Cuánto tarda el envío?",
    a: "En Bogotá despachamos en 24 horas. A otras ciudades entre 2 y 4 días hábiles según la transportadora.",
  },
  {
    q: "¿Los productos tienen garantía?",
    a: "Sí, 3 meses por defectos de fábrica. Gestionamos el cambio directamente, sin intermediarios.",
  },
];

export default function ContactPage() {
  const settings = getSettings();
  const digits = settings.store.whatsapp.replace(/\D/g, "");
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hola ${settings.store.name}, quiero información sobre un producto.`
  )}`;

  return (
    <div className="shell py-8">
      <Breadcrumbs items={[{ name: "Contacto" }]} />
      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <div>
          <span className="eyebrow">Atención al cliente</span>
          <h1 className="display-2 mt-2 text-white">Hablemos de tu pedido</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/50">
            Resolvemos dudas de stock, envíos, garantías y precios. La forma más rápida es WhatsApp: atendemos
            personas reales, no bots.
          </p>

          <div className="mt-6 space-y-2.5">
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="card card-hover flex items-center gap-3.5 p-4">
              <span className="grid size-11 place-items-center rounded-xl bg-[#25D366]/15 text-[#25D366]">
                <Icon.whatsapp size={20} />
              </span>
              <span className="flex-1">
                <span className="block font-display text-[13.5px] font-bold text-white">WhatsApp</span>
                <span className="text-[12px] text-white/45">{digits.replace(/^57/, "")} · {settings.store.hours}</span>
              </span>
              <Icon.arrowUpRight size={16} className="text-white/30" />
            </a>
            <a href={`mailto:${settings.store.email}`} className="card card-hover flex items-center gap-3.5 p-4">
              <span className="grid size-11 place-items-center rounded-xl bg-white/5 text-gold">
                <Icon.chat size={20} />
              </span>
              <span className="flex-1">
                <span className="block font-display text-[13.5px] font-bold text-white">Correo</span>
                <span className="text-[12px] text-white/45">{settings.store.email}</span>
              </span>
              <Icon.arrowUpRight size={16} className="text-white/30" />
            </a>
            <div className="card flex items-center gap-3.5 p-4">
              <span className="grid size-11 place-items-center rounded-xl bg-white/5 text-gold">
                <Icon.pin size={20} />
              </span>
              <span className="flex-1">
                <span className="block font-display text-[13.5px] font-bold text-white">Bodega</span>
                <span className="text-[12px] text-white/45">{settings.store.address} · con cita previa</span>
              </span>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="display-3 text-white">Preguntas frecuentes</h2>
          <div className="mt-4 divide-y divide-white/8">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13.5px] font-semibold text-white/85">
                  {item.q}
                  <Icon.chevronDown size={15} className="shrink-0 text-white/30 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2 text-[12.5px] leading-relaxed text-white/45">{item.a}</p>
              </details>
            ))}
          </div>
          <a href={waHref} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 w-full">
            <Icon.whatsapp size={17} /> Escribir por WhatsApp
          </a>
          <p className="mt-3 text-center text-[11px] text-white/30">
            También puedes{" "}
            <Link href="/catalogo" className="text-gold underline">
              explorar el catálogo
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
