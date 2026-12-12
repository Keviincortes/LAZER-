"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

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
      role="status"
    >
      {error ? <Icon.alert size={16} className="mt-0.5 shrink-0" /> : <Icon.check size={16} className="mt-0.5 shrink-0" />}
      <p className="flex-1">{error ?? ok}</p>
      <button type="button" onClick={() => setHidden(true)} aria-label="Cerrar aviso" className="opacity-60 hover:opacity-100">
        <Icon.x size={14} />
      </button>
    </div>
  );
}
