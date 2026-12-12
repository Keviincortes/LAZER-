"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

type Progress = {
  status: "idle" | "running" | "done" | "error";
  found: number;
  processed: number;
  imported: number;
  updated: number;
  duplicates: number;
  noImage: number;
  errors: number;
  message: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export function ImportPanel() {
  const router = useRouter();
  const [progress, setProgress] = useState<Progress | null>(null);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/import", { cache: "no-store" });
      if (res.ok) setProgress((await res.json()) as Progress);
    } catch {
      /* ignora */
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (progress?.status !== "running") return;
    const timer = setInterval(() => void fetchStatus(), 1800);
    return () => clearInterval(timer);
  }, [progress?.status, fetchStatus]);

  useEffect(() => {
    if (progress?.status === "done") router.refresh();
  }, [progress?.status, router]);

  const start = async () => {
    setStarting(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ downloadImages: true }),
      });
      const data = (await res.json()) as { started?: boolean; error?: string; message?: string };
      if (!res.ok || !data.started) setError(data.error || data.message || "No se pudo iniciar la importación");
      await fetchStatus();
    } catch {
      setError("Error de conexión al iniciar la importación");
    } finally {
      setStarting(false);
    }
  };

  const pct =
    progress && progress.found > 0 ? Math.min(100, Math.round((progress.processed / progress.found) * 100)) : 0;

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="display-3 text-white">Sincronización automática</h2>
          <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-white/45">
            Lee el catálogo original, descarga y optimiza cada fotografía, crea o actualiza los productos y aplica el
            incremento del 30% sobre el precio mayorista. No duplica registros existentes.
          </p>
        </div>
        <button
          type="button"
          onClick={start}
          disabled={starting || progress?.status === "running"}
          className="btn btn-primary"
        >
          {progress?.status === "running" ? (
            <>
              <Icon.refresh size={16} className="animate-spin" /> Importando…
            </>
          ) : (
            <>
              <Icon.download size={16} /> {starting ? "Iniciando…" : "Sincronizar catálogo"}
            </>
          )}
        </button>
      </div>

      {error ? (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">{error}</p>
      ) : null}

      {progress && progress.status !== "idle" ? (
        <div className="mt-5 rounded-2xl border border-white/8 bg-white/[0.02] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12.5px] font-semibold text-white/80">{progress.message || "Procesando…"}</p>
            <span
              className={cn(
                "badge",
                progress.status === "done"
                  ? "badge-soft"
                  : progress.status === "error"
                  ? "badge-out"
                  : "bg-gradient-to-r from-orange-bright to-gold text-ink"
              )}
            >
              {progress.status === "done" ? "Completado" : progress.status === "error" ? "Error" : "En curso"}
            </span>
          </div>

          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/8">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-bright to-gold transition-all duration-500"
              style={{ width: `${progress.status === "done" ? 100 : pct}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Encontrados", value: progress.found, tone: "text-white" },
              { label: "Procesados", value: progress.processed, tone: "text-white" },
              { label: "Nuevos", value: progress.imported, tone: "text-emerald-400" },
              { label: "Actualizados", value: progress.updated, tone: "text-sky-400" },
              { label: "Duplicados", value: progress.duplicates, tone: "text-amber-300" },
              { label: "Sin imagen", value: progress.noImage, tone: "text-amber-300" },
              { label: "Errores", value: progress.errors, tone: "text-red-300" },
              { label: "Avance", value: `${pct}%`, tone: "text-gold" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-white/6 bg-black/25 px-3 py-2">
                <p className="text-[9.5px] uppercase tracking-widest text-white/30">{stat.label}</p>
                <p className={cn("price-tag text-base", stat.tone)}>{stat.value}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
