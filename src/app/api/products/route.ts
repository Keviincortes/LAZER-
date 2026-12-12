import { NextRequest } from "next/server";
import { queryAll } from "@/lib/db";
import type { Product } from "@/lib/types";
import { toCard } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("ids") ?? "";
  const ids = raw
    .split(",")
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isInteger(value) && value > 0)
    .slice(0, 60);

  if (!ids.length) return Response.json({ products: [] });

  const placeholders = ids.map(() => "?").join(",");
  const rows = queryAll<Product>(
    `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
            CASE WHEN p.active = 1 AND (p.manage_stock = 0 OR p.stock > 0 OR p.allow_backorder = 1) THEN 1 ELSE 0 END AS in_stock
       FROM products p LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.id IN (${placeholders}) AND p.active = 1`,
    ids
  );

  // Mantiene el orden en que el cliente guardo sus favoritos.
  const map = new Map(rows.map((row) => [row.id, row]));
  const ordered = ids.map((id) => map.get(id)).filter(Boolean) as Product[];

  return Response.json({ products: ordered.map(toCard) }, { headers: { "Cache-Control": "no-store" } });
}
