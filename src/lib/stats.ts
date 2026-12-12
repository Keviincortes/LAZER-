import { queryAll, queryOne } from "./db";

export type DashboardStats = {
  ordersTotal: number;
  ordersPending: number;
  ordersContacted: number;
  ordersConfirmed: number;
  ordersDelivered: number;
  ordersCancelled: number;
  revenue: number;
  avgTicket: number;
  visits: number;
  productViews: number;
  whatsappClicks: number;
  addToCarts: number;
  conversion: number;
  productsTotal: number;
  productsActive: number;
  productsOut: number;
  productsLow: number;
  productsUntracked: number;
  customers: number;
  todayOrders: number;
  todayRevenue: number;
};

const ORDER_REVENUE_STATUSES = "('confirmado','en_preparacion','despachado','entregado')";

export function getDashboardStats(days = 30): DashboardStats {
  const since = `-${days} days`;
  const orders = queryOne<{
    total: number;
    pending: number;
    contacted: number;
    confirmed: number;
    delivered: number;
    cancelled: number;
    today: number;
  }>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN status = 'pendiente' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status = 'contactado' THEN 1 ELSE 0 END) AS contacted,
            SUM(CASE WHEN status = 'confirmado' THEN 1 ELSE 0 END) AS confirmed,
            SUM(CASE WHEN status = 'entregado' THEN 1 ELSE 0 END) AS delivered,
            SUM(CASE WHEN status = 'cancelado' THEN 1 ELSE 0 END) AS cancelled,
            SUM(CASE WHEN date(created_at) = date('now') THEN 1 ELSE 0 END) AS today
       FROM orders WHERE created_at >= datetime('now', ?)`,
    [since]
  );

  const revenue = queryOne<{ revenue: number; count: number }>(
    `SELECT COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS count FROM orders
      WHERE status IN ${ORDER_REVENUE_STATUSES} AND created_at >= datetime('now', ?)`,
    [since]
  );

  const todayRevenue = queryOne<{ revenue: number }>(
    `SELECT COALESCE(SUM(total), 0) AS revenue FROM orders
      WHERE status IN ${ORDER_REVENUE_STATUSES} AND date(created_at) = date('now')`
  );

  const events = queryOne<{ visits: number; productViews: number; whatsapp: number; carts: number }>(
    `SELECT
       SUM(CASE WHEN type = 'page_view' THEN 1 ELSE 0 END) AS visits,
       SUM(CASE WHEN type = 'product_view' THEN 1 ELSE 0 END) AS productViews,
       SUM(CASE WHEN type = 'whatsapp_click' THEN 1 ELSE 0 END) AS whatsapp,
       SUM(CASE WHEN type = 'add_to_cart' THEN 1 ELSE 0 END) AS carts
     FROM events WHERE created_at >= datetime('now', ?)`,
    [since]
  );

  const products = queryOne<{ total: number; active: number; out: number; low: number; untracked: number }>(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active,
            SUM(CASE WHEN active = 1 AND manage_stock = 1 AND stock <= 0 THEN 1 ELSE 0 END) AS out,
            SUM(CASE WHEN manage_stock = 1 AND stock > 0 AND stock <= low_stock_threshold THEN 1 ELSE 0 END) AS low,
            SUM(CASE WHEN manage_stock = 0 THEN 1 ELSE 0 END) AS untracked
       FROM products`
  );

  const customers = queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM customers");

  const visits = Number(events?.visits ?? 0);
  const confirmedCount = Number(revenue?.count ?? 0);

  return {
    ordersTotal: Number(orders?.total ?? 0),
    ordersPending: Number(orders?.pending ?? 0),
    ordersContacted: Number(orders?.contacted ?? 0),
    ordersConfirmed: Number(orders?.confirmed ?? 0),
    ordersDelivered: Number(orders?.delivered ?? 0),
    ordersCancelled: Number(orders?.cancelled ?? 0),
    revenue: Number(revenue?.revenue ?? 0),
    avgTicket: confirmedCount ? Math.round(Number(revenue?.revenue ?? 0) / confirmedCount) : 0,
    visits,
    productViews: Number(events?.productViews ?? 0),
    whatsappClicks: Number(events?.whatsapp ?? 0),
    addToCarts: Number(events?.carts ?? 0),
    conversion: visits > 0 ? (Number(orders?.total ?? 0) / visits) * 100 : 0,
    productsTotal: Number(products?.total ?? 0),
    productsActive: Number(products?.active ?? 0),
    productsOut: Number(products?.out ?? 0),
    productsLow: Number(products?.low ?? 0),
    productsUntracked: Number(products?.untracked ?? 0),
    customers: Number(customers?.total ?? 0),
    todayOrders: Number(orders?.today ?? 0),
    todayRevenue: Number(todayRevenue?.revenue ?? 0),
  };
}

