import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { queryAll, queryOne, execute, transaction, nowIso } from "./db";
import { calcSalePrice } from "./pricing";
import { deaccent, searchNormalize, slugify } from "./utils";
import { DEFAULT_CATEGORY_PARENTS, FALLBACK_CATEGORIES } from "./import-defaults";

export const FIRESTORE_CATALOG_URL =
  process.env.LAZER_SOURCE_URL ||
  "https://firestore.googleapis.com/v1/projects/lazer-electronic-store/databases/(default)/documents/catalog/data?key=AIzaSyBo5SXBqx-V8zawcJgH9fN3HX4OiBL8Te0";

const SOURCE_ORIGIN = "https://lazermayorista.com/";
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "products");
const CACHE_FILE = path.join(process.cwd(), "data", "image-cache.json");

type SourceProduct = {
  id: number | string;
  name: string;
  reference?: string | null;
  category?: string | null;
  priceMayorista?: number | string | null;
  priceCatalogo?: number | string | null;
  image?: string | null;
  extraCategories?: string[];
  active?: boolean;
  isNew?: boolean;
  unitsPerPack?: number;
  packLabel?: string | null;
  icon?: string;
  gallery?: string[];
};

export type ImportReport = {
  runId: number;
  source: string;
  found: number;
  imported: number;
  updated: number;
  duplicates: number;
  noPrice: number;
  noImage: number;
  inactive: number;
  errors: { id: string | number; name: string; error: string }[];
  durationMs: number;
  totals: { products: number; active: number };
};

export type ImportProgress = {
  status: "idle" | "running" | "done" | "error";
  found: number;
  processed: number;
  imported: number;
  updated: number;
  duplicates: number;
  noImage: number;
  errors: number;
  message: string;
  startedAt: string | null;
  finishedAt: string | null;
  report?: ImportReport;
};

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function decodeFirestore(value: unknown): unknown {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) {
    const arr = (v.arrayValue as { values?: unknown[] } | undefined)?.values ?? [];
    return arr.map(decodeFirestore);
  }
  if ("mapValue" in v) {
    const fields = (v.mapValue as { fields?: Record<string, unknown> } | undefined)?.fields ?? {};
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(fields)) out[key] = decodeFirestore(val);
    return out;
  }
  return null;
}

async function fetchSource(): Promise<{ products: SourceProduct[]; categories: { slug: string; label: string }[]; parents: Record<string, string> }> {
  const res = await fetch(FIRESTORE_CATALOG_URL, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(
      `No se pudo leer el catalogo de origen (HTTP ${res.status}). Verifica el enlace del catalogo original.`
    );
  }
  const payload = (await res.json()) as { fields?: Record<string, unknown> };
  const fields = payload.fields ?? {};
  const products = (decodeFirestore(fields.products) ?? []) as SourceProduct[];
  const categories = (decodeFirestore(fields.categories) ?? []) as { slug: string; label: string }[];
  const parents = (decodeFirestore(fields.categoryParents) ?? {}) as Record<string, string>;
  return { products, categories, parents };
}

function resolveImageUrl(raw: string): string {
  if (!raw) return "";
  if (raw.startsWith("data:")) return raw;
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `${SOURCE_ORIGIN}${raw.replace(/^\/+/, "")}`;
}

type CachedImage = { source: string; thumb: string; large: string; blur: string; hash: string };
let imageCache: Record<string, CachedImage> | null = null;

function loadCache(): Record<string, CachedImage> {
  if (imageCache) return imageCache;
  try {
    const raw = fs.readFileSync(CACHE_FILE, "utf8");
    imageCache = JSON.parse(raw) as Record<string, CachedImage>;
  } catch {
    imageCache = {};
  }
  return imageCache;
}

function saveCache() {
  try {
    fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    fs.writeFileSync(CACHE_FILE, JSON.stringify(imageCache ?? {}));
  } catch {
    /* ignore */
  }
}

async function downloadBuffer(url: string, attempt = 1): Promise<Buffer> {
  if (url.startsWith("data:")) {
    const base64 = url.split(",")[1] ?? "";
    return Buffer.from(base64, "base64");
  }
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } catch (error) {
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 600 * attempt));
      return downloadBuffer(url, attempt + 1);
    }
    throw error;
  }
}

