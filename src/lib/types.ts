export type Category = {
  id: number;
  slug: string;
  name: string;
  parent_id: number | null;
  icon: string | null;
  image: string | null;
  description: string | null;
  seo_title: string | null;
  seo_description: string | null;
  sort_order: number;
  active: number;
  show_in_home: number;
  product_count?: number;
};

export type Product = {
  id: number;
  source_id: number | null;
  sku: string | null;
  name: string;
  slug: string;
  reference: string | null;
  brand: string | null;
  category_id: number | null;
  price_wholesale: number;
  markup_pct: number;
  auto_price: number;
  price_calculated: number;
  price_final: number;
  price_manual: number;
  compare_at_price: number | null;
  short_description: string | null;
  description: string | null;
  specs: string | null;
  keywords: string | null;
  weight: string | null;
  dimensions: string | null;
  colors: string | null;
  units_per_pack: number;
  pack_label: string | null;
  manage_stock: number;
  stock: number;
  low_stock_threshold: number;
  allow_backorder: number;
  featured: number;
  is_new: number;
  active: number;
  sort_order: number;
  seo_title: string | null;
  seo_description: string | null;
  image: string | null;
  image_thumb: string | null;
  image_large: string | null;
  blur: string | null;
  created_at: string;
  updated_at: string;
  category_name?: string | null;
  category_slug?: string | null;
  in_stock?: number;
};

export type ProductImage = {
  id: number;
  product_id: number;
  url: string;
  thumb: string | null;
  large: string | null;
  alt: string | null;
  sort_order: number;
};

export type ProductVariant = {
  id: number;
  product_id: number;
  name: string;
  sku: string | null;
  price: number | null;
  stock: number;
  active: number;
  sort_order: number;
};

export type Banner = {
  id: number;
  placement: string;
  title: string;
  subtitle: string | null;
  tag: string | null;
  eyebrow: string | null;
  image_desktop: string | null;
  image_mobile: string | null;
  cta_label: string | null;
  cta_url: string | null;
  secondary_label: string | null;
  secondary_url: string | null;
  theme: string | null;
  sort_order: number;
  active: number;
  starts_at: string | null;
  ends_at: string | null;
};

export const ORDER_STATUSES = [
  "pendiente",
  "contactado",
  "confirmado",
  "en_preparacion",
  "despachado",
  "entregado",
  "cancelado",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: "Pendiente",
  contactado: "Contactado",
  confirmado: "Confirmado",
  en_preparacion: "En preparación",
  despachado: "Despachado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

export type Order = {
  id: number;
  code: string;
  customer_name: string;
  phone: string;
  email: string | null;
  city: string;
  address: string;
  neighborhood: string | null;
  payment_method: string;
  notes: string | null;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon_code: string | null;
  status: string;
  source: string;
  whatsapp_sent: number;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  confirmed_at: string | null;
  items_count?: number;
};

export type OrderItem = {
  id: number;
  order_id: number;
  product_id: number | null;
  name: string;
  reference: string | null;
  sku: string | null;
  qty: number;
  unit_price: number;
  line_total: number;
  slug?: string | null;
  image?: string | null;
};

export type ShippingZone = {
  id: number;
  city: string;
  zone: string | null;
  fee: number;
  free_over: number | null;
  eta_min_days: number | null;
  eta_max_days: number | null;
  active: number;
  notes: string | null;
};

export type CartLine = {
  id: number;
  slug: string;
  name: string;
  reference: string | null;
  price: number;
  qty: number;
  image: string | null;
  stock: number | null;
  manage_stock: number;
  max_qty?: number;
  variant?: string | null;
};

export type CatalogQuery = {
  q?: string;
  category?: string;
  min?: string;
  max?: string;
  available?: string;
  offers?: string;
  new?: string;
  brand?: string;
  sort?: string;
  page?: string;
};
