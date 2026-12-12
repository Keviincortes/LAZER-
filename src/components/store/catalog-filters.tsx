"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { Icon, CategoryIcon } from "@/components/ui/icons";
import { formatCop } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type CategoryNode = {
  id: number;
  slug: string;
  name: string;
  icon: string | null;
  product_count: number;
  children: { id: number; slug: string; name: string; product_count: number }[];
};

type Props = {
  categories: CategoryNode[];
  brands: { brand: string; total: number }[];
  bounds: { min: number; max: number };
  total: number;
};

export function CatalogFilters({ categories, brands, bounds, total }: Props) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(params.get("min") ?? "");
  const [maxPrice, setMaxPrice] = useState(params.get("max") ?? "");

  const buildHref = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (!value) next.delete(key);
        else next.set(key, value);
      }
      next.delete("page");
      const qs = next.toString();
      return `/catalogo${qs ? `?${qs}` : ""}`;
    },
    [params]
  );

  const apply = (patch: Record<string, string | null>) => {
    router.push(buildHref(patch), { scroll: false });
    setOpen(false);
  };

  const activeCategory = params.get("category");
  const activeBrand = params.get("brand");
  const onlyOffers = params.get("offers") === "1";
  const onlyNew = params.get("new") === "1";
  const onlyAvailable = params.get("available") === "1";
  const activeCount = useMemo(
    () =>
      ["category", "brand", "offers", "new", "available", "min", "max"].filter((key) => params.get(key)).length,
    [params]
  );

  const panel = (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="font-display text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/60">Categorías</p>
          {activeCategory ? (
            <button type="button" onClick={() => apply({ category: null })} className="text-[10px] uppercase tracking-wider text-gold">
              Quitar
            </button>
          ) : null}
        </div>
        <ul className="space-y-0.5">
          <li>
            <button
              type="button"
              onClick={() => apply({ category: null })}
              className={cn(
                "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition",
                !activeCategory ? "bg-white/8 font-bold text-gold" : "text-white/60 hover:bg-white/5 hover:text-white"
              )}
            >
              <Icon.grid size={14} /> Todas las categorías
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() => apply({ category: cat.slug })}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition",
                  activeCategory === cat.slug
                    ? "bg-white/8 font-bold text-gold"
                    : "text-white/60 hover:bg-white/5 hover:text-white"
                )}
              >
                <CategoryIcon icon={cat.icon} size={14} />
                <span className="flex-1 truncate">{cat.name}</span>
                <span className="text-[10px] text-white/25">{cat.product_count}</span>
              </button>
              {cat.children.length && (activeCategory === cat.slug || activeCategory === null) ? (
                <ul className="ml-4 border-l border-white/8 pl-2">
                  {cat.children.map((child) => (
                    <li key={child.id}>
                      <button
                        type="button"
                        onClick={() => apply({ category: child.slug })}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-[12px] transition",
                          activeCategory === child.slug ? "text-gold" : "text-white/40 hover:text-white"
                        )}
                      >
                        <span className="truncate">{child.name}</span>
                        <span className="text-[9px] text-white/20">{child.product_count}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-white/8 pt-5">
        <p className="mb-3 font-display text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/60">Precio</p>
        <div className="flex items-center gap-2">
          <input
            inputMode="numeric"
            value={minPrice}
            onChange={(event) => setMinPrice(event.target.value.replace(/\D/g, ""))}
            placeholder="Mín"
            aria-label="Precio mínimo"
            className="field text-[13px]"
          />
          <span className="text-white/30">–</span>
          <input
            inputMode="numeric"
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value.replace(/\D/g, ""))}
            placeholder="Máx"
            aria-label="Precio máximo"
            className="field text-[13px]"
          />
        </div>
        <button
          type="button"
          onClick={() => apply({ min: minPrice || null, max: maxPrice || null })}
          className="btn btn-dark btn-sm mt-2 w-full"
        >
          Aplicar rango
        </button>
        <p className="mt-2 text-[10.5px] text-white/30">
          Rango disponible {formatCop(bounds.min)} – {formatCop(bounds.max)}
        </p>
      </div>

      <div className="border-t border-white/8 pt-5">
        <p className="mb-3 font-display text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/60">
          Filtros rápidos
        </p>
        <div className="space-y-1.5">
          {[
            { key: "available", label: "Solo disponibles", active: onlyAvailable },
            { key: "offers", label: "En oferta", active: onlyOffers },
            { key: "new", label: "Novedades", active: onlyNew },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => apply({ [item.key]: item.active ? null : "1" })}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] text-white/60 transition hover:bg-white/5 hover:text-white"
            >
              {item.label}
              <span
                className={cn(
                  "grid size-4 place-items-center rounded border transition",
                  item.active ? "border-transparent bg-gradient-to-br from-orange-bright to-gold text-ink" : "border-white/20"
                )}
              >
                {item.active ? <Icon.check size={11} /> : null}
              </span>
            </button>
          ))}
        </div>
      </div>

      {brands.length > 0 ? (
        <div className="border-t border-white/8 pt-5">
          <p className="mb-3 font-display text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/60">Marcas</p>
          <div className="flex flex-wrap gap-1.5">
            {brands.slice(0, 12).map((brand) => (
              <button
                key={brand.brand}
                type="button"
                onClick={() => apply({ brand: activeBrand === brand.brand ? null : brand.brand })}
                className={cn("chip text-[11px]", activeBrand === brand.brand && "chip-active")}
              >
                {brand.brand}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {activeCount > 0 ? (
        <button type="button" onClick={() => router.push("/catalogo")} className="btn btn-ghost btn-sm w-full">
          <Icon.x size={14} /> Limpiar filtros ({activeCount})
        </button>
      ) : null}
    </div>
  );

  return (
    <>
      <aside className="sticky top-[92px] hidden h-fit max-h-[calc(100vh-120px)] w-[248px] shrink-0 overflow-y-auto pr-1 lg:block">
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <p className="font-display text-sm font-extrabold text-white">Filtros</p>
            <span className="text-[10px] uppercase tracking-widest text-white/30">{total} productos</span>
          </div>
          {panel}
        </div>
      </aside>

      <div className="mb-4 flex items-center gap-2 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="btn btn-dark btn-sm flex-1">
          <Icon.filter size={15} /> Filtros {activeCount ? `(${activeCount})` : ""}
        </button>
      </div>

      {open ? (
        <div className="fixed inset-0 z-[85] lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-[#0c0c0e]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <p className="font-display text-base font-extrabold text-white">Filtros</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar filtros"
                className="grid size-9 place-items-center rounded-full border border-white/10 text-white/70"
              >
                <Icon.x size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{panel}</div>
            <div className="border-t border-white/10 p-4">
              <button type="button" onClick={() => setOpen(false)} className="btn btn-primary w-full">
                Ver {total} productos
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function SortSelect() {
  const router = useRouter();
  const params = useSearchParams();
  const value = params.get("sort") ?? "relevancia";

  return (
    <select
      aria-label="Ordenar productos"
      value={value}
      onChange={(event) => {
        const next = new URLSearchParams(params.toString());
        if (event.target.value === "relevancia") next.delete("sort");
        else next.set("sort", event.target.value);
        next.delete("page");
        router.push(`/catalogo${next.toString() ? `?${next.toString()}` : ""}`, { scroll: false });
      }}
      className="rounded-full border border-white/12 bg-[#131316] px-3.5 py-2 text-[12.5px] font-semibold text-white/75 outline-none transition hover:border-gold/40 focus:border-gold/60"
    >
      <option value="relevancia">Relevancia</option>
      <option value="precio-asc">Menor precio</option>
      <option value="precio-desc">Mayor precio</option>
      <option value="novedades">Novedades</option>
      <option value="nombre">Nombre A-Z</option>
    </select>
  );
}
