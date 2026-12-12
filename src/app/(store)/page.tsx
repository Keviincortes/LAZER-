import Link from "next/link";
import type { Metadata } from "next";
import { Hero, type HeroBanner } from "@/components/store/hero";
import { ProductGrid } from "@/components/store/product-card";
import { Reveal, SectionHeader } from "@/components/store/ui";
import { Icon, CategoryIcon } from "@/components/ui/icons";
import { ensureSeed } from "@/lib/bootstrap";
import {
  getBanners,
  getBestsellers,
  getFeatured,
  getHomeCategories,
  getNewArrivals,
  getOffers,
  getRecommended,
  countProducts,
} from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { toCard } from "@/lib/seo";
import { track } from "@/lib/track";
import { formatCop } from "@/lib/pricing";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSettings();
  const counts = countProducts();
  return {
    title: settings.seo.defaultTitle,
    description: settings.seo.defaultDescription,
    alternates: { canonical: "/" },
    openGraph: {
      title: settings.seo.defaultTitle,
      description: settings.seo.defaultDescription,
      url: "/",
      type: "website",
    },
    other: { "product-count": String(counts.active) },
  };
}

function Section({
  id,
  title,
  subtitle,
  children,
  href,
  hrefLabel,
  eyebrow,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  href?: string;
  hrefLabel?: string;
  eyebrow?: string;
}) {
  return (
    <section id={id} className="shell py-10 sm:py-12">
      <Reveal>
        <SectionHeader eyebrow={eyebrow} title={title} subtitle={subtitle} href={href} hrefLabel={hrefLabel} />
      </Reveal>
      <Reveal delay={80}>{children}</Reveal>
    </section>
  );
}

function ProductSection({
  products,
  id,
  title,
  subtitle,
  href,
  hrefLabel,
  eyebrow,
}: {
  products: Product[];
  id: string;
  title: string;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  eyebrow?: string;
}) {
  if (!products.length) return null;
  return (
    <Section id={id} title={title} subtitle={subtitle} href={href} hrefLabel={hrefLabel} eyebrow={eyebrow}>
      <ProductGrid products={products.map(toCard)} />
    </Section>
  );
}

