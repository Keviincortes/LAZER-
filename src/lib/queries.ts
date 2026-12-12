import { queryAll, queryOne, execute } from "./db";
import type {
  Banner,
  Category,
  Order,
  OrderItem,
  Product,
  ProductImage,
  ProductVariant,
  ShippingZone,
  CatalogQuery,
} from "./types";
import { searchNormalize } from "./utils";

export const AVAILABLE_SQL = `(p.active = 1 AND (p.manage_stock = 0 OR p.stock > 0 OR p.allow_backorder = 1))`;

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name, c.slug AS category_slug,
         CASE WHEN ${AVAILABLE_SQL} THEN 1 ELSE 0 END AS in_stock
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
`;

export const PAGE_SIZE = 24;

export type ProductList = {
  items: Product[];
  total: number;
  page: number;
  pages: number;
  size: number;
};

type BuildFilters = { where: string[]; params: (string | number)[] };

function buildFilters(query: CatalogQuery): BuildFilters {
  const where: string[] = [];
  const params: (string | number)[] = [];
  where.push("p.active = 1");

  const q = searchNormalize(query.q ?? "");
  if (q) {
    const terms = q.split(" ").filter(Boolean).slice(0, 6);
    for (const term of terms) {
      where.push(
        `(p.search_text LIKE ? OR p.reference LIKE ? OR p.sku LIKE ? OR p.name LIKE ? OR c.name LIKE ?)`
      );
      const like = `%${term}%`;
      params.push(like, like, like, like, like);
    }
  }
  if (query.category) {
    where.push(`(c.slug = ? OR c.parent_id = (SELECT id FROM categories WHERE slug = ?))`);
    params.push(query.category, query.category);
  }
  if (query.min && !Number.isNaN(Number(query.min))) {
    where.push("p.price_final >= ?");
    params.push(Number(query.min));
  }
  if (query.max && !Number.isNaN(Number(query.max))) {
    where.push("p.price_final <= ?");
    params.push(Number(query.max));
  }
  if (query.available === "1") where.push(AVAILABLE_SQL);
  if (query.offers === "1") where.push("p.compare_at_price IS NOT NULL AND p.compare_at_price > p.price_final");
  if (query.new === "1") where.push("p.is_new = 1");
  if (query.brand) {
    where.push("p.brand = ?");
    params.push(query.brand);
  }
  return { where, params };
}

function orderBy(sort?: string): string {
  switch (sort) {
    case "precio-asc":
      return "p.price_final ASC, p.id ASC";
    case "precio-desc":
      return "p.price_final DESC, p.id ASC";
    case "novedades":
      return "p.is_new DESC, p.created_at DESC, p.id DESC";
    case "nombre":
      return "p.name COLLATE NOCASE ASC";
    default:
      return "p.featured DESC, p.sort_order ASC, p.id DESC";
  }
}

export function listProducts(query: CatalogQuery = {}): ProductList {
  const { where, params } = buildFilters(query);
  const page = Math.max(1, Number(query.page) || 1);
  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRow = queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM products p LEFT JOIN categories c ON c.id = p.category_id ${whereSql}`,
    params
  );
  const total = Number(countRow?.total ?? 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const items = queryAll<Product>(
    `${PRODUCT_SELECT} ${whereSql} ORDER BY ${orderBy(query.sort)} LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (safePage - 1) * PAGE_SIZE]
  );
  return { items, total, page: safePage, pages, size: PAGE_SIZE };
}

export function getProductBySlug(slug: string): Product | null {
  return queryOne<Product>(`${PRODUCT_SELECT} WHERE p.slug = ?`, [slug]);
}

export function getProductById(id: number): Product | null {
  return queryOne<Product>(`${PRODUCT_SELECT} WHERE p.id = ?`, [id]);
}

export function getProductImages(productId: number): ProductImage[] {
  return queryAll<ProductImage>(
    "SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC",
    [productId]
  );
}

export function getProductVariants(productId: number): ProductVariant[] {
  return queryAll<ProductVariant>(
    "SELECT * FROM product_variants WHERE product_id = ? AND active = 1 ORDER BY sort_order ASC, id ASC",
    [productId]
  );
}

export function getProductCategories(productId: number): Category[] {
  return queryAll<Category>(
    `SELECT c.* FROM product_categories pc JOIN categories c ON c.id = pc.category_id
      WHERE pc.product_id = ?`,
    [productId]
  );
}

export function getRelatedProducts(product: Product, limit = 4): Product[] {
  const rows = queryAll<Product>(
    `${PRODUCT_SELECT} WHERE p.active = 1 AND p.id <> ? AND p.category_id = ?
      ORDER BY p.featured DESC, p.price_final DESC LIMIT ?`,
    [product.id, product.category_id ?? 0, limit]
  );
  if (rows.length >= limit) return rows;
  const seen = [product.id, ...rows.map((r) => r.id)];
  const placeholders = seen.map(() => "?").join(",");
  const fill = queryAll<Product>(
    `${PRODUCT_SELECT} WHERE p.active = 1 AND p.id NOT IN (${placeholders})
      ORDER BY p.featured DESC, p.id DESC LIMIT ?`,
    [...seen, limit]
  );
  return [...rows, ...fill].slice(0, limit);
}

export function getFeatured(limit = 8): Product[] {
  return queryAll<Product>(
    `${PRODUCT_SELECT} WHERE p.active = 1 AND p.featured = 1 ORDER BY p.sort_order ASC, p.id DESC LIMIT ?`,
    [limit]
  );
}

export function getOffers(limit = 8): Product[] {
  return queryAll<Product>(
    `${PRODUCT_SELECT} WHERE p.active = 1 AND p.compare_at_price IS NOT NULL AND p.compare_at_price > p.price_final
      ORDER BY (p.compare_at_price - p.price_final) * 1.0 / p.compare_at_price DESC LIMIT ?`,
    [limit]
  );
}

export function getNewArrivals(limit = 8): Product[] {
  return queryAll<Product>(
    `${PRODUCT_SELECT} WHERE p.active = 1 AND p.is_new = 1 ORDER BY p.created_at DESC, p.id DESC LIMIT ?`,
    [limit]
  );
}

export function getBestsellers(limit = 8): Product[] {
  return queryAll<Product>(
    `${PRODUCT_SELECT}
      JOIN (SELECT product_id, SUM(qty) AS sold FROM order_items oi
              JOIN orders o ON o.id = oi.order_id
             WHERE o.status NOT IN ('cancelado') AND oi.product_id IS NOT NULL
             GROUP BY product_id) s ON s.product_id = p.id
      WHERE p.active = 1
      ORDER BY s.sold DESC LIMIT ?`,
    [limit]
  );
}

export function getRecommended(limit = 8, excludeIds: number[] = []): Product[] {
  const exclude = excludeIds.slice(0, 40);
  const placeholders = exclude.map(() => "?").join(",");
  const filter = exclude.length ? `AND p.id NOT IN (${placeholders})` : "";
  return queryAll<Product>(
    `${PRODUCT_SELECT} WHERE p.active = 1 ${filter}
      ORDER BY p.featured DESC, (p.id * 37) % 101 ASC LIMIT ?`,
    [...exclude, limit]
  );
}

export function getCategoryTree(): (Category & { children: (Category & { product_count: number })[]; product_count: number })[] {
  const rows = queryAll<Category & { product_count: number }>(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.active = 1 AND p.category_id = c.id) AS product_count
       FROM categories c ORDER BY c.sort_order ASC, c.name ASC`
  );
  const tops = rows.filter((r) => !r.parent_id);
  return tops.map((top) => {
    const children = rows.filter((r) => r.parent_id === top.id);
    const total = Number(top.product_count ?? 0) + children.reduce((acc, c) => acc + Number(c.product_count ?? 0), 0);
    return { ...top, product_count: total, children };
  });
}

