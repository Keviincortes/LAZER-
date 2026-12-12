import { NextRequest } from "next/server";
import { findShipping, getShippingZones } from "@/lib/queries";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const city = (request.nextUrl.searchParams.get("city") ?? "").slice(0, 80);
  const settings = getSettings();
  if (!city) {
    return Response.json({
      cities: getShippingZones()
        .filter((zone) => zone.active)
        .map((zone) => zone.city),
    });
  }
  const zone = findShipping(city);
  const freeOver = zone?.free_over ?? settings.shipping.freeOver;
  return Response.json(
    {
      found: Boolean(zone),
      city: zone?.city ?? city,
      fee: zone?.fee ?? settings.shipping.defaultFee,
      freeOver,
      etaMin: zone?.eta_min_days ?? 2,
      etaMax: zone?.eta_max_days ?? 5,
      note: zone?.notes ?? settings.shipping.nationalNote,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
