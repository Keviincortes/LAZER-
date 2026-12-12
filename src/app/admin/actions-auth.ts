"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  audit,
  changeAdminPassword,
  clearSessionCookie,
  createSession,
  destroySession,
  getAdmin,
  loginRateLimited,
  recordLoginAttempt,
  requireAdmin,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { execute, queryOne } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/auth";

async function clientIp(): Promise<string> {
  const store = await headers();
  return (
    store.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    store.get("x-real-ip") ??
    "local"
  );
}

export type LoginState = { error?: string };

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ip = await clientIp();

  if (!email || !password) return { error: "Escribe tu usuario y contraseña." };
  if (loginRateLimited(ip)) {
    return { error: "Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo." };
  }

  const user = queryOne<{ id: number; email: string; password_hash: string }>(
    "SELECT id, email, password_hash FROM admin_users WHERE lower(email) = ?",
    [email]
  );

  if (!user || !verifyPassword(password, user.password_hash)) {
    recordLoginAttempt(ip, false, email);
    return { error: "Credenciales incorrectas." };
  }

  recordLoginAttempt(ip, true, email);
  const cookieValue = createSession(user.id, {
    ip,
    userAgent: (await headers()).get("user-agent") ?? undefined,
  });
  await setSessionCookie(cookieValue);
  execute("UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?", [user.id]);
  audit({ id: user.id, email: user.email, name: "" }, "login", "admin", String(user.id), null, ip);

  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const value = store.get(SESSION_COOKIE)?.value;
  destroySession(value ?? null);
  await clearSessionCookie();
  redirect("/admin/login");
}

export async function changePasswordAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (next.length < 8) {
    redirect("/admin/configuracion?error=La+clave+debe+tener+al+menos+8+caracteres#seguridad");
  }
  if (next !== confirm) {
    redirect("/admin/configuracion?error=Las+claves+no+coinciden#seguridad");
  }
  const ok = changeAdminPassword(admin.id, current, next);
  if (!ok) {
    redirect("/admin/configuracion?error=La+clave+actual+no+es+correcta#seguridad");
  }
  audit(admin, "password_change", "admin", String(admin.id), null, await clientIp());
  await clearSessionCookie();
  redirect("/admin/login?ok=Clave+actualizada.+Inicia+sesion+de+nuevo");
}

export async function requireAdminOrRedirect() {
  return requireAdmin();
}

export async function currentAdmin() {
  return getAdmin();
}

export async function refreshAdminPaths() {
  revalidatePath("/admin");
}
