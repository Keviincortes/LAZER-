import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/store/product-card";
import { CatalogFilters, SortSelect } from "@/components/store/catalog-filters";
import { Breadcrumbs, Pagination } from "@/components/store/pagination";
import { CategoryIcon, Icon } from "@/components/ui/icons";
import {
  getBrands,
  getCategoryBySlug,
  getCategoryTree,
  getPriceBounds,
  listProducts,
} from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { toCard } from "@/lib/seo";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { slug: string };
type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: "Categoría no encontrada" };
  const settings = getSettings();
  const page = Number(first(sp.page) ?? 1);
  const suffix = page > 1 ? ` · Página ${page}` : "";
  return {
    title: category.seo_title || `${category.name}${suffix}`,
    description:
      category.seo_description ||
      `Compra ${category.name.toLowerCase()} en ${settings.store.name}. Precios por unidad, productos disponibles y envío a toda Colombia.${
        category.description ? ` ${category.description}` : ""
      }`,
    alternates: { canonical: `/categoria/${category.slug}` },
    openGraph: {
      title: `${category.name} | ${settings.store.name}`,
      description: category.seo_description || `Catálogo de ${category.name} en ${settings.store.name}.`,
      url: `/categoria/${category.slug}`,
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = getCategoryBySlug(slug);
  if (!category || !category.active) notFound();

  const tree = getCategoryTree();
  const node = tree.find((item) => item.slug === slug);
  const parent = node ? null : tree.find((item) => item.children.some((child) => child.slug === slug));
  const children = node?.children ?? [];
  const parentCategory: Category | null = parent ?? null;

  const query = {
    category: slug,
    min: first(sp.min),
    max: first(sp.max),
    available: first(sp.available),
    offers: first(sp.offers),
    new: first(sp.new),
    brand: first(sp.brand),
    sort: first(sp.sort),
    page: first(sp.page),
  };
  const result = listProducts(query);
  const brands = getBrands();
  const bounds = getPriceBounds();

  const buildHref = (page: number) => {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value && key !== "page") next.set(key, value);
    }
    if (page > 1) next.set("page", String(page));
    const qs = next.toString();
    return `/categoria/${slug}${qs ? `?${qs}` : ""}`;
  };

  return (
    <div className="shell py-6 sm:py-8">
      <Breadcrumbs
        items={[
          ...(parentCategory ? [{ name: parentCategory.name, href: `/categoria/${parentCategory.slug}` }] : []),
          { name: category.name },
        ]}
      />

      <div className="relative mb-6 overflow-hidden rounded-[1.5rem] border border-white/8 bg-[linear-gradient(120deg,#17140f_0%,#101012_60%,#0c0c0e_100%)] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-orange-bright/15 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="grid size-10 place-items-center rounded-xl bg-white/[0.06] text-gold">
                <CategoryIcon icon={category.icon} size={20} />
              </span>
              {parentCategory ? (
                <Link href={`/categoria/${parentCategory.slug}`} className="text-[11px] uppercase tracking-widest text-white/40 hover:text-gold">
                  {parentCategory.name}
                </Link>
              ) : (
                <span className="text-[11px] uppercase tracking-widest text-white/40">Categoría</span>
              )}
            </div>
            <h1 className="display-2 mt-3 text-white">{category.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-white/45">
              {category.description ||
                `${result.total.toLocaleString("es-CO")} productos de ${category.name.toLowerCase()} con precio por unidad y envío a toda Colombia.`}
            </p>
          </div>
          <SortSelect />
        </div>

        {children.length ? (
          <div className="relative mt-5 flex flex-wrap gap-1.5">
            {children.map((child) => (
              <Link key={child.id} href={`/categoria/${child.slug}`} className="chip text-[11.5px]">
                {child.name}
                <span className="text-[9px] text-white/30">{child.product_count}</span>
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex gap-6">
        <CatalogFilters categories={tree} brands={brands} bounds={bounds} total={result.total} />
        <div className="min-w-0 flex-1">
          {result.items.length === 0 ? (
            <div className="card flex flex-col items-center px-6 py-16 text-center">
              <span className="mb-3 grid size-14 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/30">
                <Icon.box size={24} />
              </span>
              <h2 className="font-display text-lg font-extrabold text-white">Todavía no hay productos aquí</h2>
              <p className="mt-2 max-w-sm text-sm text-white/45">
                Estamos surtiendo esta categoría. Escríbenos y te avisamos cuando llegue stock.
              </p>
              <Link href="/catalogo" className="btn btn-primary btn-sm mt-5">
                Ver todo el catálogo
              </Link>
            </div>
          ) : (
            <>
              <ProductGrid products={result.items.map(toCard)} />
              <Pagination page={result.page} pages={result.pages} buildHref={buildHref} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
