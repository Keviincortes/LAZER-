import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acceso administrativo",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  const admin = await getAdmin();
  if (admin) redirect("/admin");

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      <div className="pointer-events-none absolute -left-40 top-10 size-[420px] rounded-full bg-orange/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 size-[380px] rounded-full bg-gold/10 blur-[120px]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-7 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo.png" alt="LAZER" className="mx-auto h-12 w-auto" />
          <p className="mt-4 font-display text-[11px] font-extrabold uppercase tracking-[0.28em] text-white/40">
            Panel administrativo
          </p>
        </div>
        <div className="glass rounded-3xl p-6 shadow-2xl">
          <LoginForm />
        </div>
        <p className="mt-5 text-center text-[11px] leading-relaxed text-white/25">
          Acceso privado. Todas las acciones quedan registradas en la auditoría del sistema.
        </p>
      </div>
    </div>
  );
}
