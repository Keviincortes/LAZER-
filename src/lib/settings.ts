import { queryOne, execute } from "./db";
import { DEFAULT_SETTINGS, type SiteSettings, DEFAULT_HOME_SECTIONS } from "./defaults";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (Array.isArray(base)) {
    return (Array.isArray(override) ? override : base) as T;
  }
  if (isPlainObject(base) && isPlainObject(override)) {
    const out: Record<string, unknown> = { ...base };
    for (const key of Object.keys(override)) {
      if (key in base) {
        out[key] = deepMerge((base as Record<string, unknown>)[key], override[key]);
      } else {
        out[key] = override[key];
      }
    }
    return out as T;
  }
  if (override === undefined || override === null) return base;
  return override as T;
}

export const SETTINGS_KEY = "site";

let cache: { value: SiteSettings; at: number } | null = null;

export function getSettings(): SiteSettings {
  if (cache && Date.now() - cache.at < 3000) return cache.value;
  const row = queryOne<{ value: string }>("SELECT value FROM settings WHERE key = ?", [SETTINGS_KEY]);
  let stored: unknown = {};
  if (row?.value) {
    try {
      stored = JSON.parse(row.value);
    } catch {
      stored = {};
    }
  }
  const merged = deepMerge(DEFAULT_SETTINGS, stored);
  // Normaliza el orden de las secciones guardadas contra el catálogo de secciones conocido.
  const sections = merged.sections?.length ? merged.sections : DEFAULT_HOME_SECTIONS;
  merged.sections = sections
    .filter((s) => DEFAULT_HOME_SECTIONS.some((d) => d.id === s.id))
    .map((s) => ({ ...s, limit: Number(s.limit) || 8 }));
  cache = { value: merged, at: Date.now() };
  return merged;
}

export function updateSettings(patch: unknown): SiteSettings {
  const current = getSettings();
  const merged = deepMerge(current, patch);
  execute(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [SETTINGS_KEY, JSON.stringify(merged)]
  );
  cache = null;
  return getSettings();
}

export function setSettingValue(key: string, value: string) {
  execute(
    `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [key, value]
  );
  cache = null;
}

export function getSettingValue(key: string): string | null {
  const row = queryOne<{ value: string }>("SELECT value FROM settings WHERE key = ?", [key]);
  return row?.value ?? null;
}

export function getSection(id: string) {
  return getSettings().sections.find((s) => s.id === id);
}

/** Numero de WhatsApp normalizado para wa.me (solo digitos, con indicativo de pais). */
export function waNumber(raw?: string | null): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("57")) return digits;
  if (digits.length === 10) return `57${digits}`;
  return digits;
}
