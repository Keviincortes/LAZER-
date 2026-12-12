import { z } from "zod";
import { execute, queryOne, transaction } from "./db";
import { applyCoupon } from "./pricing";
import { makeOrderCode, normalizePhone } from "./utils";
import { getSettings, waNumber } from "./settings";
import { findShipping, nextOrderSeq, getOrderItems } from "./queries";
import type { Order, OrderItem } from "./types";
import { formatCop } from "./pricing";

export const checkoutSchema = z.object({
  name: z.string().trim().min(3, "Escribe tu nombre completo").max(120),
  phone: z
    .string()
    .trim()
    .min(7, "Teléfono inválido")
    .max(20)
    .regex(/^[\d\s+-]+$/, "Teléfono inválido"),
  email: z.string().trim().email("Correo inválido").max(160).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Selecciona tu ciudad").max(80),
  address: z.string().trim().min(5, "Escribe tu dirección").max(200),
  neighborhood: z.string().trim().max(120).optional().or(z.literal("")),
  paymentMethod: z.enum(["contraentrega", "transferencia"]),
  notes: z.string().trim().max(600).optional().or(z.literal("")),
  couponCode: z.string().trim().max(40).optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        qty: z.number().int().min(1).max(999),
      })
    )
    .min(1, "Tu carrito está vacío"),
});

export type CheckoutPayload = z.infer<typeof checkoutSchema>;

export type CreatedOrder = {
  order: Order;
  items: (OrderItem & { image: string | null })[];
  whatsappUrl: string;
  shippingLabel: string;
};

