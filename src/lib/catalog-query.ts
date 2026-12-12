import type { CatalogQuery } from "./types";

export type SearchParams = Record<string, string | string[] | undefined>;

export function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function buildQuery(sp: SearchParams): CatalogQuery {
  return {
    q: first(sp.q),
    category: first(sp.category),
    min: first(sp.min),
    max: first(sp.max),
    available: first(sp.available),
    offers: first(sp.offers),
    new: first(sp.new),
    brand: first(sp.brand),
    sort: first(sp.sort),
    page: first(sp.page),
  };
}
