"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { track } from "@/lib/track";

export type CartItem = {
  id: number;
  slug: string;
  name: string;
  reference: string | null;
  price: number;
  qty: number;
  image: string | null;
  stock: number | null;
  manageStock: boolean;
  maxQty: number;
  variant?: string | null;
};

type StoreContextValue = {
  items: CartItem[];
  favorites: number[];
  ready: boolean;
  open: boolean;
  setOpen: (value: boolean) => void;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  remove: (id: number) => void;
  setQty: (id: number, qty: number) => void;
  clear: () => void;
  toggleFavorite: (id: number) => void;
  isFavorite: (id: number) => boolean;
  count: number;
  subtotal: number;
  lastAdded: CartItem | null;
};

const CART_KEY = "lazer_cart_v1";
const FAV_KEY = "lazer_favs_v1";

const StoreContext = createContext<StoreContextValue | null>(null);

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastAdded, setLastAdded] = useState<CartItem | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    const storedCart = readJson<CartItem[]>(CART_KEY, []);
    const storedFavs = readJson<number[]>(FAV_KEY, []);
    if (Array.isArray(storedCart)) {
      setItems(storedCart.filter((i) => i && typeof i.id === "number" && i.qty > 0));
    }
    if (Array.isArray(storedFavs)) setFavorites(storedFavs.filter((n) => typeof n === "number"));
    mounted.current = true;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      /* almacenamiento lleno o bloqueado */
    }
  }, [items, ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
    } catch {
      /* almacenamiento lleno o bloqueado */
    }
  }, [favorites, ready]);

  useEffect(() => {
    if (!ready) return;
    const onStorage = (event: StorageEvent) => {
      if (event.key === CART_KEY && event.newValue) {
        try {
          setItems(JSON.parse(event.newValue));
        } catch {
          /* ignora */
        }
      }
      if (event.key === FAV_KEY && event.newValue) {
        try {
          setFavorites(JSON.parse(event.newValue));
        } catch {
          /* ignora */
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [ready]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    setItems((current) => {
      const existing = current.find((i) => i.id === item.id && (i.variant ?? null) === (item.variant ?? null));
      if (existing) {
        const max = item.maxQty > 0 ? item.maxQty : 999;
        const nextQty = Math.min(existing.qty + qty, max);
        return current.map((i) => (i.id === existing.id ? { ...i, qty: nextQty } : i));
      }
      return [...current, { ...item, qty: Math.max(1, qty) }];
    });
    setLastAdded({ ...item, qty } as CartItem);
    setOpen(true);
    track({ type: "add_to_cart", productId: item.id, meta: { qty, price: item.price, name: item.name } });
  }, []);

  const remove = useCallback((id: number) => {
    setItems((current) => current.filter((i) => i.id !== id));
  }, []);

  const setQty = useCallback((id: number, qty: number) => {
    setItems((current) =>
      current
        .map((i) => {
          if (i.id !== id) return i;
          const max = i.maxQty > 0 ? i.maxQty : 999;
          return { ...i, qty: Math.max(0, Math.min(qty, max)) };
        })
        .filter((i) => i.qty > 0)
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const toggleFavorite = useCallback((id: number) => {
    setFavorites((current) => {
      const has = current.includes(id);
      track({ type: "favorite", productId: id, meta: { added: !has } });
      return has ? current.filter((n) => n !== id) : [...current, id];
    });
  }, []);

  const value = useMemo<StoreContextValue>(() => {
    const count = items.reduce((acc, i) => acc + i.qty, 0);
    const subtotal = items.reduce((acc, i) => acc + i.price * i.qty, 0);
    return {
      items,
      favorites,
      ready,
      open,
      setOpen,
      add,
      remove,
      setQty,
      clear,
      toggleFavorite,
      isFavorite: (id: number) => favorites.includes(id),
      count,
      subtotal,
      lastAdded,
    };
  }, [items, favorites, ready, open, add, remove, setQty, clear, toggleFavorite, lastAdded]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore debe usarse dentro de StoreProvider");
  return ctx;
}
