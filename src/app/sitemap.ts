import type { MetadataRoute } from "next";
import { queryAll } from "@/lib/db";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();

  const products = queryAll<{ slug: string; updated_at: string }>(
    "SELECT slug, updated_at FROM products WHERE active = 1 ORDER BY id"
  );
  const categories = queryAll<{ slug: string; updated_at: string }>(
    "SELECT slug, updated_at FROM categories WHERE active = 1"
  );

  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalogo`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/nosotros`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contacto`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/legal/terminos`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/privacidad`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/garantia`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/legal/envios`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    ...categories.map((category) => ({
      url: `${base}/categoria/${category.slug}`,
      lastModified: new Date(category.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((product) => ({
      url: `${base}/producto/${product.slug}`,
      lastModified: new Date(product.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
