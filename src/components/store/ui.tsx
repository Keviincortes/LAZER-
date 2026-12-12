"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("reveal", visible && "is-visible", className)}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  href,
  hrefLabel = "Ver todo",
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  href?: string;
  hrefLabel?: string;
  align?: "left" | "center";
}) {
  return (
    <div
      className={cn(
        "mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-7",
        align === "center" && "flex-col items-center text-center"
      )}
    >
      <div>
        {eyebrow ? <span className="eyebrow mb-2">{eyebrow}</span> : null}
        <h2 className="display-2 text-white">{title}</h2>
        {subtitle ? <p className="mt-2 max-w-xl text-sm text-white/45">{subtitle}</p> : null}
      </div>
      {href ? (
        <Link
          href={href}
          className="group inline-flex items-center gap-1.5 rounded-full border border-white/10 px-4 py-2 font-display text-[11px] font-bold uppercase tracking-[0.12em] text-white/70 transition hover:border-gold/50 hover:text-gold"
        >
          {hrefLabel}
          <Icon.arrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : null}
    </div>
  );
}

export function WhatsAppFloat({ whatsapp, storeName }: { whatsapp: string; storeName: string }) {
  const [show, setShow] = useState(false);
  const digits = whatsapp.replace(/\D/g, "");
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hola ${storeName}, necesito ayuda con una compra.`
  )}`;

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribir por WhatsApp"
      className={cn(
        "group fixed bottom-5 right-4 z-[60] flex items-center gap-2 rounded-full bg-[#25D366] py-3 pl-3 pr-4 text-ink shadow-[0_16px_40px_-14px_rgba(37,211,102,0.8)] transition-all duration-500 hover:scale-105 sm:bottom-6 sm:right-6",
        show ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      )}
    >
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#25D366]/30" />
      <Icon.whatsapp size={22} />
      <span className="max-w-0 overflow-hidden whitespace-nowrap font-display text-xs font-extrabold uppercase tracking-wider transition-all duration-300 group-hover:max-w-[9rem]">
        Escríbenos
      </span>
    </a>
  );
}
