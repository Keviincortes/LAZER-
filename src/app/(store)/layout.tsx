import { Header } from "@/components/store/header";
import { Footer } from "@/components/store/footer";
import { CartDrawer } from "@/components/store/cart-drawer";
import { WhatsAppFloat } from "@/components/store/ui";
import { StoreAnalytics } from "@/components/store/analytics";
import { ensureSeed } from "@/lib/bootstrap";
import { getCategoryTree } from "@/lib/queries";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  ensureSeed();
  const settings = getSettings();
  const tree = getCategoryTree();
  const categories = tree.map((cat) => ({
    id: cat.id,
    slug: cat.slug,
    name: cat.name,
    icon: cat.icon,
    product_count: cat.product_count,
    children: cat.children.map((child) => ({
      id: child.id,
      slug: child.slug,
      name: child.name,
      product_count: child.product_count,
    })),
  }));

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        store={{
          name: settings.store.name,
          logo: settings.store.logo,
          whatsapp: settings.store.whatsapp,
          tagline: settings.store.tagline,
        }}
        categories={categories}
        promo={settings.promoStrip}
      />
      <main className="flex-1">{children}</main>
      <Footer
        settings={settings}
        categories={tree.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon }))}
      />
      <CartDrawer freeOver={settings.shipping.freeOver} />
      <WhatsAppFloat whatsapp={settings.store.whatsapp} storeName={settings.store.name} />
      <StoreAnalytics
        ga4={settings.analytics.ga4}
        metaPixel={settings.analytics.metaPixel}
        consentRequired={settings.analytics.consentRequired}
      />
    </div>
  );
}
