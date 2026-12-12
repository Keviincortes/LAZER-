import { NextRequest } from "next/server";
import { listProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 80).trim();
  if (q.length < 1) return Response.json({ products: [] });
  const result = listProducts({ q });
  return Response.json(
    {
      total: result.total,
      products: result.items.slice(0, 8).map((product) => ({
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price_final,
        image: product.image_thumb ?? product.image,
        reference: product.reference,
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