export function getOrdersSeries(days = 14): { day: string; orders: number; revenue: number }[] {
  const rows = queryAll<{ day: string; orders: number; revenue: number }>(
    `SELECT date(created_at) AS day, COUNT(*) AS orders,
            COALESCE(SUM(CASE WHEN status IN ${ORDER_REVENUE_STATUSES} THEN total ELSE 0 END), 0) AS revenue
       FROM orders WHERE created_at >= datetime('now', ?)
      GROUP BY date(created_at) ORDER BY day ASC`,
    [`-${days} days`]
  );
  const map = new Map(rows.map((row) => [row.day, row]));
  const series: { day: string; orders: number; revenue: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const found = map.get(key);
    series.push({ day: key, orders: Number(found?.orders ?? 0), revenue: Number(found?.revenue ?? 0) });
  }
  return series;
}

export function getVisitsSeries(days = 14): { day: string; visits: number; carts: number; whatsapp: number }[] {
  const rows = queryAll<{ day: string; visits: number; carts: number; whatsapp: number }>(
    `SELECT date(created_at) AS day,
            SUM(CASE WHEN type='page_view' THEN 1 ELSE 0 END) AS visits,
            SUM(CASE WHEN type='add_to_cart' THEN 1 ELSE 0 END) AS carts,
            SUM(CASE WHEN type='whatsapp_click' THEN 1 ELSE 0 END) AS whatsapp
       FROM events WHERE created_at >= datetime('now', ?) GROUP BY date(created_at)`,
    [`-${days} days`]
  );
  const map = new Map(rows.map((row) => [row.day, row]));
  const series: { day: string; visits: number; carts: number; whatsapp: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const found = map.get(key);
    series.push({
      day: key,
      visits: Number(found?.visits ?? 0),
      carts: Number(found?.carts ?? 0),
      whatsapp: Number(found?.whatsapp ?? 0),
    });
  }
  return series;
}

export function getTopViewedProducts(limit = 6, days = 30) {
  return queryAll<{ id: number; name: string; slug: string; image: string | null; views: number; price: number }>(
    `SELECT p.id, p.name, p.slug, p.image, p.price_final AS price, COUNT(e.id) AS views
       FROM events e JOIN products p ON p.id = e.product_id
      WHERE e.type = 'product_view' AND e.created_at >= datetime('now', ?)
      GROUP BY p.id ORDER BY views DESC LIMIT ?`,
    [`-${days} days`, limit]
  );
}

export function getTopSoldProducts(limit = 6, days = 90) {
  return queryAll<{ id: number; name: string; slug: string; sold: number; revenue: number }>(
    `SELECT p.id, p.name, p.slug, SUM(oi.qty) AS sold, SUM(oi.line_total) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       JOIN products p ON p.id = oi.product_id
      WHERE o.status NOT IN ('cancelado') AND o.created_at >= datetime('now', ?)
      GROUP BY p.id ORDER BY sold DESC LIMIT ?`,
    [`-${days} days`, limit]
  );
}

export function getCategoryPerformance(limit = 6) {
  return queryAll<{ name: string; total: number }>(
    `SELECT c.name, COUNT(p.id) AS total
       FROM categories c LEFT JOIN products p ON p.category_id = c.id AND p.active = 1
      WHERE c.parent_id IS NULL
      GROUP BY c.id ORDER BY total DESC LIMIT ?`,
    [limit]
  );
}

export function getEventsBreakdown(days = 30) {
  return queryAll<{ type: string; total: number }>(
    `SELECT type, COUNT(*) AS total FROM events WHERE created_at >= datetime('now', ?)
      GROUP BY type ORDER BY total DESC`,
    [`-${days} days`]
  );
}
