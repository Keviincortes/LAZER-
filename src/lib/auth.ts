import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { execute, getDb, nowIso, queryOne } from "./db";
import { getSettingValue, setSettingValue } from "./settings";

export const SESSION_COOKIE = "lazer_admin_session";
const SESSION_TTL_HOURS = 12;
const MAX_FAILED_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MINUTES = 15;

function authSecret(): string {
  let secret = getSettingValue("auth_secret");
  if (!secret) {
    secret = randomBytes(32).toString("hex");
    setSettingValue("auth_secret", secret);
    try {
      const file = path.join(process.cwd(), "data", ".auth-secret");
      fs.writeFileSync(file, secret, { mode: 0o600 });
    } catch {
      /* ignora errores de disco */
    }
  }
  return secret;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [algo, salt, hash] = String(stored).split("$");
    if (algo !== "scrypt" || !salt || !hash) return false;
    const candidate = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    if (candidate.length !== expected.length) return false;
    return timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

function sign(sessionId: string): string {
  return createHmac("sha256", authSecret()).update(sessionId).digest("hex");
}

export type AdminUser = { id: number; email: string; name: string };

let adminEnsured = false;

/** Crea la cuenta principal de administrador si todavia no existe. */
export function ensureAdminAccount(): void {
  if (adminEnsured) return;
  adminEnsured = true;
  const existing = queryOne<{ id: number }>("SELECT id FROM admin_users LIMIT 1");
  if (existing) return;

  const email = process.env.LAZER_ADMIN_EMAIL || "admin@lazer.com";
  const password = process.env.LAZER_ADMIN_PASSWORD || randomBytes(9).toString("base64url");
  execute("INSERT INTO admin_users (email, name, password_hash) VALUES (?, ?, ?)", [
    email,
    "Administrador LAZER",
    hashPassword(password),
  ]);

  const file = path.join(process.cwd(), "data", "credenciales-admin.txt");
  const body = [
    "LAZER — Credenciales del panel administrativo",
    "============================================",
    `Usuario:  ${email}`,
    `Clave:    ${password}`,
    "",
    "Cambia esta clave desde Configuración > Seguridad en tu primer ingreso.",
    "",
  ].join("\n");
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body, { mode: 0o600 });
  } catch {
    /* ignora errores de disco */
  }
  if (!process.env.LAZER_ADMIN_PASSWORD) {
    console.log(`\n[LAZER] Cuenta admin creada -> ${email} / ${password}\n`);
  }
}

export function createSession(userId: number, meta: { ip?: string; userAgent?: string }): string {
  const id = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000);
  execute(
    "INSERT INTO admin_sessions (id, user_id, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?)",
    [id, userId, expires.toISOString(), meta.ip ?? null, meta.userAgent ?? null]
  );
  return `${id}.${sign(id)}`;
}

export function destroySession(cookieValue?: string | null): void {
  if (!cookieValue) return;
  const id = cookieValue.split(".")[0];
  if (id) execute("DELETE FROM admin_sessions WHERE id = ?", [id]);
}

export async function setSessionCookie(value: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.LAZER_COOKIE_SECURE === "1",
    path: "/",
    maxAge: SESSION_TTL_HOURS * 3600,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getAdmin(): Promise<AdminUser | null> {
  ensureAdminAccount();
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const [id, signature] = raw.split(".");
  if (!id || !signature) return null;
  const expected = sign(id);
  if (
    expected.length !== signature.length ||
    !timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  ) {
    return null;
  }
  const row = queryOne<{ id: number; email: string; name: string; expires_at: string }>(
    `SELECT u.id, u.email, u.name, s.expires_at
       FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
      WHERE s.id = ?`,
    [id]
  );
  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    execute("DELETE FROM admin_sessions WHERE id = ?", [id]);
    return null;
  }
  return { id: row.id, email: row.email, name: row.name };
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** Guard para Server Actions / route handlers: lanza error si no hay sesion valida. */
export async function assertAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) throw new Error("No autorizado");
  return admin;
}

export function loginRateLimited(ip: string): boolean {
  const row = queryOne<{ total: number }>(
    `SELECT COUNT(*) AS total FROM login_attempts
      WHERE ip = ? AND success = 0 AND created_at >= datetime('now', ?)`,
    [ip, `-${ATTEMPT_WINDOW_MINUTES} minutes`]
  );
  return Number(row?.total ?? 0) >= MAX_FAILED_ATTEMPTS;
}

export function recordLoginAttempt(ip: string, success: boolean, identifier: string): void {
  execute("INSERT INTO login_attempts (identifier, ip, success) VALUES (?, ?, ?)", [
    identifier.slice(0, 120),
    ip,
    1,
  ]);
  if (success) execute("DELETE FROM login_attempts WHERE ip = ? AND success = 0", [ip]);
  // Mantiene la tabla pequena.
  execute(`DELETE FROM login_attempts WHERE created_at < datetime('now', '-30 days')`);
}

export function changeAdminPassword(userId: number, currentPassword: string, nextPassword: string): boolean {
  const row = queryOne<{ password_hash: string }>("SELECT password_hash FROM admin_users WHERE id = ?", [
    userId,
  ]);
  if (!row) return false;
  if (!verifyPassword(currentPassword, row.password_hash)) return false;
  execute("UPDATE admin_users SET password_hash = ? WHERE id = ?", [hashPassword(nextPassword), userId]);
  execute("DELETE FROM admin_sessions WHERE user_id = ?", [userId]);
  return true;
}

export function audit(admin: AdminUser | null, action: string, entity: string, entityId: string, details?: unknown, ip?: string): void {
  try {
    execute(
      "INSERT INTO audit_log (admin_id, admin_email, action, entity, entity_id, details, ip, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        admin?.id ?? null,
        admin?.email ?? null,
        action,
        entity,
        entityId,
        details ? JSON.stringify(details).slice(0, 4000) : null,
        ip ?? null,
        nowIso(),
      ]
    );
  } catch {
    /* el registro de auditoria nunca debe romper la operacion */
  }
}

export function cleanupSessions(): void {
  getDb().exec("DELETE FROM admin_sessions WHERE expires_at < datetime('now')");
}
