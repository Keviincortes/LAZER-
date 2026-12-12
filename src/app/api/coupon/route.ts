import { NextRequest } from "next/server";
import { queryOne } from "@/lib/db";
import { applyCoupon, formatCop } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { code?: string; subtotal?: number };
    const code = String(body.code ?? "").trim();
    const subtotal = Number(body.subtotal ?? 0);
    if (!code) return Response.json({ valid: false, message: "Escribe un código" }, { status: 400 });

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
    }>("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?)", [code]);

    if (!row) return Response.json({ valid: false, message: "El código no existe" });
    if (row.active !== 1) return Response.json({ valid: false, message: "El código está inactivo" });
    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
      return Response.json({ valid: false, message: "El código expiró" });
    }
    if (row.max_uses != null && row.uses >= row.max_uses) {
      return Response.json({ valid: false, message: "El código alcanzó su límite de usos" });
    }
    if (subtotal < row.min_total) {
      return Response.json({
        valid: false,
        message: `Compra mínima de ${formatCop(row.min_total)} para este código`,
      });
    }

    const discount = applyCoupon(subtotal, row);
    return Response.json({
      valid: true,
      code: row.code,
      discount,
      message:
        row.type === "percent"
          ? `Descuento del ${row.value}% aplicado`
          : `Descuento de ${formatCop(row.value)} aplicado`,
    });
  } catch {
    return Response.json({ valid: false, message: "No se pudo validar el código" }, { status: 400 });
  }
}
