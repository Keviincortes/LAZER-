"use client";

const SID_KEY = "lazer_sid_v1";

export function sessionId(): string {
  if (typeof window === "undefined") return "";
  try {
    let sid = localStorage.getItem(SID_KEY);
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem(SID_KEY, sid);
    }
    return sid;
  } catch {
    return "";
  }
}

export type TrackPayload = {
  type:
    | "page_view"
    | "product_view"
    | "add_to_cart"
    | "whatsapp_click"
    | "favorite"
    | "search"
    | "checkout_start"
    | "order_created"
    | "consent";
  productId?: number | null;
  meta?: Record<string, unknown>;
};

export function track(payload: TrackPayload): void {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({
    ...payload,
    path: window.location.pathname,
    sid: sessionId(),
  });
  try {
    if ("sendBeacon" in navigator) {
      const blob = new Blob([body], { type: "application/json" });
      navigator.sendBeacon("/api/track", blob);
      return;
    }
  } catch {
    /* fallback */
  }
  void fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
}

export function whatsappLink(number: string, text: string): string {
  const digits = String(number ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
