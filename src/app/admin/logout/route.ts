import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { destroySession, SESSION_COOKIE } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const store = await cookies();
  destroySession(store.get(SESSION_COOKIE)?.value ?? null);
  store.delete(SESSION_COOKIE);
  redirect("/admin/login?ok=Sesion+cerrada");
}
