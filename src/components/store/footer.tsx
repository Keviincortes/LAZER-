import Link from "next/link";
import { Icon, CategoryIcon } from "@/components/ui/icons";
import type { SiteSettings } from "@/lib/defaults";

export function Footer({
  settings,
  categories,
}: {
  settings: SiteSettings;
  categories: { slug: string; name: string; icon: string | null }[];
}) {
  const year = new Date().getFullYear();
  const waDigits = settings.store.whatsapp.replace(/\D/g, "");
  const waDisplay = waDigits.startsWith("57") ? waDigits.slice(2) : waDigits;

  return (
    <footer className="relative mt-20 overflow-hidden border-t border-white/10 bg-[#08080a]">
      <div className="pointer-events-none absolute -left-40 top-0 size-[420px] rounded-full bg-orange/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-20 bottom-0 size-[320px] rounded-full bg-gold/5 blur-[120px]" />

      <div className="shell relative py-14">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={settings.store.logo} alt={settings.store.name} className="h-11 w-auto" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/45">
              {settings.store.tagline}. Importadores y distribuidores directos en {settings.store.city},
              Colombia. Precios por unidad y envíos a todo el país.
            </p>
            <div className="mt-5 flex items-center gap-2">
              {[
                { href: settings.social.instagram, icon: Icon.instagram, label: "Instagram" },
                { href: settings.social.facebook, icon: Icon.facebook, label: "Facebook" },
                { href: settings.social.tiktok, icon: Icon.tiktok, label: "TikTok" },
                { href: settings.social.youtube, icon: Icon.youtube, label: "YouTube" },
              ]
                .filter((s) => s.href)
                .map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="grid size-9 place-items-center rounded-full border border-white/10 text-white/55 transition hover:border-gold/50 hover:text-gold"
                  >
                    <social.icon size={16} />
                  </a>
                ))}
            </div>
          </div>

          <div>
            <p className="mb-4 font-display text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/70">
              Tienda
            </p>
            <ul className="space-y-2.5 text-sm text-white/45">
              <li><Link href="/catalogo" className="transition hover:text-gold">Todo el catálogo</Link></li>
              <li><Link href="/catalogo?offers=1" className="transition hover:text-gold">Ofertas</Link></li>
              <li><Link href="/catalogo?new=1" className="transition hover:text-gold">Novedades</Link></li>
              <li><Link href="/favoritos" className="transition hover:text-gold">Mis favoritos</Link></li>
              <li><Link href="/carrito" className="transition hover:text-gold">Mi carrito</Link></li>
            </ul>
          </div>

          <div>
            <p className="mb-4 font-display text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/70">
              Categorías
            </p>
            <ul className="space-y-2.5 text-sm text-white/45">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.slug}>
                  <Link href={`/categoria/${cat.slug}`} className="inline-flex items-center gap-2 transition hover:text-gold">
                    <CategoryIcon icon={cat.icon} size={14} className="text-white/25" />
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-4 font-display text-[11px] font-extrabold uppercase tracking-[0.2em] text-white/70">
              Contacto
            </p>
            <ul className="space-y-3 text-sm text-white/45">
              <li>
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 transition hover:text-gold"
                >
                  <Icon.whatsapp size={15} className="text-emerald-400" />
                  {waDisplay}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Icon.pin size={15} className="mt-0.5 shrink-0" />
                {settings.store.address}
              </li>
              <li className="flex items-start gap-2">
                <Icon.clock size={15} className="mt-0.5 shrink-0" />
                {settings.store.hours}
              </li>
              <li className="flex items-start gap-2">
                <Icon.chat size={15} className="mt-0.5 shrink-0" />
                {settings.store.email}
              </li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {["Contraentrega", "Transferencia", "Nequi"].slice(0, 2).map((method) => (
                <span key={method} className="rounded-md border border-white/10 px-2 py-1 text-[10px] uppercase tracking-wider text-white/45">
                  {method}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 text-[11px] text-white/30 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.store.legalName}. Todos los derechos reservados.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/legal/terminos" className="transition hover:text-gold">Términos y condiciones</Link>
            <Link href="/legal/privacidad" className="transition hover:text-gold">Privacidad</Link>
            <Link href="/legal/garantia" className="transition hover:text-gold">Garantía y devoluciones</Link>
            <Link href="/legal/envios" className="transition hover:text-gold">Envíos</Link>
            <Link href="/admin" className="transition hover:text-gold">Administración</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
