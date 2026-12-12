"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/components/store/store-provider";
import { Icon } from "@/components/ui/icons";
import { formatCop } from "@/lib/pricing";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";

const COUPON_KEY = "lazer_coupon_v1";
const CITY_KEY = "lazer_city_v1";
const FORM_KEY = "lazer_checkout_v1";

type Props = {
  storeName: string;
  cities: string[];
  freeOver: number;
  defaultFee: number;
  payment: {
    contraentrega: { enabled: boolean; note: string };
    transferencia: {
      enabled: boolean;
      bank: string;
      holder: string;
      accountType: string;
      accountNumber: string;
      instructions: string;
    };
  };
};

type FormState = {
  name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  neighborhood: string;
  paymentMethod: "contraentrega" | "transferencia";
  notes: string;
};

const EMPTY: FormState = {
  name: "",
  phone: "",
  email: "",
  city: "",
  address: "",
  neighborhood: "",
  paymentMethod: "contraentrega",
  notes: "",
};

export function CheckoutForm({ storeName, cities, freeOver, defaultFee, payment }: Props) {
  const { items, subtotal, ready, clear } = useStore();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [coupon, setCoupon] = useState("");
  const [couponData, setCouponData] = useState<{ valid: boolean; discount: number } | null>(null);
  const [shipping, setShipping] = useState<{ fee: number; freeOver: number; found: boolean } | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<{ code: string; total: number; whatsappUrl: string } | null>(null);
  const waOpened = useRef(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(FORM_KEY);
      if (stored) setForm({ ...EMPTY, ...(JSON.parse(stored) as FormState) });
      else {
        const city = localStorage.getItem(CITY_KEY);
        if (city) setForm((current) => ({ ...current, city }));
      }
      setCoupon(localStorage.getItem(COUPON_KEY) ?? "");
    } catch {
      /* ignora */
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(FORM_KEY, JSON.stringify(form));
    } catch {
      /* ignora */
    }
  }, [form, ready]);

  useEffect(() => {
    if (!form.city) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/shipping?city=${encodeURIComponent(form.city)}`, {
          signal: controller.signal,
        });
        setShipping(await res.json());
      } catch {
        /* ignora */
      }
    }, 350);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [form.city]);

  useEffect(() => {
    if (!coupon || subtotal <= 0) {
      setCouponData(null);
      return;
    }
    const controller = new AbortController();
    fetch("/api/coupon", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: coupon, subtotal }),
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data: { valid: boolean; discount: number }) => setCouponData(data))
      .catch(() => setCouponData(null));
    return () => controller.abort();
  }, [coupon, subtotal]);

  const discount = couponData?.valid ? couponData.discount : 0;
  const shippingFee = useMemo(() => {
    if (!form.city) return 0;
    const limit = shipping?.freeOver ?? freeOver;
    if (subtotal >= limit) return 0;
    return shipping?.fee ?? defaultFee;
  }, [form.city, shipping, subtotal, freeOver, defaultFee]);

  const total = Math.max(0, subtotal - discount + shippingFee);

  const update = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setServerError(null);
  };

  const validate = () => {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.name.trim().length < 3) next.name = "Escribe tu nombre completo";
    if (form.phone.replace(/\D/g, "").length < 7) next.phone = "Escribe un teléfono válido";
    if (form.city.trim().length < 2) next.city = "Selecciona tu ciudad";
    if (form.address.trim().length < 5) next.address = "Escribe tu dirección completa";
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) next.email = "Correo inválido";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) {
      const firstError = document.querySelector<HTMLElement>("[data-error='true']");
      firstError?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSubmitting(true);
    setServerError(null);
    track({ type: "checkout_start", meta: { total, items: items.length } });
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          couponCode: couponData?.valid ? coupon : "",
          items: items.map((item) => ({ id: item.id, qty: item.qty })),
        }),
      });
      const data = (await res.json()) as {
        code?: string;
        total?: number;
        whatsappUrl?: string;
        error?: string;
        fields?: Record<string, string[]>;
      };
      if (!res.ok || !data.code || !data.whatsappUrl) {
        if (data.fields) {
          const mapped: Partial<Record<keyof FormState, string>> = {};
          for (const [key, value] of Object.entries(data.fields)) {
            if (value?.[0]) mapped[key as keyof FormState] = value[0];
          }
          setErrors(mapped);
        }
        setServerError(data.error || "No pudimos registrar tu pedido. Intenta de nuevo.");
        return;
      }

      setDone({ code: data.code, total: data.total ?? total, whatsappUrl: data.whatsappUrl });
      clear();
      try {
        localStorage.removeItem(COUPON_KEY);
        localStorage.removeItem(FORM_KEY);
      } catch {
        /* ignora */
      }
      if (!waOpened.current) {
        waOpened.current = true;
        window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
      }
    } catch {
      setServerError("Hubo un problema de conexión. Revisa tu internet e intenta otra vez.");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="shell py-12">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-400">
            <Icon.check size={30} />
          </div>
          <h1 className="display-2 text-white">¡Pedido registrado!</h1>
          <p className="mt-3 text-sm text-white/55">
            Tu pedido <strong className="text-gold">{done.code}</strong> quedó guardado en{" "}
            <strong>{storeName}</strong> por un total de <strong>{formatCop(done.total)}</strong>. El estado inicial es{" "}
            <strong>pendiente</strong>: lo confirmamos contigo por WhatsApp.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <a href={done.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-lg">
              <Icon.whatsapp size={18} /> Abrir WhatsApp y enviar el pedido
            </a>
            <Link href={`/pedido/${done.code}`} className="btn btn-ghost">
              Ver el resumen de mi pedido
            </Link>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-white/35">
            Si no se abrió WhatsApp automáticamente, usa el botón. Tu pedido ya está registrado y no se pierde.
          </p>
        </div>
      </div>
    );
  }

  if (ready && items.length === 0) {
    return (
      <div className="shell py-16">
        <div className="card mx-auto max-w-lg px-6 py-14 text-center">
          <span className="mx-auto mb-4 grid size-14 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-white/30">
            <Icon.cart size={24} />
          </span>
          <h1 className="font-display text-xl font-extrabold text-white">Tu carrito está vacío</h1>
          <p className="mt-2 text-sm text-white/45">Agrega productos antes de finalizar el pedido.</p>
          <Link href="/catalogo" className="btn btn-primary mt-5">
            Ver catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="shell py-8">
      <div className="mb-6">
        <span className="eyebrow">Paso 2 de 2</span>
        <h1 className="display-2 mt-2 text-white">Finaliza tu pedido</h1>
        <p className="mt-2 text-sm text-white/45">
          Registramos tu pedido y luego abrimos WhatsApp con el resumen listo para enviar.
        </p>
      </div>

      <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="space-y-4">
          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.16em] text-white/70">
              1. Tus datos
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2" data-error={Boolean(errors.name)}>
                <label className="label" htmlFor="name">Nombre completo *</label>
                <input
                  id="name"
                  value={form.name}
                  onChange={(event) => update("name", event.target.value)}
                  className={cn("field", errors.name && "border-red-500/60")}
                  autoComplete="name"
                  placeholder="Nombre y apellidos"
                />
                {errors.name ? <p className="mt-1 text-[11px] text-red-400">{errors.name}</p> : null}
              </div>
              <div data-error={Boolean(errors.phone)}>
                <label className="label" htmlFor="phone">Teléfono / WhatsApp *</label>
                <input
                  id="phone"
                  value={form.phone}
                  onChange={(event) => update("phone", event.target.value)}
                  className={cn("field", errors.phone && "border-red-500/60")}
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="300 000 0000"
                />
                {errors.phone ? <p className="mt-1 text-[11px] text-red-400">{errors.phone}</p> : null}
              </div>
              <div data-error={Boolean(errors.email)}>
                <label className="label" htmlFor="email">Correo (opcional)</label>
                <input
                  id="email"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  className={cn("field", errors.email && "border-red-500/60")}
                  type="email"
                  autoComplete="email"
                  placeholder="tu@correo.com"
                />
                {errors.email ? <p className="mt-1 text-[11px] text-red-400">{errors.email}</p> : null}
              </div>
              <div data-error={Boolean(errors.city)}>
                <label className="label" htmlFor="city">Ciudad *</label>
                <input
                  id="city"
                  list="checkout-cities"
                  value={form.city}
                  onChange={(event) => update("city", event.target.value)}
                  className={cn("field", errors.city && "border-red-500/60")}
                  autoComplete="address-level2"
                  placeholder="Bogotá"
                />
                <datalist id="checkout-cities">
                  {cities.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
                {errors.city ? <p className="mt-1 text-[11px] text-red-400">{errors.city}</p> : null}
              </div>
              <div data-error={Boolean(errors.neighborhood)}>
                <label className="label" htmlFor="neighborhood">Barrio</label>
                <input
                  id="neighborhood"
                  value={form.neighborhood}
                  onChange={(event) => update("neighborhood", event.target.value)}
                  className="field"
                  placeholder="Barrio o zona"
                />
              </div>
              <div className="sm:col-span-2" data-error={Boolean(errors.address)}>
                <label className="label" htmlFor="address">Dirección completa *</label>
                <input
                  id="address"
                  value={form.address}
                  onChange={(event) => update("address", event.target.value)}
                  className={cn("field", errors.address && "border-red-500/60")}
                  autoComplete="street-address"
                  placeholder="Calle 00 # 00-00, torre, apartamento"
                />
                {errors.address ? <p className="mt-1 text-[11px] text-red-400">{errors.address}</p> : null}
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.16em] text-white/70">
              2. Método de pago
            </h2>
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {payment.contraentrega.enabled ? (
                <button
                  type="button"
                  onClick={() => update("paymentMethod", "contraentrega")}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border p-4 text-left transition",
                    form.paymentMethod === "contraentrega"
                      ? "border-gold/60 bg-gold/[0.07]"
                      : "border-white/10 hover:border-white/25"
                  )}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/5 text-gold">
                    <Icon.cash size={18} />
                  </span>
                  <span>
                    <span className="block font-display text-[13px] font-bold text-white">Contraentrega</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-white/45">
                      {payment.contraentrega.note}
                    </span>
                  </span>
                </button>
              ) : null}
              {payment.transferencia.enabled ? (
                <button
                  type="button"
                  onClick={() => update("paymentMethod", "transferencia")}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border p-4 text-left transition",
                    form.paymentMethod === "transferencia"
                      ? "border-gold/60 bg-gold/[0.07]"
                      : "border-white/10 hover:border-white/25"
                  )}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/5 text-gold">
                    <Icon.card size={18} />
                  </span>
                  <span>
                    <span className="block font-display text-[13px] font-bold text-white">Transferencia</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-white/45">
                      Te compartimos los datos bancarios y confirmas con el comprobante.
                    </span>
                  </span>
                </button>
              ) : null}
            </div>

            {form.paymentMethod === "transferencia" ? (
              <div className="mt-3 rounded-xl border border-white/8 bg-white/[0.02] p-4 text-[12px] text-white/50">
                <p className="font-semibold text-white/75">Datos para transferencia</p>
                {payment.transferencia.bank ? (
                  <ul className="mt-1.5 space-y-0.5">
                    <li>Banco: {payment.transferencia.bank}</li>
                    {payment.transferencia.accountType ? <li>Tipo: {payment.transferencia.accountType}</li> : null}
                    {payment.transferencia.accountNumber ? <li>Cuenta: {payment.transferencia.accountNumber}</li> : null}
                    {payment.transferencia.holder ? <li>Titular: {payment.transferencia.holder}</li> : null}
                  </ul>
                ) : null}
                <p className="mt-2 text-[11px] text-white/40">{payment.transferencia.instructions}</p>
              </div>
            ) : null}

            <div className="mt-4">
              <label className="label" htmlFor="notes">Observaciones</label>
              <textarea
                id="notes"
                value={form.notes}
                onChange={(event) => update("notes", event.target.value)}
                rows={3}
                className="field resize-none"
                placeholder="Indicaciones de entrega, horario, referencias…"
              />
            </div>
          </section>
        </div>

        <aside className="card sticky top-[92px] p-5">
          <h2 className="font-display text-sm font-extrabold uppercase tracking-[0.16em] text-white/70">
            Tu pedido
          </h2>
          <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={`${item.id}-${item.variant ?? ""}`} className="flex gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-white">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" className="size-full object-contain" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-1 text-[12.5px] font-semibold text-white">{item.name}</span>
                  <span className="text-[11px] text-white/35">
                    {item.qty} × {formatCop(item.price)}
                  </span>
                </span>
                <span className="price-tag text-[12.5px]">{formatCop(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-white/10 pt-4 text-[13px]">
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
              <dt>Envío{form.city ? ` a ${form.city}` : ""}</dt>
              <dd>{form.city ? (shippingFee === 0 ? "Gratis" : formatCop(shippingFee)) : "Según ciudad"}</dd>
            </div>
            <div className="flex items-end justify-between border-t border-white/10 pt-3">
              <dt className="font-display text-xs font-extrabold uppercase tracking-widest text-white/60">Total</dt>
              <dd className="price-tag text-2xl text-gold">{formatCop(total)}</dd>
            </div>
          </dl>

          {serverError ? (
            <p className="mt-3 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
              {serverError}
            </p>
          ) : null}

          <button type="submit" disabled={submitting} className="btn btn-primary mt-4 w-full">
            {submitting ? "Registrando pedido…" : "Registrar pedido y abrir WhatsApp"}
            {!submitting ? <Icon.arrowRight size={16} /> : null}
          </button>
          <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-white/30">
            <Icon.shield size={13} className="mt-px shrink-0" />
            Al continuar aceptas nuestras políticas. El pedido queda <strong className="text-white/50">pendiente</strong>{" "}
            hasta que lo confirmemos por WhatsApp.
          </p>
        </aside>
      </form>
    </div>
  );
}
