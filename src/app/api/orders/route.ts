import { NextRequest } from "next/server";
import { checkoutSchema, createOrder } from "@/lib/orders";
import { logEvent } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        {
          error: "Revisa los datos del pedido",
          fields: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      undefined;

    const created = createOrder(parsed.data, { ip, source: "web" });
    logEvent("order_created", {
      path: "/checkout",
      meta: { code: created.order.code, total: created.order.total, items: created.items.length },
    });

    return Response.json({
      code: created.order.code,
      total: created.order.total,
      subtotal: created.order.subtotal,
      shipping: created.order.shipping,
      discount: created.order.discount,
      whatsappUrl: created.whatsappUrl,
      status: created.order.status,
    });
  } catch (error) {
    const message = (error as Error).message || "No se pudo registrar el pedido";
    return Response.json({ error: message }, { status: 400 });
  }
}
