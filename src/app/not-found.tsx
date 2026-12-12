import Link from "next/link";
import { Icon } from "@/components/ui/icons";

export default function NotFound() {
  return (
    <div className="shell flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-display text-[92px] font-extrabold leading-none text-white/8">404</p>
      <h1 className="display-2 -mt-6 text-white">No encontramos esta página</h1>
      <p className="mt-3 max-w-md text-sm text-white/45">
        El producto pudo agotarse o el enlace cambió. Revisa el catálogo o escríbenos y lo buscamos por ti.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Link href="/catalogo" className="btn btn-primary">
          Ver catálogo <Icon.arrowRight size={16} />
        </Link>
        <Link href="/" className="btn btn-ghost">
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
