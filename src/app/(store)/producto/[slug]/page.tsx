import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail, type ProductView } from "@/components/store/product-detail";
import { ProductGrid } from "@/components/store/product-card";
import { Breadcrumbs } from "@/components/store/pagination";
import { Icon } from "@/components/ui/icons";
import {
  getProductBySlug,
  getProductCategories,
  getProductImages,
  getProductVariants,
  getRelatedProducts,
  logEvent,
} from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { absoluteUrl, productJsonLd, breadcrumbJsonLd, toCard } from "@/lib/seo";
import { formatCop, formatNumber } from "@/lib/pricing";
import { truncate } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Producto no encontrado" };
  const settings = getSettings();
  const title = product.seo_title || `${product.name}${product.reference ? ` · ${product.reference}` : ""}`;
  const description =
    product.seo_description ||
    product.short_description ||
    truncate(
      `${product.name} en ${settings.store.name}. Precio por unidad ${formatCop(product.price_final)}${
        product.reference ? `, referencia ${product.reference}` : ""
      }. Envíos a toda Colombia y compra directa por WhatsApp.`,
      160
    );
  return {
    title,
    description,
    alternates: { canonical: `/producto/${product.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/producto/${product.slug}`,
      images: product.image ? [{ url: absoluteUrl(product.image), width: 1200, height: 1200, alt: product.name }] : [],
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product || !product.active) notFound();

  const settings = getSettings();
  const images = getProductImages(product.id);
  const variants = getProductVariants(product.id);
  const extraCategories = getProductCategories(product.id);
  const related = getRelatedProducts(product, 4);

  logEvent("product_view", { productId: product.id, path: `/producto/${product.slug}` });

  let specs: { label: string; value: string }[] = [];
  if (product.specs) {
    try {
      const parsed = JSON.parse(product.specs) as unknown;
      if (Array.isArray(parsed)) {
        specs = parsed
          .filter((row): row is { label: string; value: string } => !!row && typeof row === "object" && "label" in row)
          .map((row) => ({ label: String(row.label), value: String((row as { value?: unknown }).value ?? "") }))
          .filter((row) => row.label && row.value);
      } else if (parsed && typeof parsed === "object") {
        specs = Object.entries(parsed as Record<string, unknown>).map(([label, value]) => ({
          label,
          value: String(value ?? ""),
        }));
      }
    } catch {
      specs = [];
    }
  }

  const facts: { label: string; value: string }[] = [
    { label: "Referencia", value: product.reference || "—" },
    { label: "SKU interno", value: product.sku || "—" },
    { label: "Categoría", value: product.category_name || "—" },
    product.brand ? { label: "Marca", value: product.brand } : null,
    {
      label: "Presentación",
      value:
        product.units_per_pack > 1
          ? `${product.pack_label ?? "Pack"} x ${product.units_per_pack} unidades`
          : "Unidad",
    },
    product.weight ? { label: "Peso", value: product.weight } : null,
    product.dimensions ? { label: "Dimensiones", value: product.dimensions } : null,
    product.colors ? { label: "Colores", value: product.colors } : null,
    { label: "Disponibilidad", value: product.in_stock === 1 ? "Disponible" : "Agotado" },
  ].filter(Boolean) as { label: string; value: string }[];

  const view: ProductView = {
    id: product.id,
    slug: product.slug,
    name: product.name,
    reference: product.reference,
    sku: product.sku,
    brand: product.brand,
    price: product.price_final,
    compareAt: product.compare_at_price,
    images: [
      ...(product.image ? [{ url: product.image_large ?? product.image, thumb: product.image_thumb, alt: product.name }] : []),
      ...images.map((image) => ({ url: image.large ?? image.url, thumb: image.thumb, alt: image.alt })),
    ],
    blur: product.blur,
    inStock: product.in_stock === 1,
    stock: product.stock,
    manageStock: product.manage_stock === 1,
    isNew: product.is_new === 1,
    categoryName: product.category_name ?? null,
    categorySlug: product.category_slug ?? null,
    unitsPerPack: product.units_per_pack,
    packLabel: product.pack_label,
    shortDescription: product.short_description,
  };

  const description =
    product.description ||
    `${product.name} de ${settings.store.name}${
      product.reference ? `, referencia ${product.reference}` : ""
    }. Producto disponible por unidad, con precio final publicado y envío a toda Colombia.`;

  return (
    <div className="shell py-6 sm:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: "Inicio", href: "/" },
              { name: "Catálogo", href: "/catalogo" },
              ...(product.category_slug
                ? [{ name: product.category_name ?? "Categoría", href: `/categoria/${product.category_slug}` }]
                : []),
              { name: product.name, href: `/producto/${product.slug}` },
            ])
          ),
        }}
      />

      <Breadcrumbs
        items={[
          { name: "Catálogo", href: "/catalogo" },
          ...(product.category_slug
            ? [{ name: product.category_name ?? "Categoría", href: `/categoria/${product.category_slug}` }]
            : []),
          { name: product.name },
        ]}
      />

      <ProductDetail
        product={view}
        whatsapp={settings.store.whatsapp}
        storeName={settings.store.name}
        freeShipping={settings.shipping.freeOver}
      />

      {variants.length ? (
        <section className="mt-9">
          <h2 className="display-3 mb-3 text-white">Opciones disponibles</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {variants.map((variant) => (
              <div key={variant.id} className="card flex items-center justify-between p-4">
                <div>
                  <p className="font-display text-sm font-bold text-white">{variant.name}</p>
                  <p className="text-[11px] text-white/40">{variant.sku ?? "—"}</p>
                </div>
                <span className="price-tag text-sm text-gold">
                  {formatCop(variant.price ?? product.price_final)}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-9 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="card p-6 sm:p-7">
          <h2 className="display-3 text-white">Descripción</h2>
          <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-white/55">{description}</p>

          <h3 className="mt-7 font-display text-[13px] font-extrabold uppercase tracking-[0.14em] text-white/70">
            Características y datos del producto
          </h3>
          <div className="mt-3 overflow-hidden rounded-xl border border-white/8">
            <table className="w-full text-[13px]">
              <tbody>
                {[...facts, ...specs].map((row, index) => (
                  <tr key={`${row.label}-${index}`} className={index % 2 === 0 ? "bg-white/[0.02]" : ""}>
                    <th scope="row" className="w-2/5 px-4 py-2.5 text-left font-medium text-white/40">
                      {row.label}
                    </th>
                    <td className="px-4 py-2.5 text-white/80">{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {extraCategories.length ? (
            <div className="mt-5">
              <p className="label">También en</p>
              <div className="flex flex-wrap gap-1.5">
                {extraCategories.map((category) => (
                  <Link key={category.id} href={`/catalogo?category=${category.slug}`} className="chip text-[11px]">
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <p className="mt-6 rounded-xl border border-white/8 bg-white/[0.02] p-4 text-[12px] leading-relaxed text-white/40">
            No publicamos datos técnicos que no estén verificados por el fabricante. Si necesitas una
            especificación exacta de este producto, escríbenos y te enviamos la ficha oficial.
          </p>
        </div>

        <div className="space-y-4">
          <div className="card p-6">
            <h2 className="display-3 text-white">Envío y garantía</h2>
            <ul className="mt-4 space-y-4 text-[13px] text-white/55">
              <li className="flex gap-3">
                <Icon.truck size={18} className="mt-0.5 shrink-0 text-gold" />
                <span>
                  <strong className="text-white/80">Despacho en 24 – 48 h.</strong>{" "}
                  {settings.legal.shippingPolicy}
                </span>
              </li>
              <li className="flex gap-3">
                <Icon.shield size={18} className="mt-0.5 shrink-0 text-gold" />
                <span>
                  <strong className="text-white/80">Garantía de 3 meses.</strong> {settings.legal.warranty}
                </span>
              </li>
              <li className="flex gap-3">
                <Icon.refresh size={18} className="mt-0.5 shrink-0 text-gold" />
                <span>{settings.legal.returns}</span>
              </li>
            </ul>
          </div>

          <div className="card p-6">
            <h2 className="display-3 text-white">Compra por WhatsApp</h2>
            <p className="mt-2 text-[13px] text-white/50">
              Atención personalizada de {settings.store.hours}. Resolvemos dudas de stock, envíos y medios de pago.
            </p>
            <a
              href={`https://wa.me/${settings.store.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(
                `Hola, quiero información sobre ${product.name}${product.reference ? ` (${product.reference})` : ""}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-4 w-full"
            >
              <Icon.whatsapp size={17} /> Escribir ahora
            </a>
            <p className="mt-3 text-[11px] text-white/30">
              {formatNumber(product.id)} · Actualizado {new Date(product.updated_at).toLocaleDateString("es-CO")}
            </p>
          </div>
        </div>
      </section>

      {related.length ? (
        <section className="mt-12">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <span className="eyebrow">Relacionados</span>
              <h2 className="display-2 mt-2 text-white">Productos similares</h2>
            </div>
            <Link
              href={product.category_slug ? `/categoria/${product.category_slug}` : "/catalogo"}
              className="hidden items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-white/60 transition hover:border-gold/50 hover:text-gold sm:inline-flex"
            >
              Ver categoría <Icon.arrowRight size={13} />
            </Link>
          </div>
          <ProductGrid products={related.map(toCard)} />
        </section>
      ) : null}
    </div>
  );
}

export const revalidate = 0;
