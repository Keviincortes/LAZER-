import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { getOrderByCode, getOrderItems } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { formatCop } from "@/lib/pricing";
import { formatDateEs, prettyPhone } from "@/lib/utils";
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

type Params = { code: string };

export const metadata: Metadata = {
  title: "Resumen del pedido",
  robots: { index: false, follow: false },
};

const STEPS: OrderStatus[] = ["pendiente", "contactado", "confirmado", "en_preparacion", "despachado", "entregado"];

export default async function OrderPage({ params }: { params: Promise<Params> }) {
  const { code } = await params;
  const order = getOrderByCode(decodeURIComponent(code));
  if (!order) notFound();
  const items = getOrderItems(order.id);
  const settings = getSettings();
  const status = (order.status as OrderStatus) ?? "pendiente";
  const stepIndex = STEPS.indexOf(status);
  const cancelled = status === "cancelado";

  const message = [
    `Hola ${settings.store.name}, escribo por mi pedido ${order.code}.`,
    "",
    `Total: ${formatCop(order.total)}`,
    `Estado actual: ${ORDER_STATUS_LABELS[status]}`,
  ].join("\n");

  const whatsappUrl = `https://wa.me/${settings.store.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
    message
  )}`;

  return (
    <div className="shell py-8">
      <div className="mx-auto max-w-3xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <span className="eyebrow">Pedido</span>
            <h1 className="display-2 mt-2 text-white">{order.code}</h1>
            <p className="mt-1 text-sm text-white/45">Creado el {formatDateEs(order.created_at, true)}</p>
          </div>
          <span
            className={`badge ${
              cancelled
                ? "badge-out"
                : status === "entregado"
                ? "badge-soft"
                : "bg-gradient-to-r from-orange-bright to-gold text-ink"
            }`}
          >
            {ORDER_STATUS_LABELS[status]}
          </span>
        </div>

        {!cancelled ? (
          <div className="card mb-4 p-5">
            <div className="flex items-center gap-1.5">
              {STEPS.map((step, index) => {
                const active = index <= stepIndex;
                return (
                  <div key={step} className="flex flex-1 flex-col gap-1.5">
                    <span
                      className={`h-1.5 rounded-full transition ${
                        active ? "bg-gradient-to-r from-orange-bright to-gold" : "bg-white/10"
                      }`}
                    />
                    <span
                      className={`text-[9.5px] uppercase tracking-wider ${
                        index === stepIndex ? "text-gold" : active ? "text-white/50" : "text-white/25"
                      }`}
                    >
                      {ORDER_STATUS_LABELS[step]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="card p-5">
            <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.16em] text-white/60">
              Datos de entrega
            </h2>
            <ul className="mt-3 space-y-1.5 text-[13px] text-white/60">
              <li className="font-semibold text-white">{order.customer_name}</li>
              <li>{prettyPhone(order.phone)}</li>
              {order.email ? <li>{order.email}</li> : null}
              <li>
                {order.address}
                {order.neighborhood ? `, ${order.neighborhood}` : ""}
              </li>
              <li>{order.city}</li>
            </ul>
            {order.notes ? (
              <p className="mt-3 rounded-lg border border-white/8 bg-white/[0.02] p-2.5 text-[12px] text-white/45">
                {order.notes}
              </p>
            ) : null}
          </div>

          <div className="card p-5">
            <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.16em] text-white/60">
              Pago
            </h2>
            <ul className="mt-3 space-y-1.5 text-[13px] text-white/60">
              <li>{order.payment_method === "contraentrega" ? "Contraentrega" : "Transferencia bancaria"}</li>
              <li className="flex justify-between border-t border-white/10 pt-2 text-white/45">
                <span>Subtotal</span>
                <span>{formatCop(order.subtotal)}</span>
              </li>
              {order.discount > 0 ? (
                <li className="flex justify-between text-emerald-400">
                  <span>Descuento {order.coupon_code ? `(${order.coupon_code})` : ""}</span>
                  <span>-{formatCop(order.discount)}</span>
                </li>
              ) : null}
              <li className="flex justify-between text-white/45">
                <span>Envío</span>
                <span>{order.shipping === 0 ? "Gratis" : formatCop(order.shipping)}</span>
              </li>
              <li className="flex items-end justify-between border-t border-white/10 pt-2">
                <span className="font-display text-[11px] font-extrabold uppercase tracking-widest text-white/60">
                  Total
                </span>
                <span className="price-tag text-xl text-gold">{formatCop(order.total)}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="card mt-4 p-5">
          <h2 className="font-display text-[12px] font-extrabold uppercase tracking-[0.16em] text-white/60">
            Productos
          </h2>
          <ul className="mt-3 divide-y divide-white/8">
            {items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-white">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.image} alt="" className="size-full object-contain p-0.5" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  {item.slug ? (
                    <Link href={`/producto/${item.slug}`} className="line-clamp-1 text-[13px] font-semibold text-white hover:text-gold">
                      {item.name}
                    </Link>
                  ) : (
                    <span className="line-clamp-1 text-[13px] font-semibold text-white">{item.name}</span>
                  )}
                  <span className="text-[11px] text-white/35">
                    {item.qty} × {formatCop(item.unit_price)}
                    {item.reference ? ` · Ref. ${item.reference}` : ""}
                  </span>
                </span>
                <span className="price-tag text-[13px]">{formatCop(item.line_total)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary flex-1">
            <Icon.whatsapp size={17} /> Escribir por WhatsApp
          </a>
          <Link href="/catalogo" className="btn btn-ghost flex-1">
            Seguir comprando
          </Link>
        </div>

        <p className="mt-4 text-center text-[11px] text-white/30">
          Guarda este enlace para consultar tu pedido. La confirmación se realiza por WhatsApp con nuestro equipo.
        </p>
      </div>
    </div>
  );
}
