import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/store/product-card";
import { CatalogFilters, SortSelect } from "@/components/store/catalog-filters";
import { ActiveFilterChips, Breadcrumbs, Pagination } from "@/components/store/pagination";
import { Icon } from "@/components/ui/icons";
import { getBrands, getCategoryTree, getPriceBounds, listProducts } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { toCard } from "@/lib/seo";
import type { CatalogQuery } from "@/lib/types";
import { formatCop } from "@/lib/pricing";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function buildQuery(sp: SearchParams): CatalogQuery {
  return {
    q: first(sp.q),
    category: first(sp.category),
    min: first(sp.min),
    max: first(sp.max),
    available: first(sp.available),
    offers: first(sp.offers),
    new: first(sp.new),
    brand: first(sp.brand),
    sort: first(sp.sort),
    page: first(sp.page),
  };
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const sp = await searchParams;
  const result = listProducts(buildQuery(sp));
  const settings = getSettings();
  const title = result.total
    ? `Catálogo · ${result.total.toLocaleString("es-CO")} productos`
    : "Catálogo de productos";
  return {
    title,
    description: `Explora ${result.total.toLocaleString("es-CO")} productos de ${
      settings.store.name
    }: tecnología, accesorios, belleza y hogar. Precios por unidad y envíos a toda Colombia.`,
    alternates: { canonical: "/catalogo" },
  };
}

export default async function CatalogoPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const query = buildQuery(sp);
  const result = listProducts(query);
  const tree = getCategoryTree();
  const brands = getBrands();
  const bounds = getPriceBounds();

  const buildHref = (patch: Record<string, string | null>, page?: number) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value && key !== "page") next.set(key, value);
    }
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    if (page && page > 1) next.set("page", String(page));
    else next.delete("page");
    const qs = next.toString();
    return `/catalogo${qs ? `?${qs}` : ""}`;
  };

  const chips: { label: string; href: string }[] = [];
  if (query.q) chips.push({ label: `“${query.q}”`, href: buildHref({ q: null }) });
  if (query.category) {
    const cat = tree.find((c) => c.slug === query.category) ?? tree.flatMap((c) => c.children).find((c) => c.slug === query.category);
    chips.push({ label: cat?.name ?? query.category, href: buildHref({ category: null }) });
  }
  if (query.brand) chips.push({ label: query.brand, href: buildHref({ brand: null }) });
  if (query.min || query.max) {
    chips.push({
      label: `${query.min ? formatCop(Number(query.min)) : "0"} – ${query.max ? formatCop(Number(query.max)) : "sin límite"}`,
      href: buildHref({ min: null, max: null }),
    });
  }
  if (query.offers === "1") chips.push({ label: "En oferta", href: buildHref({ offers: null }) });
  if (query.new === "1") chips.push({ label: "Novedades", href: buildHref({ new: null }) });
  if (query.available === "1") chips.push({ label: "Disponibles", href: buildHref({ available: null }) });

  return (
    <div className="shell py-6 sm:py-8">
      <Breadcrumbs items={[{ name: "Catálogo" }]} />

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">Tienda LAZER</span>
          <h1 className="display-2 mt-2 text-white">
            {query.q ? "Resultados de búsqueda" : "Catálogo completo"}
          </h1>
          <p className="mt-2 text-sm text-white/45">
            {result.total.toLocaleString("es-CO")} {result.total === 1 ? "producto" : "productos"}
            {" · "}Precios por unidad, sin mínimos de compra.
          </p>
        </div>
        <SortSelect />
      </div>

      <div className="flex gap-6">
        <CatalogFilters categories={tree} brands={brands} bounds={bounds} total={result.total} />

        <div className="min-w-0 flex-1">
          <ActiveFilterChips chips={chips} />

          {result.items.length === 0 ? (
            <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="mb-4 grid size-14 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/30">
                <Icon.search size={24} />
              </span>
              <h2 className="font-display text-lg font-extrabold text-white">No encontramos productos con esos filtros</h2>
              <p className="mt-2 max-w-md text-sm text-white/45">
                Prueba quitando algunos filtros o escríbenos por WhatsApp: podemos conseguir la referencia que buscas.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <Link href="/catalogo" className="btn btn-primary btn-sm">
                  Ver todo el catálogo
                </Link>
                <Link href="/contacto" className="btn btn-ghost btn-sm">
                  Contactar asesor
                </Link>
              </div>
            </div>
          ) : (
            <>
              <ProductGrid products={result.items.map(toCard)} />
              <Pagination page={result.page} pages={result.pages} buildHref={(page) => buildHref({}, page)} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
