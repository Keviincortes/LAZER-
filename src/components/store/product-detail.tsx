"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { Icon } from "@/components/ui/icons";
import { discountPercent, formatCop } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { track, whatsappLink } from "@/lib/track";

export type ProductView = {
  id: number;
  slug: string;
  name: string;
  reference: string | null;
  sku: string | null;
  brand: string | null;
  price: number;
  compareAt: number | null;
  wholesale?: number | null;
  images: { url: string; thumb: string | null; alt: string | null }[];
  blur: string | null;
  inStock: boolean;
  stock: number;
  manageStock: boolean;
  isNew: boolean;
  categoryName: string | null;
  categorySlug: string | null;
  unitsPerPack: number;
  packLabel: string | null;
  shortDescription: string | null;
};

export function ProductDetail({
  product,
  whatsapp,
  storeName,
  freeShipping,
}: {
  product: ProductView;
  whatsapp: string;
  storeName: string;
  freeShipping: number;
}) {
  const { add, toggleFavorite, isFavorite, ready } = useStore();
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [added, setAdded] = useState(false);
  const favorite = ready && isFavorite(product.id);
  const discount = discountPercent(product.price, product.compareAt);
  const maxQty = product.manageStock ? Math.max(1, product.stock) : 99;
  const images = product.images.length ? product.images : [{ url: "", thumb: null, alt: product.name }];
  const current = images[Math.min(active, images.length - 1)];

  const addItem = () => {
    add(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        reference: product.reference,
        price: product.price,
        image: product.images[0]?.thumb ?? product.images[0]?.url ?? null,
        stock: product.manageStock ? product.stock : null,
        manageStock: product.manageStock,
        maxQty,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  const waMessage = [
    `Hola ${storeName}, quiero comprar este producto:`,
    "",
    `*${product.name}*`,
    product.reference ? `Referencia: ${product.reference}` : null,
    `Cantidad: ${qty}`,
    `Precio unitario: ${formatCop(product.price)}`,
    `Total: ${formatCop(product.price * qty)}`,
    "",
    "¿Está disponible?",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-10">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-[1.5rem] border border-white/8 bg-gradient-to-br from-white via-[#f7f6f3] to-[#e8e6e1] p-3">
            <div className="relative aspect-square w-full">
              {current.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={current.url}
                  alt={current.alt || product.name}
                  className="size-full object-contain"
                  style={product.blur ? { backgroundImage: `url(${product.blur})`, backgroundSize: "cover" } : undefined}
                />
              ) : (
                <div className="grid h-full place-items-center text-ink/30">Sin imagen</div>
              )}
            </div>
            <div className="absolute left-4 top-4 flex flex-col gap-1.5">
              {discount > 0 ? <span className="badge badge-sale">-{discount}%</span> : null}
              {product.isNew ? <span className="badge badge-new bg-ink/80">Nuevo</span> : null}
              {!product.inStock ? <span className="badge badge-out bg-ink/80">Agotado</span> : null}
            </div>
            <button
              type="button"
              onClick={() => toggleFavorite(product.id)}
              aria-pressed={favorite}
              aria-label={favorite ? "Quitar de favoritos" : "Agregar a favoritos"}
              className={cn(
                "absolute right-4 top-4 grid size-10 place-items-center rounded-full transition",
                favorite
                  ? "bg-gradient-to-br from-orange-bright to-gold text-ink"
                  : "bg-white/90 text-ink/50 hover:text-orange"
              )}
            >
              <Icon.heart size={18} className={favorite ? "fill-current" : ""} />
            </button>
          </div>

          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {images.map((image, index) => (
                <button
                  key={`${image.url}-${index}`}
                  type="button"
                  onClick={() => setActive(index)}
                  className={cn(
                    "grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white p-1 transition",
                    index === active ? "border-gold" : "border-white/10 hover:border-white/30"
                  )}
                  aria-label={`Ver imagen ${index + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.thumb ?? image.url} alt="" className="size-full object-contain" loading="lazy" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {product.categoryName ? (
              <Link
                href={`/categoria/${product.categorySlug}`}
                className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/70 transition hover:border-gold/50 hover:text-gold"
              >
                {product.categoryName}
              </Link>
            ) : null}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider",
                product.inStock ? "bg-emerald-500/10 text-emerald-400" : "bg-white/5 text-white/40"
              )}
            >
              <span className={cn("size-1.5 rounded-full", product.inStock ? "bg-emerald-400" : "bg-white/30")} />
              {product.inStock ? (product.manageStock && product.stock <= 3 ? `Últimas ${product.stock} unidades` : "Disponible") : "Agotado"}
            </span>
          </div>

          <h1 className="display-2 mt-3 text-white">{product.name}</h1>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-white/40">
            {product.reference ? <span>Ref. <strong className="text-white/70">{product.reference}</strong></span> : null}
            {product.sku ? <span>SKU {product.sku}</span> : null}
            {product.brand ? <span>Marca {product.brand}</span> : null}
          </div>

          <div className="mt-5 rounded-2xl border border-white/8 bg-white/[0.025] p-5">
            <div className="flex flex-wrap items-end gap-2.5">
              <span className="price-tag text-4xl leading-none text-white">{formatCop(product.price)}</span>
              {product.compareAt && product.compareAt > product.price ? (
                <span className="text-base text-white/30 line-through">{formatCop(product.compareAt)}</span>
              ) : null}
              <span className="pb-1 text-[11px] uppercase tracking-wider text-white/35">por unidad</span>
            </div>
            {product.unitsPerPack > 1 ? (
              <p className="mt-2 text-[12px] text-white/40">
                Presentación: {product.packLabel ?? "pack"} x {product.unitsPerPack} unidades
              </p>
            ) : null}
            <p className="mt-1 text-[11.5px] text-white/35">
              Precio final con IVA incluido. Envío gratis en Bogotá desde {formatCop(freeShipping)}.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-white/12">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Disminuir cantidad"
                  className="grid size-10 place-items-center text-white/60 transition hover:text-gold"
                >
                  <Icon.minus size={15} />
                </button>
                <input
                  value={qty}
                  onChange={(event) => {
                    const next = Number(event.target.value.replace(/\D/g, ""));
                    setQty(Math.min(Math.max(1, next || 1), maxQty));
                  }}
                  inputMode="numeric"
                  aria-label="Cantidad"
                  className="w-10 bg-transparent text-center font-display text-sm font-bold text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                  aria-label="Aumentar cantidad"
                  className="grid size-10 place-items-center text-white/60 transition hover:text-gold"
                >
                  <Icon.plus size={15} />
                </button>
              </div>
              <button
                type="button"
                onClick={addItem}
                disabled={!product.inStock}
                className={cn("btn flex-1", added ? "btn-dark" : "btn-primary")}
              >
                {added ? (
                  <>
                    <Icon.check size={17} /> Agregado al carrito
                  </>
                ) : (
                  <>
                    <Icon.cart size={17} /> Agregar al carrito
                  </>
                )}
              </button>
            </div>

            <a
              href={whatsappLink(whatsapp, waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                track({
                  type: "whatsapp_click",
                  productId: product.id,
                  meta: { from: "product", qty },
                })
              }
              className="btn btn-ghost mt-2.5 w-full"
            >
              <Icon.whatsapp size={17} className="text-emerald-400" />
              Comprar por WhatsApp
            </a>

            <p className="mt-3 text-center text-[11px] text-white/30">
              Total estimado: <strong className="text-white/60">{formatCop(product.price * qty)}</strong>
            </p>
          </div>

          <ul className="mt-5 grid gap-2.5 text-[12.5px] text-white/50">
            <li className="flex items-center gap-2.5">
              <Icon.truck size={16} className="shrink-0 text-gold" />
              Envío a toda Colombia · 24 a 48 horas hábiles
            </li>
            <li className="flex items-center gap-2.5">
              <Icon.shield size={16} className="shrink-0 text-gold" />
              Garantía directa de 3 meses por defectos de fábrica
            </li>
            <li className="flex items-center gap-2.5">
              <Icon.cash size={16} className="shrink-0 text-gold" />
              Pago contraentrega o transferencia bancaria
            </li>
          </ul>

          {product.shortDescription ? (
            <p className="mt-5 text-sm leading-relaxed text-white/55">{product.shortDescription}</p>
          ) : null}
        </div>
      </div>

      {/* Barra fija móvil */}
      <div className="fixed inset-x-0 bottom-0 z-[55] border-t border-white/10 bg-[#0b0b0d]/95 px-3 py-2.5 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="shrink-0">
            <p className="price-tag text-lg leading-none">{formatCop(product.price)}</p>
            <p className="text-[10px] uppercase tracking-wider text-white/35">por unidad</p>
          </div>
          <button
            type="button"
            onClick={addItem}
            disabled={!product.inStock}
            className="btn btn-primary btn-sm flex-1"
          >
            <Icon.cart size={15} /> {added ? "Agregado" : "Agregar"}
          </button>
          <a
            href={whatsappLink(whatsapp, waMessage)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track({ type: "whatsapp_click", productId: product.id, meta: { from: "product_sticky" } })}
            aria-label="Comprar por WhatsApp"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-[#25D366] text-ink"
          >
            <Icon.whatsapp size={20} />
          </a>
        </div>
      </div>
      <div className="h-16 lg:hidden" />
    </>
  );
}
