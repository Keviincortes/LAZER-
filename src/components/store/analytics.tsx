"use client";

import { useEffect, useMemo, useState } from "react";
import Script from "next/script";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";
import { Icon } from "@/components/ui/icons";

const CONSENT_KEY = "lazer_consent_v1";

export function StoreAnalytics({
  ga4,
  metaPixel,
  consentRequired,
}: {
  ga4: string;
  metaPixel: string;
  consentRequired: boolean;
}) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      setConsent(localStorage.getItem(CONSENT_KEY));
    } catch {
      setConsent(null);
    }
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    track({ type: "page_view" });
  }, [pathname]);

  const allowed = useMemo(() => {
    if (!consentRequired) return true;
    return consent === "granted";
  }, [consent, consentRequired]);

  useEffect(() => {
    if (allowed && (ga4 || metaPixel)) setLoaded(true);
  }, [allowed, ga4, metaPixel]);

  const decide = (granted: boolean) => {
    const value = granted ? "granted" : "denied";
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {
      /* ignora */
    }
    setConsent(value);
    track({ type: "consent", meta: { granted } });
  };

  return (
    <>
      {loaded && ga4 ? (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga4}`} strategy="afterInteractive" />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());gtag('config','${ga4}',{send_page_view:true,anonymize_ip:true});`}
          </Script>
        </>
      ) : null}
      {loaded && metaPixel ? (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;
n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','${metaPixel}');fbq('track','PageView');`}
        </Script>
      ) : null}

      {consentRequired && consent === null ? (
        <div className="fixed inset-x-3 bottom-3 z-[95] mx-auto max-w-3xl sm:bottom-5">
          <div className="glass flex flex-col gap-3 rounded-2xl p-4 shadow-2xl sm:flex-row sm:items-center sm:gap-5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-gold">
              <Icon.shield size={20} />
            </span>
            <p className="flex-1 text-[12.5px] leading-relaxed text-white/65">
              Usamos cookies para medir visitas y mejorar tu experiencia. Puedes aceptar o continuar solo con lo
              necesario. <Link href="/legal/privacidad" className="text-gold underline">Más información</Link>.
            </p>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => decide(false)} className="btn btn-ghost btn-sm">
                Solo necesarias
              </button>
              <button type="button" onClick={() => decide(true)} className="btn btn-primary btn-sm">
                Aceptar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
