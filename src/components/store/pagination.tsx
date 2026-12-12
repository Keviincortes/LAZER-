import Link from "next/link";
import { Icon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pages,
  buildHref,
}: {
  page: number;
  pages: number;
  buildHref: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const window = 2;
  const items: (number | "…")[] = [];
  for (let i = 1; i <= pages; i += 1) {
    if (i === 1 || i === pages || (i >= page - window && i <= page + window)) items.push(i);
    else if (items[items.length - 1] !== "…") items.push("…");
  }

  return (
    <nav className="mt-9 flex flex-wrap items-center justify-center gap-1.5" aria-label="Paginación">
      <Link
        href={buildHref(Math.max(1, page - 1))}
        aria-label="Página anterior"
        aria-disabled={page === 1}
        className={cn(
          "grid size-9 place-items-center rounded-full border border-white/10 text-white/60 transition hover:border-gold/50 hover:text-gold",
          page === 1 && "pointer-events-none opacity-30"
        )}
      >
        <Icon.chevronLeft size={15} />
      </Link>
      {items.map((item, index) =>
        item === "…" ? (
          <span key={`ellipsis-${index}`} className="px-1.5 text-white/25">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={buildHref(item)}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              "grid h-9 min-w-9 place-items-center rounded-full border px-2 font-display text-[12px] font-bold transition",
              item === page
                ? "border-transparent bg-gradient-to-br from-orange-bright to-gold text-ink"
                : "border-white/10 text-white/60 hover:border-gold/50 hover:text-gold"
            )}
          >
            {item}
          </Link>
        )
      )}
      <Link
        href={buildHref(Math.min(pages, page + 1))}
        aria-label="Página siguiente"
        aria-disabled={page === pages}
        className={cn(
          "grid size-9 place-items-center rounded-full border border-white/10 text-white/60 transition hover:border-gold/50 hover:text-gold",
          page === pages && "pointer-events-none opacity-30"
        )}
      >
        <Icon.chevronRight size={15} />
      </Link>
    </nav>
  );
}

export function ActiveFilterChips({
  chips,
}: {
  chips: { label: string; href: string }[];
}) {
  if (!chips.length) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[11px] font-semibold text-gold transition hover:bg-gold/20"
        >
          {chip.label}
          <Icon.x size={11} />
        </Link>
      ))}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-[11px] text-white/35">
        <li>
          <Link href="/" className="transition hover:text-gold">
            Inicio
          </Link>
        </li>
        {items.map((item, index) => (
          <li key={`${item.name}-${index}`} className="flex items-center gap-1.5">
            <Icon.chevronRight size={11} className="text-white/20" />
            {item.href ? (
              <Link href={item.href} className="transition hover:text-gold">
                {item.name}
              </Link>
            ) : (
              <span className="text-white/60">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
