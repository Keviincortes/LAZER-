import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/store/product-card";
import { Pagination } from "@/components/store/pagination";
import { Icon } from "@/components/ui/icons";
import { listProducts } from "@/lib/queries";
import { toCard } from "@/lib/seo";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const sp = await searchParams;
  const q = first(sp.q) ?? "";
  return {
    title: q ? `Buscar: ${q}` : "Buscar productos",
    description: `Resultados de búsqueda para ${q || "productos"} en LAZER.`,
    robots: { index: false, follow: true },
  };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const q = (first(sp.q) ?? "").trim();
  const page = first(sp.page) ?? "1";
  const result = q ? listProducts({ q, page }) : { items: [], total: 0, page: 1, pages: 1, size: 24 };

  return (
    <div className="shell py-8">
      <div className="mb-7">
        <span className="eyebrow">Búsqueda</span>
        <h1 className="display-2 mt-2 text-white">
          {q ? <>Resultados para “{q}”</> : "¿Qué estás buscando?"}
        </h1>
        <p className="mt-2 text-sm text-white/45">
          {q
            ? `${result.total.toLocaleString("es-CO")} ${result.total === 1 ? "producto encontrado" : "productos encontrados"}.`
            : "Busca por nombre, referencia, SKU o categoría desde la barra de búsqueda."}
        </p>
      </div>

      {!q ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {["Parlantes", "Audífonos", "Secadores", "Cafeteras", "Cables", "Linternas", "Planchas", "Ventiladores"].map(
            (term) => (
              <Link key={term} href={`/buscar?q=${encodeURIComponent(term)}`} className="card card-hover flex items-center justify-between p-4">
                <span className="font-display text-sm font-bold text-white">{term}</span>
                <Icon.search size={16} className="text-white/30" />
              </Link>
            )
          )}
        </div>
      ) : result.items.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="mb-3 grid size-14 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/30">
            <Icon.search size={24} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-white">Sin resultados para “{q}”</h2>
          <p className="mt-2 max-w-md text-sm text-white/45">
            Revisa la ortografía o prueba con una referencia. También puedes escribirnos y buscamos el producto por ti.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href="/catalogo" className="btn btn-primary btn-sm">
              Ver catálogo
            </Link>
            <Link href="/contacto" className="btn btn-ghost btn-sm">
              Pedir asesoría
            </Link>
          </div>
        </div>
      ) : (
        <>
          <ProductGrid products={result.items.map(toCard)} />
          <Pagination
            page={result.page}
            pages={result.pages}
            buildHref={(next) =>
              `/buscar?q=${encodeURIComponent(q)}${next > 1 ? `&page=${next}` : ""}`
            }
          />
        </>
      )}
    </div>
  );
}
