"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, CategoryIcon } from "@/components/ui/icons";
import { useStore } from "@/components/store/store-provider";
import { formatCop } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { track, whatsappLink } from "@/lib/track";

export type HeaderCategory = {
  id: number;
  slug: string;
  name: string;
  icon: string | null;
  product_count: number;
  children: { id: number; slug: string; name: string; product_count: number }[];
};

type SearchResult = {
  id: number;
  name: string;
  slug: string;
  price: number;
  image: string | null;
  reference: string | null;
};

export function Header({
  store,
  categories,
  promo,
}: {
  store: { name: string; logo: string; whatsapp: string; tagline: string };
  categories: HeaderCategory[];
  promo: { enabled: boolean; text: string; link: string };
}) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { count, favorites, setOpen } = useStore();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setMegaOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, [searchOpen]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as { products: SearchResult[] };
        setResults(data.products ?? []);
      } catch {
        /* cancelado */
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    track({ type: "search", meta: { q: term } });
    setSearchOpen(false);
    router.push(`/buscar?q=${encodeURIComponent(term)}`);
  };

  const openSearch = () => {
    setSearchOpen(true);
    setQuery(searchParams.get("q") ?? "");
  };

  const waHref = whatsappLink(
    store.whatsapp,
    `Hola ${store.name}, quiero información sobre sus productos.`
  );

  return (
    <>
      {promo.enabled && promo.text ? (
        <div className="relative z-40 overflow-hidden border-b border-white/5 bg-gradient-to-r from-[#1a0f05] via-[#241305] to-[#1a0f05]">
          <div className="shell flex items-center justify-center gap-2 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-200/90 sm:text-xs">
            <Icon.spark size={14} className="text-gold" />
            <Link href={promo.link || "/catalogo"} className="hover:text-white">
              {promo.text}
            </Link>
          </div>
        </div>
      ) : null}

      <header
        className={cn(
          "sticky top-0 z-50 transition-all duration-300",
          scrolled
            ? "border-b border-white/10 bg-[#0a0a0b]/85 backdrop-blur-xl shadow-[0_18px_40px_-30px_rgba(0,0,0,0.9)]"
            : "border-b border-transparent bg-[#0a0a0b]/40 backdrop-blur-md"
        )}
      >
        <div className="shell flex h-[68px] items-center gap-3 lg:h-[76px] lg:gap-6">
          <button
            type="button"
            aria-label="Abrir menú"
            onClick={() => setMenuOpen(true)}
            className="grid size-10 place-items-center rounded-full border border-white/10 text-white/80 transition hover:border-gold/50 hover:text-gold lg:hidden"
          >
            <Icon.menu size={20} />
          </button>

          <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label={`${store.name} inicio`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={store.logo}
              alt={`${store.name} — ${store.tagline}`}
              width={132}
              height={53}
              className="h-9 w-auto transition-transform duration-300 group-hover:scale-[1.03] sm:h-10 lg:h-11"
            />
            <span className="sr-only">{store.name}</span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navegación principal">
            <Link
              href="/catalogo"
              className="rounded-full px-3 py-2 text-[13px] font-semibold text-white/75 transition hover:bg-white/5 hover:text-white"
            >
              Tienda
            </Link>
            <div
              className="relative"
              onMouseEnter={() => setMegaOpen(true)}
              onMouseLeave={() => setMegaOpen(false)}
            >
              <button
                type="button"
                onClick={() => setMegaOpen((v) => !v)}
                aria-expanded={megaOpen}
                className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold text-white/75 transition hover:bg-white/5 hover:text-white"
              >
                Categorías
                <Icon.chevronDown size={14} className={cn("transition", megaOpen && "rotate-180")} />
              </button>
              {megaOpen ? (
                <div className="absolute left-1/2 top-full w-[720px] -translate-x-1/2 pt-3">
                  <div className="glass rounded-3xl p-5 shadow-2xl">
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                      {categories.slice(0, 8).map((cat) => (
                        <div key={cat.id} className="py-1.5">
                          <Link
                            href={`/categoria/${cat.slug}`}
                            className="flex items-center gap-2 text-sm font-bold text-white transition hover:text-gold"
                          >
                            <CategoryIcon icon={cat.icon} size={16} className="text-orange-bright" />
                            {cat.name}
                            <span className="text-[11px] font-medium text-white/40">{cat.product_count}</span>
                          </Link>
                          {cat.children.length ? (
                            <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-1 pl-6">
                              {cat.children.slice(0, 4).map((child) => (
                                <Link
                                  key={child.id}
                                  href={`/categoria/${child.slug}`}
                                  className="text-[12px] text-white/50 transition hover:text-gold"
                                >
                                  {child.name}
                                </Link>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                      <Link href="/catalogo" className="text-xs font-bold uppercase tracking-widest text-gold hover:text-white">
                        Ver todo el catálogo →
                      </Link>
                      <span className="text-[11px] text-white/40">Precios por unidad · Envíos a Colombia</span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            <Link
              href="/catalogo?offers=1"
              className="rounded-full px-3 py-2 text-[13px] font-semibold text-white/75 transition hover:bg-white/5 hover:text-white"
            >
              Ofertas
            </Link>
            <Link
              href="/catalogo?new=1"
              className="rounded-full px-3 py-2 text-[13px] font-semibold text-white/75 transition hover:bg-white/5 hover:text-white"
            >
              Novedades
            </Link>
            <Link
              href="/nosotros"
              className="rounded-full px-3 py-2 text-[13px] font-semibold text-white/75 transition hover:bg-white/5 hover:text-white"
            >
              Nosotros
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={openSearch}
              className="hidden h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] pl-3.5 pr-4 text-[13px] text-white/50 transition hover:border-gold/40 hover:text-white md:flex"
              aria-label="Buscar productos"
            >
              <Icon.search size={16} />
              <span>Buscar productos…</span>
              <kbd className="ml-2 rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-white/35">/</kbd>
            </button>

            <button
              type="button"
              onClick={openSearch}
              aria-label="Buscar"
              className="grid size-10 place-items-center rounded-full border border-white/10 text-white/75 transition hover:border-gold/50 hover:text-gold md:hidden"
            >
              <Icon.search size={18} />
            </button>

            <Link
              href="/favoritos"
              aria-label="Favoritos"
              className="relative hidden size-10 place-items-center rounded-full border border-white/10 text-white/75 transition hover:border-gold/50 hover:text-gold sm:grid"
            >
              <Icon.heart size={18} />
              {favorites.length > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid size-4 place-items-center rounded-full bg-gold text-[9px] font-extrabold text-ink">
                  {favorites.length}
                </span>
              ) : null}
            </Link>

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`Abrir carrito${count ? ` (${count} productos)` : ""}`}
              className="relative grid size-10 place-items-center rounded-full border border-white/10 text-white/80 transition hover:border-gold/50 hover:text-gold"
            >
              <Icon.cart size={18} />
              {count > 0 ? (
                <span className="absolute -right-0.5 -top-0.5 grid min-w-4 place-items-center rounded-full bg-gradient-to-br from-orange-bright to-gold px-1 text-[9px] font-extrabold text-ink">
                  {count}
                </span>
              ) : null}
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track({ type: "whatsapp_click", meta: { from: "header" } })}
              className="btn btn-primary ml-1 hidden lg:inline-flex"
            >
              <Icon.whatsapp size={16} />
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* Overlay de búsqueda */}
      {searchOpen ? (
        <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-sm sm:pt-28">
          <button
            type="button"
            aria-label="Cerrar búsqueda"
            className="absolute inset-0 cursor-default"
            onClick={() => setSearchOpen(false)}
          />
          <div className="relative z-10 w-full max-w-2xl rise-in">
            <form onSubmit={submitSearch} className="glass flex items-center gap-3 rounded-2xl px-5 py-3.5">
              <Icon.search size={20} className="text-gold" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Busca por nombre, referencia o categoría…"
                className="w-full bg-transparent text-base text-white outline-none placeholder:text-white/35"
                aria-label="Buscar productos"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="text-white/50 hover:text-white">
                <Icon.x size={18} />
              </button>
            </form>
            <div className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#111113]/95">
              {query.trim().length < 2 ? (
                <div className="p-5">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-white/40">
                    Búsquedas frecuentes
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {["Parlantes", "Audífonos", "Secadores", "Air fryer", "Cables", "Linternas"].map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="chip"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              ) : searching && results.length === 0 ? (
                <div className="p-5 text-sm text-white/50">Buscando…</div>
              ) : results.length === 0 ? (
                <div className="p-5 text-sm text-white/50">
                  Sin resultados para “{query}”. Prueba con otra referencia o{" "}
                  <a href={waHref} target="_blank" rel="noopener noreferrer" className="text-gold underline">
                    pregúntanos por WhatsApp
                  </a>
                  .
                </div>
              ) : (
                <ul className="max-h-[60vh] overflow-y-auto">
                  {results.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/producto/${item.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-white/5"
                      >
                        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white">
                          {item.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.image} alt={item.name} className="size-full object-contain" loading="lazy" />
                          ) : null}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-white">{item.name}</span>
                          <span className="block text-[11px] text-white/40">
                            Ref. {item.reference || "—"}
                          </span>
                        </span>
                        <span className="price-tag text-sm text-gold">{formatCop(item.price)}</span>
                      </Link>
                    </li>
                  ))}
                  <li className="border-t border-white/10">
                    <button
                      type="button"
                      onClick={submitSearch}
                      className="w-full px-4 py-3 text-left text-xs font-bold uppercase tracking-widest text-gold hover:bg-white/5"
                    >
                      Ver todos los resultados →
                    </button>
                  </li>
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Menú móvil */}
      <div
        className={cn(
          "fixed inset-0 z-[80] lg:hidden",
          menuOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
        aria-hidden={!menuOpen}
      >
        <div
          className={cn(
            "absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300",
            menuOpen ? "opacity-100" : "opacity-0"
          )}
          onClick={() => setMenuOpen(false)}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col border-r border-white/10 bg-[#0c0c0e] transition-transform duration-300",
            menuOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={store.logo} alt={store.name} className="h-8 w-auto" />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Cerrar menú"
              className="grid size-9 place-items-center rounded-full border border-white/10 text-white/70"
            >
              <Icon.x size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">
            <div className="grid grid-cols-2 gap-2">
              <Link href="/catalogo" className="btn btn-ghost btn-sm">
                Ver tienda
              </Link>
              <Link href="/favoritos" className="btn btn-ghost btn-sm">
                Favoritos {favorites.length ? `(${favorites.length})` : ""}
              </Link>
            </div>
            <p className="mt-6 mb-2 text-[11px] font-bold uppercase tracking-[0.2em] text-white/35">Categorías</p>
            <ul className="space-y-1">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/categoria/${cat.slug}`}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-white/85 transition hover:bg-white/5 hover:text-gold"
                  >
                    <span className="flex items-center gap-2.5">
                      <CategoryIcon icon={cat.icon} size={17} className="text-orange-bright" />
                      {cat.name}
                    </span>
                    <span className="text-[11px] text-white/35">{cat.product_count}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 space-y-1 border-t border-white/10 pt-4">
              <Link href="/catalogo?offers=1" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-white/85">
                Ofertas
              </Link>
              <Link href="/catalogo?new=1" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-white/85">
                Novedades
              </Link>
              <Link href="/nosotros" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-white/85">
                Nosotros
              </Link>
              <Link href="/contacto" className="block rounded-xl px-3 py-2.5 text-sm font-semibold text-white/85">
                Contacto
              </Link>
            </div>
          </div>
          <div className="border-t border-white/10 p-5">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track({ type: "whatsapp_click", meta: { from: "mobile_menu" } })}
              className="btn btn-primary w-full"
            >
              <Icon.whatsapp size={17} />
              Escríbenos por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
