"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { Icon } from "@/components/ui/icons";
import { formatCop, discountPercent } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export type ProductCardData = {
  id: number;
  slug: string;
  name: string;
  reference: string | null;
  price: number;
  compareAt: number | null;
  image: string | null;
  blur: string | null;
  inStock: boolean;
  isNew: boolean;
  stock: number;
  manageStock: boolean;
  categoryName: string | null;
  unitsPerPack: number;
  packLabel: string | null;
};

export function ProductCard({ product, compact = false }: { product: ProductCardData; compact?: boolean }) {
  const { add, toggleFavorite, isFavorite, ready } = useStore();
  const [added, setAdded] = useState(false);
  const favorite = ready && isFavorite(product.id);
  const discount = discountPercent(product.price, product.compareAt);
  const maxQty = product.manageStock ? Math.max(0, product.stock) : 99;

  const handleAdd = (event: React.MouseEvent) => {
    event.preventDefault();
    if (!product.inStock) return;
    add(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        reference: product.reference,
        price: product.price,
        image: product.image,
        stock: product.manageStock ? product.stock : null,
        manageStock: product.manageStock,
        maxQty,
      },
      1
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1400);
  };

  return (
    <article className={cn("card card-hover group flex flex-col overflow-hidden", compact && "rounded-2xl")}>
      <div className="relative">
        <Link
          href={`/producto/${product.slug}`}
          className="product-media block aspect-square w-full"
          aria-label={product.name}
        >
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              width={600}
              height={600}
              style={product.blur ? { backgroundImage: `url(${product.blur})`, backgroundSize: "cover" } : undefined}
              className="size-full object-contain p-2"
            />
          ) : (
            <span className="text-xs text-ink/40">Sin imagen</span>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {discount > 0 ? <span className="badge badge-sale">-{discount}%</span> : null}
          {product.isNew && discount === 0 ? <span className="badge badge-new">Nuevo</span> : null}
          {!product.inStock ? <span className="badge badge-out">Agotado</span> : null}
        </div>

        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={favorite ? "Quitar de favoritos" : "Agregar a favoritos"}
          aria-pressed={favorite}
          className={cn(
            "absolute right-3 top-3 grid size-9 place-items-center rounded-full border backdrop-blur transition",
            favorite
              ? "border-transparent bg-gradient-to-br from-orange-bright to-gold text-ink"
              : "border-black/10 bg-white/85 text-ink/60 hover:border-orange/40 hover:text-orange"
          )}
        >
          <Icon.heart size={16} className={favorite ? "fill-current" : ""} />
        </button>

        <div className="absolute inset-x-2.5 bottom-2.5 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 max-lg:translate-y-0 max-lg:opacity-100">
          <button
            type="button"
            onClick={handleAdd}
            disabled={!product.inStock}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-full px-3 py-2.5 font-display text-[11px] font-extrabold uppercase tracking-[0.1em] shadow-lg transition",
              product.inStock
                ? "bg-ink text-white hover:bg-gradient-to-r hover:from-orange-bright hover:to-gold hover:text-ink"
                : "cursor-not-allowed bg-white/70 text-ink/40"
            )}
          >
            {added ? (
              <>
                <Icon.check size={14} /> Agregado
              </>
            ) : product.inStock ? (
              <>
                <Icon.cart size={14} /> Agregar
              </>
            ) : (
              "Agotado"
            )}
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/35">
          {product.categoryName ?? "LAZER"}
        </span>
        <Link
          href={`/producto/${product.slug}`}
          className="line-clamp-2 font-display text-[13.5px] font-bold leading-snug text-white transition group-hover:text-gold"
        >
          {product.name}
        </Link>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="leading-none">
            <div className="flex items-baseline gap-1.5">
              <span className="price-tag text-[17px] text-white">{formatCop(product.price)}</span>
              {product.compareAt && product.compareAt > product.price ? (
                <span className="text-[11px] text-white/35 line-through">{formatCop(product.compareAt)}</span>
              ) : null}
            </div>
            <span className="mt-1 block text-[10px] uppercase tracking-wider text-white/30">
              Unidad{product.unitsPerPack > 1 ? ` · pack x${product.unitsPerPack}` : ""}
            </span>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider",
              product.inStock ? "bg-emerald-500/10 text-emerald-400" : "bg-white/5 text-white/40"
            )}
          >
            {product.inStock ? "Disponible" : "Agotado"}
          </span>
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
