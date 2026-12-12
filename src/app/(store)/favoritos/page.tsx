"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { ProductGrid, type ProductCardData } from "@/components/store/product-card";
import { Icon } from "@/components/ui/icons";

export default function FavoritosPage() {
  const { favorites, ready } = useStore();
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready) return;
    if (!favorites.length) {
      setProducts([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/products?ids=${favorites.join(",")}`)
      .then((res) => res.json())
      .then((data: { products: ProductCardData[] }) => {
        if (!cancelled) setProducts(data.products ?? []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [favorites, ready]);

  return (
    <div className="shell py-8">
      <div className="mb-7">
        <span className="eyebrow">Tu lista</span>
        <h1 className="display-2 mt-2 text-white">Favoritos</h1>
        <p className="mt-2 text-sm text-white/45">
          Guardamos tus productos en este dispositivo. Pronto podrás sincronizarlos con tu cuenta.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card overflow-hidden">
              <div className="skeleton aspect-square w-full" />
              <div className="space-y-2 p-4">
                <div className="skeleton h-3 w-4/5 rounded" />
                <div className="skeleton h-4 w-1/2 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="mb-4 grid size-16 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/30">
            <Icon.heart size={26} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-white">Aún no tienes favoritos</h2>
          <p className="mt-2 max-w-sm text-sm text-white/45">
            Toca el corazón en cualquier producto para guardarlo y encontrarlo aquí después.
          </p>
          <Link href="/catalogo" className="btn btn-primary btn-sm mt-5">
            Explorar catálogo
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm text-white/50">{products.length} productos guardados</p>
            <Link href="/catalogo" className="text-xs font-bold uppercase tracking-widest text-gold hover:text-white">
              Seguir explorando →
            </Link>
          </div>
          <ProductGrid products={products} />
        </>
      )}
    </div>
  );
}