export default async function HomePage() {
  ensureSeed();
  const settings = getSettings();
  const counts = countProducts();
  const banners = getBanners("hero");
  const secondary = getBanners("secondary");
  const categories = getHomeCategories(8);
  const featured = getFeatured(8);
  const offers = getOffers(8);
  const bestsellers = getBestsellers(8);
  const fresh = getNewArrivals(8);
  const recommended = getRecommended(8, featured.map((p) => p.id));
  const minPrice = 0;

  const heroBanners: HeroBanner[] = banners.map((banner) => ({
    id: banner.id,
    title: banner.title,
    subtitle: banner.subtitle,
    tag: banner.tag,
    eyebrow: banner.eyebrow,
    image: banner.image_desktop,
    ctaLabel: banner.cta_label,
    ctaUrl: banner.cta_url,
    secondaryLabel: banner.secondary_label,
    secondaryUrl: banner.secondary_url,
    theme: banner.theme,
  }));

  const renderers: Record<string, React.ReactNode> = {
    hero: heroBanners.length ? (
      <Hero
        key="hero"
        banners={heroBanners}
        whatsapp={settings.store.whatsapp}
        storeName={settings.store.name}
        productCount={counts.active}
      />
    ) : null,

    categories: categories.length ? (
      <Section
        key="categories"
        id="categorias"
        eyebrow="Catálogo"
        title={settings.sections.find((s) => s.id === "categories")?.title ?? "Explora por categoría"}
        subtitle={settings.sections.find((s) => s.id === "categories")?.subtitle}
        href="/catalogo"
        hrefLabel="Ver catálogo completo"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((category, index) => (
            <Link
              key={category.id}
              href={`/categoria/${category.slug}`}
              className="group card card-hover flex items-center gap-3 overflow-hidden p-3.5"
              style={{ animationDelay: `${index * 40}ms` }}
            >
              <span className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-white to-[#e8e6e1] sm:size-16">
                {category.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={category.image}
                    alt={category.name}
                    loading="lazy"
                    className="size-full object-contain p-1 transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <CategoryIcon icon={category.icon} size={24} className="text-ink/40" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <CategoryIcon icon={category.icon} size={13} className="shrink-0 text-orange-bright" />
                  <span className="truncate font-display text-[13px] font-extrabold leading-tight text-white">
                    {category.name}
                  </span>
                </span>
                <span className="mt-0.5 block text-[11px] text-white/40">
                  {category.product_count.toLocaleString("es-CO")} productos
                </span>
              </span>
              <Icon.chevronRight
                size={15}
                className="shrink-0 text-white/20 transition group-hover:translate-x-0.5 group-hover:text-gold"
              />
            </Link>
          ))}
        </div>
      </Section>
    ) : null,

    featured: (
      <ProductSection
        key="featured"
        id="destacados"
        eyebrow="Selección"
        title={settings.sections.find((s) => s.id === "featured")?.title ?? "Selección LAZER"}
        subtitle={settings.sections.find((s) => s.id === "featured")?.subtitle}
        products={featured}
        href="/catalogo"
        hrefLabel="Ver más"
      />
    ),

    offers: offers.length ? (
      <ProductSection
        key="offers"
        id="ofertas"
        eyebrow="Ahorra"
        title={settings.sections.find((s) => s.id === "offers")?.title ?? "Ofertas especiales"}
        subtitle={settings.sections.find((s) => s.id === "offers")?.subtitle}
        products={offers}
        href="/catalogo?offers=1"
        hrefLabel="Todas las ofertas"
      />
    ) : null,

    bestsellers: bestsellers.length ? (
      <ProductSection
        key="bestsellers"
        id="mas-vendidos"
        eyebrow="Favoritos"
        title={settings.sections.find((s) => s.id === "bestsellers")?.title ?? "Los más pedidos"}
        subtitle={settings.sections.find((s) => s.id === "bestsellers")?.subtitle}
        products={bestsellers}
        href="/catalogo"
      />
    ) : null,

    new: fresh.length ? (
      <ProductSection
        key="new"
        id="novedades"
        eyebrow="Recién llegados"
        title={settings.sections.find((s) => s.id === "new")?.title ?? "Novedades"}
        subtitle={settings.sections.find((s) => s.id === "new")?.subtitle}
        products={fresh}
        href="/catalogo?new=1"
        hrefLabel="Ver novedades"
      />
    ) : null,

    recommended: recommended.length ? (
      <ProductSection
        key="recommended"
        id="recomendados"
        eyebrow="Para ti"
        title={settings.sections.find((s) => s.id === "recommended")?.title ?? "También te puede interesar"}
        subtitle={settings.sections.find((s) => s.id === "recommended")?.subtitle}
        products={recommended}
        href="/catalogo"
      />
    ) : null,

    benefits: (
      <section key="benefits" id="beneficios" className="shell py-10 sm:py-12">
        <Reveal>
          <SectionHeader
            eyebrow="Por qué LAZER"
            title={settings.sections.find((s) => s.id === "benefits")?.title ?? "Compra con confianza"}
            subtitle={settings.sections.find((s) => s.id === "benefits")?.subtitle}
            align="center"
          />
        </Reveal>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {settings.trust.items.slice(0, 4).map((item, index) => {
            const map = { shield: Icon.shield, truck: Icon.truck, tag: Icon.tag, chat: Icon.chat } as const;
            const Cmp = map[item.icon as keyof typeof map] ?? Icon.spark;
            return (
              <Reveal key={item.title} delay={index * 90}>
                <div className="card h-full p-5">
                  <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-orange-bright/20 to-gold/10 text-gold ring-1 ring-inset ring-white/10">
                    <Cmp size={20} />
                  </span>
                  <h3 className="mt-4 font-display text-[15px] font-extrabold text-white">{item.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-white/45">{item.text}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>
    ),

    whatsapp: (
      <section key="whatsapp" className="shell py-10 sm:py-12">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(120deg,#1a1005_0%,#120e0a_45%,#0c0c0e_100%)] p-7 sm:p-10 lg:p-14">
            <div className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-orange-bright/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 size-56 rounded-full bg-gold/10 blur-3xl" />
            <div className="relative grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-center">
              <div>
                <span className="eyebrow">
                  <Icon.whatsapp size={13} /> Atención personalizada
                </span>
                <h2 className="display-2 mt-3 max-w-lg text-white">
                  {settings.sections.find((s) => s.id === "whatsapp")?.title ?? "¿Necesitas asesoría?"}
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-white/50">
                  {settings.sections.find((s) => s.id === "whatsapp")?.subtitle ??
                    "Escríbenos por WhatsApp y te ayudamos a elegir"}
                </p>
              </div>
              <div className="flex flex-col gap-2.5 lg:items-end">
                <a
                  href={`https://wa.me/${settings.store.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                    `Hola ${settings.store.name}, necesito asesoría para una compra.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track({ type: "whatsapp_click", meta: { from: "home_block" } })}
                  className="btn btn-primary btn-lg w-full lg:w-auto"
                >
                  <Icon.whatsapp size={18} />
                  Escribir por WhatsApp
                </a>
                <p className="text-center text-[11px] uppercase tracking-[0.16em] text-white/35 lg:text-right">
                  {settings.store.hours}
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    ),
  };

  return (
    <>
      <div className="relative overflow-hidden border-y border-white/5 bg-[#0b0b0d] py-2.5">
        <div className="marquee-track gap-10 whitespace-nowrap">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center gap-10">
              {[
                "Importadores directos",
                "Precio por unidad",
                "Envío 24 – 48 h",
                "Garantía 3 meses",
                "Pago contraentrega",
                `${counts.active.toLocaleString("es-CO")} referencias`,
                "Bogotá · Colombia",
              ].map((text) => (
                <span
                  key={`${copy}-${text}`}
                  className="inline-flex items-center gap-3 font-display text-[11px] font-extrabold uppercase tracking-[0.22em] text-white/30"
                >
                  <span className="size-1 rounded-full bg-gold/60" />
                  {text}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {settings.sections
        .filter((section) => section.enabled)
        .map((section) => (
          <div key={section.id}>{renderers[section.id] ?? null}</div>
        ))}

      {secondary.length ? (
        <section className="shell grid gap-3 py-8 sm:grid-cols-2">
          {secondary.slice(0, 2).map((banner, index) => (
            <Reveal key={banner.id} delay={index * 100}>
              <Link
                href={banner.cta_url || "/catalogo"}
                className="group relative flex h-full min-h-[180px] items-center overflow-hidden rounded-3xl border border-white/10 bg-[linear-gradient(120deg,#141414,#1d1206)] p-6"
              >
                <div className="relative z-10 max-w-[60%]">
                  {banner.tag ? <span className="badge badge-soft mb-2">{banner.tag}</span> : null}
                  <h3 className="display-3 text-white">{banner.title}</h3>
                  {banner.subtitle ? <p className="mt-2 text-[13px] text-white/45">{banner.subtitle}</p> : null}
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-gold">
                    {banner.cta_label || "Ver más"} <Icon.arrowRight size={13} />
                  </span>
                </div>
                {banner.image_desktop ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={banner.image_desktop}
                    alt={banner.title}
                    loading="lazy"
                    className="absolute -right-4 bottom-0 h-[130%] w-auto object-contain opacity-70 transition-transform duration-500 group-hover:scale-105"
                  />
                ) : null}
              </Link>
            </Reveal>
          ))}
        </section>
      ) : null}

      <div className="shell pb-6 pt-2">
        <div className="section-divider" />
      </div>
      <div className="shell flex flex-wrap items-center justify-between gap-3 pb-10 text-[11px] uppercase tracking-[0.18em] text-white/30">
        <span>Precios desde {formatCop(minPrice)} · IVA incluido</span>
        <span>{counts.active.toLocaleString("es-CO")} productos publicados</span>
      </div>
    </>
  );
}
