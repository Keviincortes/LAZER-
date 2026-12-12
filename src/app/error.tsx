"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <h1 className="display-2 text-white">Algo salió mal</h1>
      <p className="mt-3 max-w-md text-sm text-white/50">
        Tuvimos un problema al cargar esta sección. Intenta de nuevo en unos segundos.
      </p>
      <div className="mt-6 flex gap-2.5">
        <button type="button" onClick={reset} className="btn btn-primary">
          Reintentar
        </button>
        <a href="/" className="btn btn-ghost">
          Ir al inicio
        </a>
      </div>
    </div>
  );
}