export function getCategoryBySlug(slug: string): Category | null {
  return queryOne<Category>("SELECT * FROM categories WHERE slug = ?", [slug]);
}

export function getHomeCategories(limit = 8): (Category & { product_count: number })[] {
  return queryAll<Category & { product_count: number }>(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.active = 1 AND p.category_id = c.id) AS product_count
       FROM categories c
      WHERE c.parent_id IS NULL AND c.active = 1 AND c.show_in_home = 1
      ORDER BY c.sort_order ASC LIMIT ?`,
    [limit]
  );
}

export function getBrands(): { brand: string; total: number }[] {
  return queryAll<{ brand: string; total: number }>(
    `SELECT brand, COUNT(*) AS total FROM products
      WHERE active = 1 AND brand IS NOT NULL AND brand <> '' GROUP BY brand ORDER BY brand ASC`
  );
}

export function getPriceBounds(): { min: number; max: number } {
  const row = queryOne<{ min: number; max: number }>(
    "SELECT MIN(price_final) AS min, MAX(price_final) AS max FROM products WHERE active = 1"
  );
  return { min: Number(row?.min ?? 0), max: Number(row?.max ?? 0) };
}

export function getBanners(placement = "hero"): Banner[] {
  return queryAll<Banner>(
    `SELECT * FROM banners WHERE active = 1 AND placement = ?
       AND (starts_at IS NULL OR starts_at <= datetime('now'))
       AND (ends_at IS NULL OR ends_at >= datetime('now'))
     ORDER BY sort_order ASC, id ASC`,
    [placement]
  );
}

export function getAllBanners(): Banner[] {
  return queryAll<Banner>("SELECT * FROM banners ORDER BY placement ASC, sort_order ASC, id ASC");
}

export function getShippingZones(): ShippingZone[] {
  return queryAll<ShippingZone>("SELECT * FROM shipping_zones ORDER BY city ASC, zone ASC");
}

export function findShipping(city: string): ShippingZone | null {
  const normalized = searchNormalize(city);
  const zones = getShippingZones().filter((z) => z.active);
  const match = zones.find(
    (z) => searchNormalize(z.city) === normalized || searchNormalize(z.zone ?? "") === normalized
  );
  return match ?? null;
}

export function getOrderByCode(code: string): Order | null {
  return queryOne<Order>("SELECT * FROM orders WHERE code = ?", [code]);
}

export function getOrderById(id: number): Order | null {
  return queryOne<Order>("SELECT * FROM orders WHERE id = ?", [id]);
}

export function getOrderItems(orderId: number): OrderItem[] {
  return queryAll<OrderItem>(
    `SELECT oi.*, p.slug, p.image FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = ? ORDER BY oi.id ASC`,
    [orderId]
  );
}

export function nextOrderSeq(): number {
  const row = queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM orders");
  return Number(row?.total ?? 0) + 1;
}

export function logEvent(
  type: string,
  data: { productId?: number | null; path?: string | null; sessionId?: string | null; meta?: unknown } = {}
) {
  try {
    execute("INSERT INTO events (type, product_id, path, session_id, meta, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
      type,
      data.productId ?? null,
      data.path ?? null,
      data.sessionId ?? null,
      data.meta ? JSON.stringify(data.meta).slice(0, 2000) : null,
      new Date().toISOString(),
    ]);
  } catch {
    /* la analitica nunca debe romper la tienda */
  }
}

export function countProducts(): { total: number; active: number; out: number; low: number; untracked: number } {
  const row = queryOne<{ total: number; active: number; out: number; low: number; untracked: number }>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active,
            SUM(CASE WHEN active = 1 AND manage_stock = 1 AND stock <= 0 THEN 1 ELSE 0 END) AS out,
            SUM(CASE WHEN manage_stock = 1 AND stock > 0 AND stock <= low_stock_threshold THEN 1 ELSE 0 END) AS low,
            SUM(CASE WHEN manage_stock = 0 THEN 1 ELSE 0 END) AS untracked
       FROM products`
  );
  return {
    total: Number(row?.total ?? 0),
    active: Number(row?.active ?? 0),
    out: Number(row?.out ?? 0),
    low: Number(row?.low ?? 0),
    untracked: Number(row?.untracked ?? 0),
  };
}