/** Descarga y optimiza la foto del producto. Devuelve rutas publicas. */
async function prepareImage(sourceUrl: string, sourceId: string): Promise<CachedImage> {
  const cache = loadCache();
  const cached = cache[sourceUrl];
  if (
    cached &&
    fs.existsSync(path.join(process.cwd(), "public", cached.thumb)) &&
    fs.existsSync(path.join(process.cwd(), "public", cached.large))
  ) {
    return cached;
  }

  const buffer = await downloadBuffer(sourceUrl);
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const hash = createHash("sha1").update(sourceUrl).digest("hex").slice(0, 10);
  const baseName = `${sourceId}-${hash}`;
  const largeName = `${baseName}-1200.webp`;
  const thumbName = `${baseName}-600.webp`;

  const pipeline = sharp(buffer, { failOn: "none" }).rotate();
  const meta = await pipeline.metadata();
  if (!meta.width || !meta.height) throw new Error("Imagen invalida");

  await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 })
    .toFile(path.join(UPLOAD_DIR, largeName));

  await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(UPLOAD_DIR, thumbName));

  const blurBuffer = await sharp(buffer, { failOn: "none" })
    .rotate()
    .resize({ width: 20 })
    .webp({ quality: 35 })
    .toBuffer();

  const entry: CachedImage = {
    source: sourceUrl,
    thumb: `/uploads/products/${thumbName}`,
    large: `/uploads/products/${largeName}`,
    blur: `data:image/webp;base64,${blurBuffer.toString("base64")}`,
    hash,
  };
  cache[sourceUrl] = entry;
  return entry;
}

function uniqueSlug(base: string, used: Set<string>, fallbackId: string): string {
  let candidate = base || `producto-${fallbackId}`;
  if (used.has(candidate)) candidate = `${candidate}-${fallbackId}`;
  let i = 2;
  while (used.has(candidate)) {
    candidate = `${base}-${fallbackId}-${i}`;
    i += 1;
  }
  used.add(candidate);
  return candidate;
}

type CategoryRow = { id: number; slug: string; parent_id: number | null };

function ensureCategories(
  sourceCategories: { slug: string; label: string }[],
  parents: Record<string, string>
): Map<string, CategoryRow> {
  const existing = queryAll<CategoryRow>("SELECT id, slug, parent_id FROM categories");
  const map = new Map(existing.map((c) => [c.slug, c]));
  const labels = new Map<string, string>();
  for (const cat of FALLBACK_CATEGORIES) labels.set(cat.slug, cat.label);
  for (const cat of sourceCategories) if (cat.slug && cat.label) labels.set(cat.slug, cat.label);
  for (const [child, parent] of Object.entries({ ...DEFAULT_CATEGORY_PARENTS, ...parents })) {
    if (!labels.has(child)) labels.set(child, child.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase()));
    if (!labels.has(parent)) labels.set(parent, parent.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase()));
  }

  // Primero las raices, luego las hijas.
  const parentOf = new Map(Object.entries({ ...DEFAULT_CATEGORY_PARENTS, ...parents }));
  const roots = [...labels.keys()].filter((slug) => !parentOf.get(slug));
  const children = [...labels.keys()].filter((slug) => parentOf.get(slug));

  const insert = (slug: string, name: string, parentId: number | null, sort: number) => {
    const row = queryOne<CategoryRow>(
      "INSERT INTO categories (slug, name, parent_id, sort_order, active, show_in_home) VALUES (?, ?, ?, ?, 1, ?) RETURNING id, slug, parent_id",
      [slug, name, parentId, sort, parentId === null ? 1 : 0]
    );
    if (!row) throw new Error(`No se pudo crear la categoria ${slug}`);
    map.set(slug, row);
    return row;
  };

  roots.forEach((slug, index) => {
    if (!map.has(slug)) insert(slug, labels.get(slug) ?? slug, null, index);
  });
  children.forEach((slug, index) => {
    if (map.has(slug)) return;
    const parentSlug = parentOf.get(slug);
    let parent = parentSlug ? map.get(parentSlug) : null;
    if (parentSlug && !parent) {
      parent = insert(parentSlug, labels.get(parentSlug) ?? parentSlug, null, roots.length + index);
    }
    insert(slug, labels.get(slug) ?? slug, parent?.id ?? null, index);
  });
  return map;
}

/* ------------------------------------------------------------------ */
/* Importación                                                         */
/* ------------------------------------------------------------------ */

