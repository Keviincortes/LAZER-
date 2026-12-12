import { execute, queryAll, queryOne } from "./db";
import { ensureAdminAccount } from "./auth";
import { getSettings } from "./settings";

/**
 * Siembra idempotente de la configuracion inicial de la tienda.
 * Solo crea registros cuando la tabla correspondiente esta vacia, por lo que
 * puede ejecutarse en cada arranque sin sobrescribir decisiones del administrador.
 */
let lastRun = 0;

export function ensureSeed(): void {
  ensureAdminAccount();
  getSettings();
  if (Date.now() - lastRun < 30_000) return;
  lastRun = Date.now();

  seedShipping();
  seedBanners();
  seedFeatured();
  seedCategoryPresentation();
}

function seedShipping() {
  const row = queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM shipping_zones");
  if (Number(row?.total ?? 0) > 0) return;
  const zones: [string, string, number, number | null, number, number][] = [
    ["Bogotá", "Bogotá D.C.", 0, null, 1, 2],
    ["Soacha", "Cundinamarca", 8000, 200000, 1, 2],
    ["Chía", "Cundinamarca", 10000, 250000, 1, 2],
    ["Funza", "Cundinamarca", 10000, 250000, 1, 2],
    ["Medellín", "Antioquia", 18000, 300000, 2, 3],
    ["Cali", "Valle del Cauca", 18000, 300000, 2, 3],
    ["Barranquilla", "Atlántico", 20000, 300000, 2, 4],
    ["Cartagena", "Bolívar", 20000, 300000, 2, 4],
    ["Bucaramanga", "Santander", 18000, 300000, 2, 3],
    ["Pereira", "Risaralda", 18000, 300000, 2, 3],
    ["Manizales", "Caldas", 18000, 300000, 2, 3],
    ["Ibagué", "Tolima", 18000, 300000, 2, 3],
    ["Villavicencio", "Meta", 20000, 300000, 2, 4],
    ["Cúcuta", "Norte de Santander", 22000, 300000, 2, 4],
    ["Santa Marta", "Magdalena", 22000, 300000, 2, 4],
    ["Neiva", "Huila", 20000, 300000, 2, 4],
    ["Armenia", "Quindío", 18000, 300000, 2, 4],
    ["Pasto", "Nariño", 22000, 300000, 3, 5],
  ];
  for (const [city, zone, fee, freeOver, min, max] of zones) {
    execute(
      `INSERT INTO shipping_zones (city, zone, fee, free_over, eta_min_days, eta_max_days, active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [city, zone, fee, freeOver, min, max]
    );
  }
  execute(
    `INSERT INTO shipping_zones (city, zone, fee, free_over, eta_min_days, eta_max_days, active, notes)
     VALUES ('Otras ciudades', 'Nacional', 25000, 400000, 3, 5, 1, 'Tarifa nacional estandar')`
  );
}

function seedBanners() {
  const row = queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM banners");
  if (Number(row?.total ?? 0) > 0) return;
  const pick = (categorySlug: string) =>
    queryOne<{ name: string; image: string; slug: string }>(
      `SELECT p.name, p.image, p.slug FROM products p
         LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.active = 1 AND p.image IS NOT NULL AND (c.slug = ? OR c.parent_id = (SELECT id FROM categories WHERE slug = ?))
        ORDER BY p.price_final DESC LIMIT 1`,
      [categorySlug, categorySlug]
    );

  const audio = pick("audio");
  const belleza = pick("belleza");
  const hogar = pick("hogar");

  const banners = [
    {
      title: "Sonido que se siente",
      subtitle:
        "Parlantes, cabinas y equipos de audio de importación directa. Precios por unidad y envío a toda Colombia.",
      eyebrow: "Importadores directos",
      tag: "SONIDO",
      image: audio?.image ?? null,
      cta: "Ver sonido",
      url: "/categoria/audio",
      theme: "orange",
    },
    {
      title: "Belleza profesional en casa",
      subtitle: "Planchas, secadores y máquinas de corte con tecnología de salón, al mejor precio.",
      eyebrow: "Nuevos ingresos",
      tag: "BELLEZA",
      image: belleza?.image ?? null,
      cta: "Ver belleza",
      url: "/categoria/belleza",
      theme: "gold",
    },
    {
      title: "Tu hogar, más inteligente",
      subtitle: "Cocina, organización y tecnología para el día a día. Compra fácil y recibe en casa.",
      eyebrow: "Envío gratis en Bogotá",
      tag: "HOGAR",
      image: hogar?.image ?? null,
      cta: "Ver hogar",
      url: "/categoria/hogar",
      theme: "dark",
    },
  ];

  banners.forEach((banner, index) => {
    execute(
      `INSERT INTO banners (placement, title, subtitle, tag, eyebrow, image_desktop, image_mobile,
                            cta_label, cta_url, secondary_label, secondary_url, theme, sort_order, active)
       VALUES ('hero', ?, ?, ?, ?, ?, ?, ?, ?, 'Pedir por WhatsApp', '/carrito', ?, ?, 1)`,
      [
        banner.title,
        banner.subtitle,
        banner.tag,
        banner.eyebrow,
        banner.image,
        banner.image,
        banner.cta,
        banner.url,
        banner.theme,
        index,
      ]
    );
  });
}

function seedFeatured() {
  const featured = queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM products WHERE featured = 1");
  if (Number(featured?.total ?? 0) > 0) return;
  const total = queryOne<{ total: number }>("SELECT COUNT(*) AS total FROM products WHERE active = 1");
  if (Number(total?.total ?? 0) === 0) return;

  const tops = queryAll<{ id: number }>(
    "SELECT id FROM categories WHERE parent_id IS NULL AND active = 1 ORDER BY sort_order ASC"
  );
  const chosen = new Set<number>();
  for (const top of tops) {
    const rows = queryAll<{ id: number }>(
      `SELECT p.id FROM products p
        WHERE p.active = 1 AND p.image IS NOT NULL
          AND (p.category_id = ? OR p.category_id IN (SELECT id FROM categories WHERE parent_id = ?))
        ORDER BY p.is_new DESC, p.price_final DESC LIMIT 2`,
      [top.id, top.id]
    );
    rows.forEach((r) => chosen.add(Number(r.id)));
    if (chosen.size >= 12) break;
  }
  for (const id of chosen) {
    execute("UPDATE products SET featured = 1 WHERE id = ?", [id]);
  }
}

const CATEGORY_ICONS: Record<string, string> = {
  pc: "cpu",
  belleza: "sparkles",
  hogar: "home",
  juguetes: "gamepad",
  audio: "speaker",
  tecnologia: "chip",
  variado: "grid",
};

function seedCategoryPresentation() {
  for (const [slug, icon] of Object.entries(CATEGORY_ICONS)) {
    execute("UPDATE categories SET icon = ? WHERE slug = ? AND (icon IS NULL OR icon = '')", [icon, slug]);
  }
  const missingImage = queryAll<{ id: number }>(
    "SELECT id FROM categories WHERE image IS NULL AND parent_id IS NULL"
  );
  for (const cat of missingImage) {
    const product = queryOne<{ image: string }>(
      `SELECT image FROM products WHERE category_id = ? AND image IS NOT NULL AND active = 1
        ORDER BY featured DESC, price_final DESC LIMIT 1`,
      [cat.id]
    );
    if (product?.image) execute("UPDATE categories SET image = ? WHERE id = ?", [product.image, cat.id]);
  }
}
