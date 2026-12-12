"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { Icon } from "@/components/ui/icons";
import { formatCop } from "@/lib/pricing";

const COUPON_KEY = "lazer_coupon_v1";
const CITY_KEY = "lazer_city_v1";

export default function CartPage() {
  const { items, ready, remove, setQty, subtotal, count, clear } = useStore();
  const [coupon, setCoupon] = useState("");
  const [couponState, setCouponState] = useState<{ valid: boolean; discount: number; message: string } | null>(
    null
  );
  const [city, setCity] = useState("");
  const [cities, setCities] = useState<string[]>([]);
  const [shipping, setShipping] = useState<{ fee: number; freeOver: number; found: boolean; note?: string } | null>(
    null
  );
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    try {
      setCoupon(localStorage.getItem(COUPON_KEY) ?? "");
      setCity(localStorage.getItem(CITY_KEY) ?? "");
    } catch {
      /* ignora */
    }
    fetch("/api/shipping")
      .then((res) => res.json())
      .then((data: { cities: string[] }) => setCities(data.cities ?? []))
      .catch(() => setCities([]));
  }, []);

  useEffect(() => {
    if (!city) return;
    let cancelled = false;
    fetch(`/api/shipping?city=${encodeURIComponent(city)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setShipping(data);
      })
      .catch(() => {});
    try {
      localStorage.setItem(CITY_KEY, city);
    } catch {
      /* ignora */
    }
    return () => {
      cancelled = true;
    };
  }, [city]);

  useEffect(() => {
    if (!coupon || subtotal <= 0) {
      setCouponState(null);
      return;
    }
    const timer = setTimeout(async () => {
      setChecking(true);
      try {
        const res = await fetch("/api/coupon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: coupon, subtotal }),
        });
        const data = (await res.json()) as { valid: boolean; discount: number; message: string };
        setCouponState(data);
      } catch {
        setCouponState(null);
      } finally {
        setChecking(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [coupon, subtotal]);

  const discount = couponState?.valid ? couponState.discount : 0;
  const shippingFee = shipping && subtotal < shipping.freeOver ? shipping.fee : 0;
  const total = Math.max(0, subtotal - discount + shippingFee);

  const saveCoupon = () => {
    try {
      if (couponState?.valid) localStorage.setItem(COUPON_KEY, coupon);
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      /* ignora */
    }
  };

  if (!ready) {
    return (
      <div className="shell py-16">
        <div className="skeleton h-8 w-48 rounded" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="skeleton h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="shell py-8">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">Paso 1 de 2</span>
          <h1 className="display-2 mt-2 text-white">Tu carrito</h1>
          <p className="mt-2 text-sm text-white/45">
            {count} {count === 1 ? "producto" : "productos"} · Precios por unidad con IVA incluido
          </p>
        </div>
        {items.length > 0 ? (
          <button
            type="button"
            onClick={clear}
            className="text-[11px] font-bold uppercase tracking-widest text-white/35 transition hover:text-red-400"
          >
            Vaciar carrito
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="card flex flex-col items-center px-6 py-16 text-center">
          <span className="mb-4 grid size-16 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/30">
            <Icon.cart size={26} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-white">Tu carrito está vacío</h2>
          <p className="mt-2 max-w-sm text-sm text-white/45">
            Agrega productos desde el catálogo y finaliza tu pedido por WhatsApp en menos de un minuto.
          </p>
          <Link href="/catalogo" className="btn btn-primary mt-5">
            Ir al catálogo
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          <div className="space-y-2.5">
            {items.map((item) => (
              <div key={`${item.id}-${item.variant ?? ""}`} className="card flex gap-3.5 p-3.5">
                <Link
                  href={`/producto/${item.slug}`}
                  className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-white"
                >
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt={item.name} className="size-full object-contain p-1" />
                  ) : null}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/producto/${item.slug}`}
                        className="line-clamp-2 font-display text-[14px] font-bold text-white hover:text-gold"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-white/35">
                        {item.reference ? `Ref. ${item.reference} · ` : ""}
                        {formatCop(item.price)} por unidad
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      aria-label={`Quitar ${item.name}`}
                      className="shrink-0 text-white/25 transition hover:text-red-400"
                    >
                      <Icon.trash size={16} />
                    </button>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="flex items-center rounded-full border border-white/12">
                      <button
                        type="button"
                        onClick={() => setQty(item.id, item.qty - 1)}
                        aria-label="Disminuir"
                        className="grid size-8 place-items-center text-white/60 hover:text-gold"
                      >
                        <Icon.minus size={13} />
                      </button>
                      <span className="w-7 text-center text-[13px] font-bold text-white">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty(item.id, item.qty + 1)}
                        aria-label="Aumentar"
                        className="grid size-8 place-items-center text-white/60 hover:text-gold"
                      >
                        <Icon.plus size={13} />
                      </button>
                    </div>
                    <span className="price-tag text-base">{formatCop(item.price * item.qty)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="card sticky top-[92px] p-5">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.16em] text-white/70">Resumen</h2>

            <div className="mt-4">
              <label className="label" htmlFor="coupon">
                Código de descuento
              </label>
              <div className="flex gap-2">
                <input
                  id="coupon"
                  value={coupon}
                  onChange={(event) => setCoupon(event.target.value.toUpperCase())}
                  placeholder="Ej. LAZER10"
                  className="field text-[13px]"
                />
                <button type="button" onClick={saveCoupon} className="btn btn-dark btn-sm shrink-0">
                  Aplicar
                </button>
              </div>
              {checking ? <p className="mt-1.5 text-[11px] text-white/35">Validando…</p> : null}
              {couponState ? (
                <p className={`mt-1.5 text-[11px] ${couponState.valid ? "text-emerald-400" : "text-red-400"}`}>
                  {couponState.message}
                </p>
              ) : null}
            </div>

            <div className="mt-4">
              <label className="label" htmlFor="city">
                Calcular envío
              </label>
              <input
                id="city"
                list="cities-list"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="Escribe tu ciudad"
                className="field text-[13px]"
              />
              <datalist id="cities-list">
                {cities.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {shipping ? (
                <p className="mt-1.5 text-[11px] text-white/40">
                  {shipping.found ? (
                    shippingFee === 0 ? (
                      <span className="text-emerald-400">Envío gratis a {city}</span>
                    ) : (
                      <>Envío a {city}: {formatCop(shipping.fee)} · Envío gratis desde {formatCop(shipping.freeOver)}</>
                    )
                  ) : (
                    <>Tarifa nacional estimada: {formatCop(shipping.fee)}</>
                  )}
                </p>
              ) : null}
            </div>

            <dl className="mt-5 space-y-2 border-t border-white/10 pt-4 text-[13px]">
              <div className="flex justify-between text-white/55">
                <dt>Subtotal</dt>
                <dd>{formatCop(subtotal)}</dd>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-emerald-400">
                  <dt>Descuento</dt>
                  <dd>-{formatCop(discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between text-white/55">
                <dt>Envío</dt>
                <dd>{shipping ? (shippingFee === 0 ? "Gratis" : formatCop(shippingFee)) : "Por calcular"}</dd>
              </div>
              <div className="flex items-end justify-between border-t border-white/10 pt-3">
                <dt className="font-display text-xs font-extrabold uppercase tracking-widest text-white/60">Total</dt>
                <dd className="price-tag text-2xl text-gold">{formatCop(total)}</dd>
              </div>
            </dl>

            <Link href="/checkout" className="btn btn-primary mt-4 w-full">
              Continuar con mis datos <Icon.arrowRight size={16} />
            </Link>
            <Link href="/catalogo" className="mt-2 block text-center text-[11px] font-semibold uppercase tracking-widest text-white/40 hover:text-white">
              Seguir comprando
            </Link>
            <p className="mt-4 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-white/30">
              <Icon.shield size={13} className="mt-px shrink-0" />
              Tu pedido se registra antes de abrir WhatsApp y queda en estado pendiente hasta que lo confirmemos.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
