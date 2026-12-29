/** Shape compatible con `assets/js/store.js` (tc_db_v1). */
export type LegacyDb = {
  meta: {
    schema: number;
    createdAt: string;
    version: string;
    versionCounter: number;
    demo?: boolean;
  };
  settings: Record<string, unknown>;
  content: Record<string, unknown>;
  products: LegacyProduct[];
  attributeLibrary: { name: string; values: string[] }[];
  stockMoves: LegacyStockMove[];
  customers: LegacyCustomer[];
  orders: LegacyOrder[];
  coupons: LegacyCoupon[];
  discounts: LegacyDiscount[];
  campaigns: unknown[];
  versions: LegacyVersion[];
  analytics: { visits: { date: string; count: number }[]; events: unknown[] };
};

export type LegacyProduct = {
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  category: string;
  needs?: string[];
  price: number;
  comparePrice?: number | null;
  description: string;
  howTo?: string;
  ingredients?: unknown;
  svg?: unknown;
  active: boolean;
  featured?: boolean;
  onShelf?: boolean;
  order?: number;
  lowStock?: number;
  stock?: number;
  sold?: number;
  sku?: string;
  images?: string[];
  attributes?: { name: string; values: string[] }[];
  variants?: LegacyVariant[];
  createdAt?: string;
  page?: unknown;
};

export type LegacyVariant = {
  id: string;
  options: Record<string, string>;
  price: number;
  stock: number;
  sku?: string;
};

export type LegacyStockMove = {
  id: string;
  productId: string;
  variantId?: string | null;
  qty: number;
  reason: string;
  date: string;
};

export type LegacyCustomer = {
  id: string;
  demo?: boolean;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  source?: string;
  tags?: string[];
  consent?: boolean;
  createdAt: string;
  lastSeen?: string;
  notes?: string;
  events: { type: string; date: string; data?: Record<string, unknown> }[];
};

export type LegacyOrder = {
  id: string;
  demo?: boolean;
  number: number;
  date: string;
  customerId?: string;
  customer: {
    name: string;
    email: string;
    phone?: string;
    city?: string;
    address?: string;
  };
  items: {
    productId: string;
    variantId?: string | null;
    name: string;
    variantLabel?: string;
    price: number;
    qty: number;
  }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shipping: number;
  total: number;
  status: string;
  payment?: string;
};

export type LegacyCoupon = {
  id: string;
  code: string;
  type: string;
  value: number;
  minAmount?: number;
  maxUses?: number;
  uses?: number;
  startsAt?: string;
  endsAt?: string;
  active: boolean;
  welcome?: boolean;
  onePerCustomer?: boolean;
  note?: string;
};

export type LegacyDiscount = {
  id: string;
  name: string;
  type: string;
  value: number;
  scope: string;
  productIds?: string[];
  category?: string;
  minQty?: number;
  startsAt?: string;
  endsAt?: string;
  active: boolean;
};

export type LegacyVersion = {
  id: string;
  date: string;
  module: string;
  action: string;
  summary: string;
  version: string;
  author?: string;
  snapshot?: unknown;
};