type GlobalState = { progress: ImportProgress; running: boolean };
const g = globalThis as unknown as { __lazer_import?: GlobalState };
const state: GlobalState = (g.__lazer_import ||= {
  running: false,
  progress: {
    status: "idle",
    found: 0,
    processed: 0,
    imported: 0,
    updated: 0,
    duplicates: 0,
    noImage: 0,
    errors: 0,
    message: "",
    startedAt: null,
    finishedAt: null,
  },
});

export function getImportProgress(): ImportProgress {
  return state.progress;
}

export function isImportRunning(): boolean {
  return state.running;
}

export async function runImport(options: { downloadImages?: boolean; limit?: number } = {}): Promise<ImportReport> {
  const startedAt = Date.now();
  const downloadImages = options.downloadImages !== false;
  state.progress = {
    status: "running",
    found: 0,
    processed: 0,
    imported: 0,
    updated: 0,
    duplicates: 0,
    noImage: 0,
    errors: 0,
    message: "Conectando con el catálogo original…",
    startedAt: new Date().toISOString(),
    finishedAt: null,
  };

  const runRow = queryOne<{ id: number }>(
    "INSERT INTO import_runs (source, status) VALUES (?, 'running') RETURNING id",
    [FIRESTORE_CATALOG_URL]
  );
  const runId = Number(runRow?.id ?? 0);

  const report: ImportReport = {
    runId,
    source: FIRESTORE_CATALOG_URL,
    found: 0,
    imported: 0,
    updated: 0,
    duplicates: 0,
    noPrice: 0,
    noImage: 0,
    inactive: 0,
    errors: [],
    durationMs: 0,
    totals: { products: 0, active: 0 },
  };

  try {
    const { products, categories, parents } = await fetchSource();
    const batch = nowIso();
    const total = options.limit ? Math.min(options.limit, products.length) : products.length;
    state.progress.found = total;
    state.progress.message = `Catálogo encontrado: ${products.length} productos.`;

    const categoryMap = ensureCategories(categories, parents);

    const existingSlugs = new Set(
      queryAll<{ slug: string }>("SELECT slug FROM products").map((r) => r.slug)
    );
    const existingBySource = new Map<number, { id: number; image: string | null; slug: string }>();
    for (const row of queryAll<{ id: number; source_id: number; image: string | null; slug: string }>(
      "SELECT id, source_id, image, slug FROM products WHERE source_id IS NOT NULL"
    )) {
      existingBySource.set(Number(row.source_id), row);
    }
    const knownImages = new Set(
      queryAll<{ source_image_url: string }>(
        "SELECT source_image_url FROM products WHERE source_image_url IS NOT NULL"
      ).map((r) => r.source_image_url)
    );

    const failed: ImportReport["errors"] = [];

    for (let index = 0; index < total; index += 1) {
      const item = products[index];
      const sourceId = Number(item.id);
      try {
        if (!item?.name) throw new Error("Producto sin nombre");
        const wholesale = Number(item.priceMayorista ?? 0);
        if (!wholesale || wholesale <= 0) {
          report.noPrice += 1;
          state.progress.processed = index + 1;
          continue;
        }

        const primaryCategorySlug = item.category || "variado";
        const category = categoryMap.get(primaryCategorySlug) ?? categoryMap.get("variado") ?? null;

        const rawImage = item.image ? String(item.image) : "";
        const sourceImageUrl = resolveImageUrl(rawImage);
        const existing = existingBySource.get(sourceId);

        // Control de duplicados: mismo id de origen -> actualizar.
        // Misma foto de origen con otro id -> duplicado, no se duplica el registro.
        if (!existing && sourceImageUrl && knownImages.has(sourceImageUrl)) {
          report.duplicates += 1;
          state.progress.duplicates = report.duplicates;
          state.progress.processed = index + 1;
          continue;
        }

        let image: CachedImage | null = null;
        if (sourceImageUrl && downloadImages) {
          try {
            image = await prepareImage(sourceImageUrl, String(sourceId));
          } catch (error) {
            report.noImage += 1;
            failed.push({ id: sourceId, name: item.name, error: `Imagen: ${(error as Error).message}` });
          }
        }

        const isActive = item.active === false ? 0 : 1;
        if (!isActive) report.inactive += 1;

        const salePrice = calcSalePrice(wholesale, 30);
        const categoryNames = [category?.slug ? categoryMap.get(category.slug) : null]
          .filter(Boolean)
          .map((c) => c?.slug ?? "")
          .join(" ");
        const categoryLabel = primaryCategorySlug.replace(/-/g, " ");
        const extraCats = Array.isArray(item.extraCategories) ? item.extraCategories : [];
        const searchText = searchNormalize(
          [
            item.name,
            item.reference ?? "",
            `LZ-${String(sourceId).padStart(4, "0")}`,
            categoryLabel,
            categoryNames,
            extraCats.join(" "),
            item.packLabel ?? "",
            deaccent(item.name),
          ].join(" ")
        );

        const payload = {
          name: String(item.name).trim(),
          reference: item.reference ? String(item.reference).trim() : null,
          category_id: category?.id ?? null,
          price_wholesale: Math.round(wholesale),
          markup_pct: 30,
          auto_price: 1,
          price_calculated: salePrice,
          price_final: salePrice,
          price_manual: 0,
          compare_at_price: null,
          units_per_pack: Number(item.unitsPerPack) > 0 ? Number(item.unitsPerPack) : 1,
          pack_label: item.packLabel ? String(item.packLabel) : null,
          is_new: item.isNew ? 1 : 0,
          active: isActive,
          search_text: searchText,
          source_image_url: sourceImageUrl || null,
          source_price_catalogo: item.priceCatalogo ? Math.round(Number(item.priceCatalogo)) : null,
          import_batch: batch,
        };

        if (existing) {
          execute(
            `UPDATE products SET
               name = ?, reference = ?, category_id = ?, price_wholesale = ?, markup_pct = ?,
               price_calculated = ?, price_final = ?,
               units_per_pack = ?, pack_label = ?, is_new = ?, active = ?,
               search_text = ?, source_image_url = ?,
               source_price_catalogo = COALESCE(?, source_price_catalogo),
               image = COALESCE(?, image), image_thumb = COALESCE(?, image_thumb),
               image_large = COALESCE(?, image_large), blur = COALESCE(?, blur),
               import_batch = ?, updated_at = datetime('now')
             WHERE id = ?`,
            [
              payload.name,
              payload.reference,
              payload.category_id,
              payload.price_wholesale,
              payload.markup_pct,
              payload.price_calculated,
              payload.price_final,
              payload.units_per_pack,
              payload.pack_label,
              payload.is_new,
              payload.active,
              payload.search_text,
              payload.source_image_url,
              payload.source_price_catalogo,
              image?.large ?? null,
              image?.thumb ?? null,
              image?.large ?? null,
              image?.blur ?? null,
              payload.import_batch,
              existing.id,
            ]
          );
          report.updated += 1;
          state.progress.updated = report.updated;
        } else {
          const slug = uniqueSlug(slugify(`${item.name}-${item.reference ?? ""}`), existingSlugs, String(sourceId));
          const row = queryOne<{ id: number }>(
            `INSERT INTO products
              (source_id, sku, name, slug, reference, category_id, price_wholesale, markup_pct,
               auto_price, price_calculated, price_final, price_manual, compare_at_price,
               units_per_pack, pack_label, is_new, active, search_text, source_image_url,
               source_price_catalogo, image, image_thumb, image_large, blur, import_batch)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             RETURNING id`,
            [
              sourceId,
              `LZ-${String(sourceId).padStart(4, "0")}`,
              payload.name,
              slug,
              payload.reference,
              payload.category_id,
              payload.price_wholesale,
              payload.markup_pct,
              payload.auto_price,
              payload.price_calculated,
              payload.price_final,
              payload.price_manual,
              payload.compare_at_price,
              payload.units_per_pack,
              payload.pack_label,
              payload.is_new,
              payload.active,
              payload.search_text,
              payload.source_image_url,
              payload.source_price_catalogo,
              image?.large ?? null,
              image?.thumb ?? null,
              image?.large ?? null,
              image?.blur ?? null,
              payload.import_batch,
            ]
          );
          const newId = Number(row?.id ?? 0);
          existingBySource.set(sourceId, { id: newId, image: image?.large ?? null, slug });
          if (sourceImageUrl) knownImages.add(sourceImageUrl);
          report.imported += 1;
          state.progress.imported = report.imported;

          // Galeria adicional (si el origen la trae).
          if (Array.isArray(item.gallery) && item.gallery.length && downloadImages) {
            for (const [gIndex, galleryUrl] of item.gallery.slice(0, 4).entries()) {
              try {
                const prepared = await prepareImage(resolveImageUrl(String(galleryUrl)), `${sourceId}g${gIndex}`);
                execute(
                  "INSERT INTO product_images (product_id, url, thumb, large, alt, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
                  [newId, prepared.large, prepared.thumb, prepared.large, payload.name, gIndex + 1]
                );
              } catch {
                /* galeria opcional */
              }
            }
          }
        }

        // Categorias adicionales del producto.
        const productId = existing?.id ?? existingBySource.get(sourceId)?.id;
        if (productId) {
          execute("DELETE FROM product_categories WHERE product_id = ?", [productId]);
          for (const extra of extraCats) {
            const cat = categoryMap.get(String(extra));
            if (cat) {
              execute(
                "INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES (?, ?)",
                [productId, cat.id]
              );
            }
          }
        }
      } catch (error) {
        failed.push({ id: item?.id ?? index, name: item?.name ?? "(sin nombre)", error: (error as Error).message });
      }

      report.found = index + 1;
      state.progress.processed = index + 1;
      if (index % 40 === 0) saveCache();
      if (index % 15 === 0) {
        state.progress.message = `Importando ${index + 1} de ${total}…`;
        execute(
          `UPDATE import_runs SET found = ?, imported = ?, updated = ?, duplicates = ?, no_price = ?, no_image = ?, inactive = ?
            WHERE id = ?`,
          [
            report.found,
            report.imported,
            report.updated,
            report.duplicates,
            report.noPrice,
            report.noImage,
            report.inactive,
            runId,
          ]
        );
      }
    }

    saveCache();
    report.errors = failed.slice(0, 200);
    const totals = queryOne<{ total: number; active: number }>(
      "SELECT COUNT(*) AS total, SUM(active) AS active FROM products"
    );
    report.totals = { products: Number(totals?.total ?? 0), active: Number(totals?.active ?? 0) };
    report.durationMs = Date.now() - startedAt;

    execute(
      `UPDATE import_runs SET status = 'done', finished_at = datetime('now'), found = ?, imported = ?, updated = ?,
              duplicates = ?, no_price = ?, no_image = ?, inactive = ?, errors = ?, report = ? WHERE id = ?`,
      [
        report.found,
        report.imported,
        report.updated,
        report.duplicates,
        report.noPrice,
        report.noImage,
        report.inactive,
        JSON.stringify(report.errors),
        JSON.stringify({ ...report, errors: report.errors.length }),
        runId,
      ]
    );

    state.progress.status = "done";
    state.progress.finishedAt = new Date().toISOString();
    state.progress.message = `Importación finalizada: ${report.imported} nuevos, ${report.updated} actualizados, ${report.duplicates} duplicados.`;
    state.progress.errors = failed.length;
    state.progress.report = report;
    return report;
  } catch (error) {
    const message = (error as Error).message;
    execute("UPDATE import_runs SET status = 'error', finished_at = datetime('now'), errors = ? WHERE id = ?", [
      JSON.stringify([{ error: message }]),
      runId,
    ]);
    state.progress.status = "error";
    state.progress.message = message;
    state.progress.finishedAt = new Date().toISOString();
    state.progress.report = report;
    throw error;
  } finally {
    state.running = false;
  }
}

export function startImport(options: { downloadImages?: boolean; limit?: number } = {}): ImportProgress {
  if (state.running) return state.progress;
  state.running = true;
  void runImport(options).catch((error) => {
    console.error("[import]", error);
  });
  return state.progress;
}

/** Normaliza y valida los datos de la fuente (util para el reporte de auditoría). */
export function auditSource(products: SourceProduct[]) {
  const ids = new Set<number>();
  let duplicates = 0;
  let noPrice = 0;
  let noImage = 0;
  let inactive = 0;
  const images = new Set<string>();
  for (const p of products) {
    const id = Number(p.id);
    if (ids.has(id)) duplicates += 1;
    ids.add(id);
    if (!Number(p.priceMayorista)) noPrice += 1;
    if (!p.image) noImage += 1;
    if (p.active === false) inactive += 1;
    if (p.image) images.add(String(p.image));
  }
  return {
    found: products.length,
    uniqueIds: ids.size,
    duplicates,
    noPrice,
    noImage,
    inactive,
    uniqueImages: images.size,
  };
}

export { transaction };
