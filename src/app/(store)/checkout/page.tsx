import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/checkout-form";
import { getShippingZones } from "@/lib/queries";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Finalizar pedido",
  description: "Completa tus datos y registra tu pedido. Te confirmamos por WhatsApp.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  const settings = getSettings();
  const cities = getShippingZones()
    .filter((zone) => zone.active)
    .map((zone) => zone.city);

  return (
    <CheckoutForm
      storeName={settings.store.name}
      cities={cities}
      freeOver={settings.shipping.freeOver}
      defaultFee={settings.shipping.defaultFee}
      payment={{
        contraentrega: settings.payments.contraentrega,
        transferencia: settings.payments.transferencia,
      }}
    />
  );
}
