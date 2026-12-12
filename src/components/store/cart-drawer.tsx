"use client";

import Link from "next/link";
import { useStore } from "@/components/store/store-provider";
import { Icon } from "@/components/ui/icons";
import { formatCop } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export function CartDrawer({ freeOver = 0 }: { freeOver?: number }) {
  const { items, open, setOpen, remove, setQty, subtotal, count } = useStore();
  const missing = freeOver > 0 ? Math.max(0, freeOver - subtotal) : 0;
  const progress = freeOver > 0 ? Math.min(100, (subtotal / freeOver) * 100) : 0;

  return (
    <div className={cn("fixed inset-0 z-[90]", open ? "pointer-events-auto" : "pointer-events-none")}>
      <div
        className={cn(
          "absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0"
        )}
        onClick={() => setOpen(false)}
      />
      <aside
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-white/10 bg-[#0b0b0d] shadow-2xl transition-transform duration-300",
          open ? "translate-x-0" : "translate-x-full"
        )}
        aria-label="Carrito de compras"
        aria-hidden={!open}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="font-display text-lg font-extrabold text-white">Tu pedido</p>
            <p className="text-[11px] uppercase tracking-widest text-white/40">
              {count} {count === 1 ? "producto" : "productos"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar carrito"
            className="grid size-9 place-items-center rounded-full border border-white/10 text-white/70 transition hover:border-gold/50 hover:text-gold"
          >
            <Icon.x size={18} />
          </button>
        </div>

        {freeOver > 0 && items.length > 0 ? (
          <div className="border-b border-white/10 px-5 py-3">
            <p className="text-[11px] text-white/60">
              {missing > 0 ? (
                <>
                  Te faltan <strong className="text-gold">{formatCop(missing)}</strong> para envío gratis en Bogotá
                </>
              ) : (
                <span className="font-semibold text-emerald-400">¡Tienes envío gratis en Bogotá!</span>
              )}
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-bright to-gold transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="mb-4 grid size-16 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/30">
                <Icon.cart size={28} />
              </span>
              <p className="font-display text-base font-bold text-white">Tu carrito está vacío</p>
              <p className="mt-1 max-w-[16rem] text-sm text-white/45">
                Explora el catálogo y agrega los productos que te interesan.
              </p>
              <Link href="/catalogo" onClick={() => setOpen(false)} className="btn btn-primary mt-5">
                Ver catálogo
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li key={`${item.id}-${item.variant ?? ""}`} className="flex gap-3 rounded-2xl border border-white/8 bg-white/[0.02] p-2.5">
                  <Link
                    href={`/producto/${item.slug}`}
                    onClick={() => setOpen(false)}
                    className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-white"
                  >
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} className="size-full object-contain" />
                    ) : null}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/producto/${item.slug}`}
                        onClick={() => setOpen(false)}
                        className="line-clamp-2 text-[13px] font-semibold leading-tight text-white hover:text-gold"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => remove(item.id)}
                        aria-label={`Quitar ${item.name}`}
                        className="shrink-0 text-white/30 transition hover:text-red-400"
                      >
                        <Icon.trash size={15} />
                      </button>
                    </div>
                    <p className="mt-0.5 text-[11px] text-white/40">{formatCop(item.price)} c/u</p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-full border border-white/10">
                        <button
                          type="button"
                          onClick={() => setQty(item.id, item.qty - 1)}
                          aria-label="Disminuir cantidad"
                          className="grid size-7 place-items-center text-white/70 transition hover:text-gold"
                        >
                          <Icon.minus size={13} />
                        </button>
                        <span className="w-6 text-center text-[13px] font-bold text-white">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => setQty(item.id, item.qty + 1)}
                          aria-label="Aumentar cantidad"
                          className="grid size-7 place-items-center text-white/70 transition hover:text-gold"
                        >
                          <Icon.plus size={13} />
                        </button>
                      </div>
                      <span className="price-tag text-sm">{formatCop(item.price * item.qty)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 ? (
          <div className="border-t border-white/10 bg-[#0d0d0f] px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-white/60">Subtotal</span>
              <span className="price-tag text-xl">{formatCop(subtotal)}</span>
            </div>
            <p className="mt-1 text-[11px] text-white/35">El envío se calcula según tu ciudad en el siguiente paso.</p>
            <Link
              href="/checkout"
              onClick={() => setOpen(false)}
              className="btn btn-primary mt-3 w-full"
            >
              Finalizar pedido
              <Icon.arrowRight size={16} />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-2 w-full text-center text-xs font-semibold uppercase tracking-widest text-white/45 transition hover:text-white"
            >
              Seguir comprando
            </button>
          </div>
        ) : null}
      </aside>
    </div>
  );
}