function buildWhatsAppMessage(
  order: Order,
  items: OrderItem[],
  opts: { storeName: string; bank?: string; holder?: string; account?: string; accountType?: string }
): string {
  const lines: string[] = [];
  lines.push(`*NUEVO PEDIDO ${order.code}*`);
  lines.push(`Fecha: ${new Date(order.created_at.includes("T") ? order.created_at : `${order.created_at}Z`).toLocaleString("es-CO")}`);
  lines.push("");
  lines.push("*DATOS DEL CLIENTE*");
  lines.push(`Nombre: ${order.customer_name}`);
  lines.push(`Teléfono: ${order.phone}`);
  lines.push(`Ciudad: ${order.city}`);
  lines.push(`Dirección: ${order.address}`);
  if (order.neighborhood) lines.push(`Barrio: ${order.neighborhood}`);
  if (order.email) lines.push(`Correo: ${order.email}`);
  lines.push("");
  lines.push("*PRODUCTOS*");
  items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.name}${item.reference ? ` (Ref. ${item.reference})` : ""}`
    );
    lines.push(`   ${item.qty} x ${formatCop(item.unit_price)} = ${formatCop(item.line_total)}`);
  });
  lines.push("");
  lines.push(`Subtotal: ${formatCop(order.subtotal)}`);
  if (order.discount > 0) lines.push(`Descuento${order.coupon_code ? ` (${order.coupon_code})` : ""}: -${formatCop(order.discount)}`);
  lines.push(`Envío: ${order.shipping === 0 ? "Gratis" : formatCop(order.shipping)}`);
  lines.push(`*TOTAL: ${formatCop(order.total)}*`);
  lines.push("");
  lines.push(`*Método de pago:* ${order.payment_method === "contraentrega" ? "Contraentrega" : "Transferencia bancaria"}`);
  if (order.payment_method === "transferencia" && opts.bank) {
    lines.push(`Banco: ${opts.bank}`);
    if (opts.accountType) lines.push(`Tipo de cuenta: ${opts.accountType}`);
    if (opts.account) lines.push(`Cuenta: ${opts.account}`);
    if (opts.holder) lines.push(`Titular: ${opts.holder}`);
  }
  if (order.notes) {
    lines.push("");
    lines.push(`*Observaciones:* ${order.notes}`);
  }
  lines.push("");
  lines.push(`Pedido registrado en ${opts.storeName}. Quedo atento a la confirmación.`);
  return lines.join("\n");
}

export function createOrder(payload: CheckoutPayload, meta: { ip?: string; source?: string } = {}): CreatedOrder {
  const settings = getSettings();

  const products = payload.items
    .map((line) => {
      const product = queryOne<{
        id: number;
        name: string;
        reference: string | null;
        sku: string | null;
        slug: string;
        price_final: number;
        active: number;
        manage_stock: number;
        stock: number;
        allow_backorder: number;
        image: string | null;
        image_thumb: string | null;
      }>(
        `SELECT id, name, reference, sku, slug, price_final, active, manage_stock, stock, allow_backorder, image, image_thumb
           FROM products WHERE id = ? AND active = 1`,
        [line.id]
      );
      if (!product) throw new Error(`El producto #${line.id} ya no está disponible`);
      if (product.manage_stock === 1 && product.stock < line.qty && product.allow_backorder !== 1) {
        throw new Error(`Stock insuficiente para ${product.name}`);
      }
      return { product, qty: line.qty };
    })
    .filter(Boolean);

  if (!products.length) throw new Error("Tu carrito está vacío o los productos ya no están disponibles");

  const subtotal = products.reduce((acc, line) => acc + line.product.price_final * line.qty, 0);

  // Cupón
  let discount = 0;
  let coupon: { id: number; code: string } | null = null;
  if (payload.couponCode) {
    const row = queryOne<{
      id: number;
      code: string;
      type: string;
      value: number;
      min_total: number;
      active: number;
      expires_at: string | null;
      max_uses: number | null;
      uses: number;
    }>("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?)", [payload.couponCode]);
    const valid =
      row &&
      row.active === 1 &&
      (!row.expires_at || new Date(row.expires_at).getTime() >= Date.now()) &&
      (row.max_uses == null || row.uses < row.max_uses);
    if (valid) {
      discount = applyCoupon(subtotal, row);
      coupon = { id: row.id, code: row.code };
    }
  }

  // Envío
  const zone = findShipping(payload.city);
  let shipping = zone ? zone.fee : settings.shipping.defaultFee;
  const freeOver = zone?.free_over ?? settings.shipping.freeOver;
  if (subtotal >= freeOver) shipping = 0;
  if (payload.city.toLowerCase().includes("bogot") && zone && zone.fee === 0) shipping = 0;

  const total = Math.max(0, subtotal - discount + shipping);
  const code = makeOrderCode(nextOrderSeq());
  const phone = normalizePhone(payload.phone);

  const orderId = transaction(() => {
    const row = queryOne<{ id: number }>(
      `INSERT INTO orders (code, customer_name, phone, email, city, address, neighborhood, payment_method, notes,
                           subtotal, discount, shipping, total, coupon_code, status, source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?)
       RETURNING id`,
      [
        code,
        payload.name,
        phone,
        payload.email || null,
        payload.city,
        payload.address,
        payload.neighborhood || null,
        payload.paymentMethod,
        payload.notes || null,
        subtotal,
        discount,
        shipping,
        total,
        coupon?.code ?? null,
        meta.source ?? "web",
      ]
    );
    if (!row) throw new Error("No se pudo registrar el pedido");
    const id = Number(row.id);

    for (const line of products) {
      execute(
        `INSERT INTO order_items (order_id, product_id, name, reference, sku, qty, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          line.product.id,
          line.product.name,
          line.product.reference,
          line.product.sku,
          line.qty,
          line.product.price_final,
          line.product.price_final * line.qty,
        ]
      );
    }

    // Cliente (historial)
    execute(
      `INSERT INTO customers (phone, name, email, city, address, neighborhood, orders_count, last_order_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'))
       ON CONFLICT(phone) DO UPDATE SET
         name = excluded.name,
         email = COALESCE(excluded.email, customers.email),
         city = excluded.city,
         address = excluded.address,
         neighborhood = COALESCE(excluded.neighborhood, customers.neighborhood),
         orders_count = customers.orders_count + 1,
         last_order_at = datetime('now')`,
      [phone, payload.name, payload.email || null, payload.city, payload.address, payload.neighborhood || null]
    );

    if (coupon) {
      execute("UPDATE coupons SET uses = uses + 1 WHERE id = ?", [coupon.id]);
    }

    return id;
  });

  const order = queryOne<Order>("SELECT * FROM orders WHERE id = ?", [orderId])!;
  const items = getOrderItems(orderId);
  const message = buildWhatsAppMessage(order, items, {
    storeName: settings.store.name,
    bank: settings.payments.transferencia.bank,
    holder: settings.payments.transferencia.holder,
    account: settings.payments.transferencia.accountNumber,
    accountType: settings.payments.transferencia.accountType,
  });

  const whatsappUrl = `https://wa.me/${waNumber(settings.store.whatsapp)}?text=${encodeURIComponent(message)}`;

  return {
    order,
    items: items as CreatedOrder["items"],
    whatsappUrl,
    shippingLabel: shipping === 0 ? "Gratis" : formatCop(shipping),
  };
}

/** Sincroniza inventario cuando cambia el estado de un pedido. */
export function applyStockForStatus(orderId: number, nextStatus: string, adminId?: number) {
  const order = queryOne<Order>("SELECT * FROM orders WHERE id = ?", [orderId]);
  if (!order) return;
  const items = getOrderItems(orderId);
  const stockStatuses = ["confirmado", "en_preparacion", "despachado", "entregado"];
  const netRow = queryOne<{ net: number }>(
    "SELECT COALESCE(SUM(delta), 0) AS net FROM stock_movements WHERE order_id = ?",
    [orderId]
  );
  const net = Number(netRow?.net ?? 0);
  const already = net < 0;

  if (stockStatuses.includes(nextStatus) && !already) {
    transaction(() => {
      for (const item of items) {
        if (!item.product_id) continue;
        const product = queryOne<{ stock: number; manage_stock: number; name: string }>(
          "SELECT stock, manage_stock, name FROM products WHERE id = ?",
          [item.product_id]
        );
        if (!product || product.manage_stock !== 1) continue;
        const nextStock = product.stock - item.qty;
        execute("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?", [
          nextStock,
          item.product_id,
        ]);
        execute(
          `INSERT INTO stock_movements (product_id, delta, stock_after, reason, order_id, admin_id, note)
           VALUES (?, ?, ?, 'order_confirmed', ?, ?, ?)`,
          [item.product_id, -item.qty, nextStock, orderId, adminId ?? null, `Pedido ${order.code}`]
        );
      }
    });
  }

  if (nextStatus === "cancelado" && already) {
    transaction(() => {
      for (const item of items) {
        if (!item.product_id) continue;
        const product = queryOne<{ stock: number; manage_stock: number }>(
          "SELECT stock, manage_stock FROM products WHERE id = ?",
          [item.product_id]
        );
        if (!product || product.manage_stock !== 1) continue;
        const nextStock = product.stock + item.qty;
        execute("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?", [
          nextStock,
          item.product_id,
        ]);
        execute(
          `INSERT INTO stock_movements (product_id, delta, stock_after, reason, order_id, admin_id, note)
           VALUES (?, ?, ?, 'order_cancelled', ?, ?, ?)`,
          [item.product_id, item.qty, nextStock, orderId, adminId ?? null, `Pedido ${order.code} cancelado`]
        );
      }
    });
  }
}
