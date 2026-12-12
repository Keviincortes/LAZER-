import { NextRequest } from "next/server";
import { logEvent } from "@/lib/queries";

export const dynamic = "force-dynamic";

const ALLOWED = new Set([
  "page_view",
  "product_view",
  "add_to_cart",
  "whatsapp_click",
  "favorite",
  "search",
  "checkout_start",
  "order_created",
  "consent",
]);

export async function POST(request: NextRequest) {
  try {
    const text = await request.text();
    if (text.length > 4000) return Response.json({ ok: false }, { status: 413 });
    const body = JSON.parse(text) as {
      type?: string;
      productId?: number;
      path?: string;
      sid?: string;
      meta?: unknown;
    };
    if (!body.type || !ALLOWED.has(body.type)) {
      return Response.json({ ok: false }, { status: 400 });
    }
    const ua = request.headers.get("user-agent") ?? "";
    if (/bot|crawler|spider|preview/i.test(ua)) return Response.json({ ok: true, skipped: true });

    logEvent(body.type, {
      productId: typeof body.productId === "number" ? body.productId : null,
      path: typeof body.path === "string" ? body.path.slice(0, 300) : null,
      sessionId: typeof body.sid === "string" ? body.sid.slice(0, 60) : null,
      meta: body.meta,
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
}
