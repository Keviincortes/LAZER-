"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icons";
import { track, whatsappLink } from "@/lib/track";
import { cn } from "@/lib/utils";

export type HeroBanner = {
  id: number;
  title: string;
  subtitle: string | null;
  tag: string | null;
  eyebrow: string | null;
  image: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  secondaryLabel: string | null;
  secondaryUrl: string | null;
  theme: string | null;
};

const THEMES: Record<string, { glow: string; ring: string; chip: string }> = {
  orange: { glow: "rgba(255,117,24,0.42)", ring: "rgba(255,117,24,0.35)", chip: "from-orange-bright to-gold" },
  gold: { glow: "rgba(255,198,41,0.34)", ring: "rgba(255,198,41,0.32)", chip: "from-gold to-orange-bright" },
  dark: { glow: "rgba(255,255,255,0.16)", ring: "rgba(255,255,255,0.22)", chip: "from-white/80 to-white/40" },
};

export function Hero({
  banners,
  whatsapp,
  storeName,
  productCount,
}: {
  banners: HeroBanner[];
  whatsapp: string;
  storeName: string;
  productCount: number;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const total = banners.length;

  const go = useCallback(
    (next: number) => {
      if (!total) return;
      setIndex(((next % total) + total) % total);
    },
    [total]
  );

  useEffect(() => {
    if (paused || total <= 1) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % total), 7000);
    return () => clearInterval(timer);
  }, [paused, total]);

  if (!total) return null;

  const waHref = whatsappLink(whatsapp, `Hola ${storeName}, quiero asesoría para elegir un producto.`);

  return (
    <section className="relative pt-4 lg:pt-6" aria-label="Promociones destacadas">
      <div className="shell">
        <div
          className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#0d0d0f] sm:rounded-[2.25rem]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={(event) => {
            touchX.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            if (touchX.current == null) return;
            const delta = (event.changedTouches[0]?.clientX ?? 0) - touchX.current;
            if (Math.abs(delta) > 48) go(index + (delta < 0 ? 1 : -1));
            touchX.current = null;
          }}
        >
          <div className="relative min-h-[500px] sm:min-h-[540px] lg:min-h-[560px]">
            {banners.map((banner, i) => {
              const theme = THEMES[banner.theme ?? "orange"] ?? THEMES.orange;
              const words = banner.title.trim().split(" ");
              const head = words.slice(0, Math.max(1, words.length - 2)).join(" ");
              const tail = words.slice(Math.max(1, words.length - 2)).join(" ");
              return (
                <div
                  key={banner.id}
                  className={cn(
                    "absolute inset-0 transition-all duration-700 ease-out",
                    i === index ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
                  )}
                  aria-hidden={i !== index}
                >
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `radial-gradient(120% 120% at 82% 22%, ${theme.glow} 0%, transparent 58%), radial-gradient(90% 90% at 8% 92%, rgba(255,198,41,0.12) 0%, transparent 60%), linear-gradient(140deg, #111113 0%, #0b0b0d 55%, #140d06 100%)`,
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-0 opacity-[0.18]"
                    style={{
                      backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.24) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.24) 1px, transparent 1px)",
                      backgroundSize: "56px 56px",
                      maskImage: "radial-gradient(80% 70% at 70% 30%, #000 0%, transparent 75%)",
                    }}
                  />

                  <div className="relative grid h-full min-h-[500px] grid-cols-1 items-center gap-6 p-6 pb-16 sm:min-h-[540px] sm:p-10 sm:pb-16 lg:min-h-[560px] lg:grid-cols-[1.05fr_0.95fr] lg:p-14">
                    <div className="relative z-10 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2">
                        {banner.eyebrow ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/80 backdrop-blur">
                            <span className="size-1.5 rounded-full bg-emerald-400" />
                            {banner.eyebrow}
                          </span>
                        ) : null}
                        {banner.tag ? (
                          <span className={cn("badge bg-gradient-to-r text-ink", theme.chip)}>{banner.tag}</span>
                        ) : null}
                      </div>

                      <h1 className="display-1 mt-5 text-white">
                        {head} <span className="accent-text">{tail}</span>
                      </h1>

                      {banner.subtitle ? (
                        <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-white/60 sm:text-base">
                          {banner.subtitle}
                        </p>
                      ) : null}

                      <div className="mt-7 flex flex-wrap items-center gap-3">
                        <Link href={banner.ctaUrl || "/catalogo"} className="btn btn-primary btn-lg">
                          {banner.ctaLabel || "Ver catálogo"}
                          <Icon.arrowRight size={17} />
                        </Link>
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => track({ type: "whatsapp_click", meta: { from: "hero", banner: banner.id } })}
                          className="btn btn-ghost btn-lg"
                        >
                          <Icon.whatsapp size={17} />
                          {banner.secondaryLabel || "Pedir por WhatsApp"}
                        </a>
                      </div>

                      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-white/45">
                        <span className="inline-flex items-center gap-1.5">
                          <Icon.box size={14} className="text-gold" />
                          {productCount.toLocaleString("es-CO")} referencias
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Icon.truck size={14} className="text-gold" />
                          Envíos a toda Colombia
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Icon.cash size={14} className="text-gold" />
                          Pago contraentrega
                        </span>
                      </div>
                    </div>

                    <div className="relative z-10 hidden items-center justify-center lg:flex">
                      <div
                        className="absolute size-[380px] rounded-full blur-[70px]"
                        style={{ background: theme.glow }}
                      />
                      <div className="relative">
                        <div
                          className="absolute -inset-3 rounded-[2rem] border"
                          style={{ borderColor: theme.ring }}
                        />
                        <div className="relative flex size-[330px] rotate-[-4deg] items-center justify-center overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-white via-[#f7f6f3] to-[#e9e7e2] p-6 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.95)] sm:size-[360px]">
                          {banner.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={banner.image}
                              alt={banner.title}
                              className="size-full object-contain mix-blend-multiply"
                            />
                          ) : null}
                        </div>
                        <div className="absolute -left-6 bottom-8 rotate-[-4deg] rounded-2xl border border-white/15 bg-black/70 px-3.5 py-2 backdrop-blur">
                          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-gold">Precio por unidad</p>
                          <p className="font-display text-sm font-extrabold text-white">Sin mínimos de compra</p>
                        </div>
                        <div className="absolute -right-4 top-6 rotate-[3deg] rounded-2xl border border-white/15 bg-black/70 px-3.5 py-2 backdrop-blur">
                          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/50">Entrega</p>
                          <p className="font-display text-sm font-extrabold text-white">24 – 48 h</p>
                        </div>
                      </div>
                    </div>

                    {banner.image ? (
                      <div className="relative z-10 mb-6 flex items-center justify-center lg:hidden">
                        <div className="relative flex h-44 w-44 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-white to-[#e9e7e2] p-4 shadow-xl sm:h-52 sm:w-52">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={banner.image} alt={banner.title} className="size-full object-contain mix-blend-multiply" />
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {total > 1 ? (
            <div className="absolute inset-x-0 bottom-5 z-20 flex items-center justify-between px-6 sm:px-10 lg:px-14">
              <div className="flex items-center gap-2" role="tablist" aria-label="Seleccionar banner">
                {banners.map((banner, i) => (
                  <button
                    key={banner.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={`Banner ${i + 1}`}
                    onClick={() => go(i)}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300",
                      i === index ? "w-8 bg-gradient-to-r from-orange-bright to-gold" : "w-3 bg-white/25 hover:bg-white/50"
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => go(index - 1)}
                  aria-label="Banner anterior"
                  className="grid size-9 place-items-center rounded-full border border-white/15 bg-black/40 text-white/70 backdrop-blur transition hover:border-gold/60 hover:text-gold"
                >
                  <Icon.chevronLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => go(index + 1)}
                  aria-label="Banner siguiente"
                  className="grid size-9 place-items-center rounded-full border border-white/15 bg-black/40 text-white/70 backdrop-blur transition hover:border-gold/60 hover:text-gold"
                >
                  <Icon.chevronRight size={16} />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
