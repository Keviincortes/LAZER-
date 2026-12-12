import type { Metadata } from "next";
import type { Product } from "./types";
import type { ProductCardData } from "@/components/store/product-card";
import { getSettings } from "./settings";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3210").replace(/\/$/, "");
}

export function absoluteUrl(path: string): string {
  if (!path) return siteUrl();
  if (path.startsWith("http")) return path;
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}

export function baseMetadata(): Metadata {
  const settings = getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: settings.seo.defaultTitle,
      template: settings.seo.titleTemplate,
    },
    description: settings.seo.defaultDescription,
    keywords: settings.seo.keywords,
    applicationName: settings.store.name,
    icons: {
      icon: [{ url: "/icon.png", type: "image/png" }],
      apple: [{ url: "/apple-icon.png" }],
    },
    openGraph: {
      type: "website",
      locale: "es_CO",
      siteName: settings.store.name,
      title: settings.seo.defaultTitle,
      description: settings.seo.defaultDescription,
      url: siteUrl(),
      images: [{ url: settings.seo.ogImage || "/brand/og-lazer.png", width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.seo.defaultTitle,
      description: settings.seo.defaultDescription,
      images: [settings.seo.ogImage || "/brand/og-lazer.png"],
    },
    robots: { index: true, follow: true },
  };
}

export function toCard(product: Product): ProductCardData {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    reference: product.reference,
    price: product.price_final,
    compareAt: product.compare_at_price,
    image: product.image_thumb ?? product.image,
    blur: product.blur,
    inStock: product.in_stock === 1 || product.in_stock === undefined ? true : false,
    isNew: product.is_new === 1,
    stock: product.stock,
    manageStock: product.manage_stock === 1,
    categoryName: product.category_name ?? null,
    unitsPerPack: product.units_per_pack,
    packLabel: product.pack_label,
  };
}

export function organizationJsonLd() {
  const settings = getSettings();
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    name: settings.store.legalName,
    alternateName: settings.store.name,
    url: siteUrl(),
    image: absoluteUrl(settings.seo.ogImage || "/brand/og-lazer.png"),
    logo: absoluteUrl(settings.store.logo),
    telephone: `+${settings.store.whatsapp.replace(/\D/g, "")}`,
    email: settings.store.email,
    priceRange: "$$",
    currenciesAccepted: "COP",
    paymentAccepted: "Contraentrega, Transferencia bancaria",
    address: {
      "@type": "PostalAddress",
      addressLocality: settings.store.city,
      addressCountry: "CO",
    },
    sameAs: [settings.social.instagram, settings.social.facebook, settings.social.tiktok, settings.social.youtube].filter(
      Boolean
    ),
  };
}

export function productJsonLd(product: Product) {
  const settings = getSettings();
  const available = product.in_stock === 1;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku ?? undefined,
    mpn: product.reference ?? undefined,
    image: product.image ? [absoluteUrl(product.image)] : undefined,
    description:
      product.short_description ||
      product.description ||
      `${product.name}${product.reference ? ` — referencia ${product.reference}` : ""}. Disponible en ${
        settings.store.name
      }, ${settings.store.city}.`,
    brand: { "@type": "Brand", name: product.brand || settings.store.name },
    category: product.category_name ?? undefined,
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/producto/${product.slug}`),
      priceCurrency: "COP",
      price: product.price_final,
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: settings.store.legalName },
    },
  };
}

export function breadcrumbJsonLd(items: { name: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}
