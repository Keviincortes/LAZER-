"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; icon: keyof typeof Icon; exact?: boolean; badge?: number | null };

export function AdminShell({
  admin,
  children,
  pendingOrders = 0,
  logo,
}: {
  admin: { name: string; email: string };
  children: React.ReactNode;
  pendingOrders?: number;
  logo: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: "Ventas",
      items: [
        { href: "/admin", label: "Dashboard", icon: "chart", exact: true },
        { href: "/admin/pedidos", label: "Pedidos", icon: "bag", badge: pendingOrders },
        { href: "/admin/clientes", label: "Clientes", icon: "users" },
      ],
    },
    {
      title: "Catálogo",
      items: [
        { href: "/admin/productos", label: "Productos", icon: "box" },
        { href: "/admin/categorias", label: "Categorías", icon: "grid" },
        { href: "/admin/inventario", label: "Inventario", icon: "package" },
        { href: "/admin/banners", label: "Banners", icon: "image" },
      ],
    },
    {
      title: "Operación",
      items: [
        { href: "/admin/envios", label: "Envíos", icon: "truck" },
        { href: "/admin/cupones", label: "Cupones", icon: "tag" },
        { href: "/admin/importar", label: "Importar catálogo", icon: "download" },
      ],
    },
    {
      title: "Sistema",
      items: [
        { href: "/admin/personalizacion", label: "Personalización", icon: "sparkles" },
        { href: "/admin/analitica", label: "Analítica", icon: "chart" },
        { href: "/admin/configuracion", label: "Configuración", icon: "settings" },
        { href: "/admin/auditoria", label: "Auditoría", icon: "shield" },
      ],
    },
  ];

  const active = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const current = groups.flatMap((g) => g.items).find(active);

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="LAZER" className="h-7 w-auto" />
        <span className="rounded-md bg-white/8 px-1.5 py-0.5 font-display text-[9px] font-extrabold uppercase tracking-widest text-gold">
          Admin
        </span>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.title} className="mb-5">
            <p className="mb-1.5 px-2 font-display text-[9.5px] font-extrabold uppercase tracking-[0.2em] text-white/25">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Cmp = Icon[item.icon];
                const isActive = active(item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold transition",
                        isActive
                          ? "bg-gradient-to-r from-orange-bright/15 to-transparent text-white"
                          : "text-white/50 hover:bg-white/5 hover:text-white"
                      )}
                    >
                      <Cmp size={16} className={isActive ? "text-gold" : "text-white/35 group-hover:text-white/70"} />
                      <span className="flex-1">{item.label}</span>
                      {item.badge ? (
                        <span className="grid min-w-4 place-items-center rounded-full bg-orange-bright px-1 font-display text-[9px] font-extrabold text-ink">
                          {item.badge > 99 ? "99+" : item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-lg bg-white/[0.03] px-2.5 py-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-orange-bright to-gold font-display text-[11px] font-extrabold text-ink">
            {admin.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-semibold text-white">{admin.name}</span>
            <span className="block truncate text-[10px] text-white/35">{admin.email}</span>
          </span>
        </div>
        <div className="flex gap-1.5">
          <Link
            href="/"
            target="_blank"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 py-1.5 text-[10.5px] font-semibold text-white/50 transition hover:border-gold/40 hover:text-gold"
          >
            <Icon.external size={12} /> Ver tienda
          </Link>
          <Link
            href="/admin/logout"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 py-1.5 text-[10.5px] font-semibold text-white/50 transition hover:border-red-400/40 hover:text-red-300"
          >
            <Icon.logout size={12} /> Salir
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#08080a]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] border-r border-white/8 bg-[#0b0b0d] lg:block">
        {nav}
      </aside>

      <div className={cn("fixed inset-0 z-[60] lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")}>
        <div
          className={cn("absolute inset-0 bg-black/70 transition-opacity", open ? "opacity-100" : "opacity-0")}
          onClick={() => setOpen(false)}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[250px] border-r border-white/10 bg-[#0b0b0d] transition-transform duration-300",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {nav}
        </div>
      </div>

      <div className="lg:pl-[236px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/8 bg-[#08080a]/90 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
            className="grid size-9 place-items-center rounded-lg border border-white/10 text-white/70 lg:hidden"
          >
            <Icon.menu size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[15px] font-extrabold text-white">{current?.label ?? "Panel"}</p>
            <p className="truncate text-[10.5px] text-white/30">
              {new Intl.DateTimeFormat("es-CO", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
                timeZone: "America/Bogota",
              }).format(new Date())}
            </p>
          </div>
          <a
            href="/"
            target="_blank"
            className="hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/55 transition hover:border-gold/40 hover:text-gold sm:flex"
          >
            <Icon.external size={13} /> Tienda
          </a>
          <a
            href="/admin/logout"
            className="grid size-9 place-items-center rounded-lg border border-white/10 text-white/50 transition hover:border-red-400/40 hover:text-red-300"
            aria-label="Cerrar sesión"
          >
            <Icon.logout size={16} />
          </a>
        </header>
        <main className="px-4 py-5 sm:px-6 sm:py-6">{children}</main>
      </div>
    </div>
  );
}

export function AdminFlash() {
  const params = useSearchParams();
  const ok = params.get("ok");
  const error = params.get("error");
  const [hidden, setHidden] = useState(false);
  if (hidden || (!ok && !error)) return null;
  return (
    <div
      className={cn(
        "mb-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[12.5px]",
        error
          ? "border-red-500/30 bg-red-500/10 text-red-200"
          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
      )}
    >
      {error ? <Icon.alert size={16} className="mt-0.5 shrink-0" /> : <Icon.check size={16} className="mt-0.5 shrink-0" />}
      <p className="flex-1">{error ?? ok}</p>
      <button type="button" onClick={() => setHidden(true)} aria-label="Cerrar aviso" className="opacity-60 hover:opacity-100">
        <Icon.x size={14} />
      </button>
    </div>
  );
}
