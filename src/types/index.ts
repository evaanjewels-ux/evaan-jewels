import { Types } from "mongoose";

// ─── Admin ───────────────────────────────────────────

export interface IAdmin {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  role: "super_admin" | "admin";
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Category ────────────────────────────────────────

export interface ICategory {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  image: string;
  description?: string;
  order: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Metal ───────────────────────────────────────────

export interface IMetalVariant {
  _id: Types.ObjectId;
  name: string;
  purity: number;
  pricePerGram: number;
  unit: "gram" | "tola" | "ounce";
  lastUpdated: Date;
}

export interface IMetal {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  variants: IMetalVariant[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Gemstone ────────────────────────────────────────

export interface IGemstoneVariant {
  _id: Types.ObjectId;
  name: string;
  cut?: string;
  clarity?: string;
  color?: string;
  pricePerCarat: number;
  unit: "carat" | "ratti" | "cent";
  lastUpdated: Date;
}

export interface IGemstone {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  variants: IGemstoneVariant[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Product ─────────────────────────────────────────

export interface IMetalComposition {
  metal: Types.ObjectId;
  variantId: Types.ObjectId;
  variantName: string;
  weightInGrams: number;
  pricePerGram: number;
  subtotal: number;
  /** Per-metal wastage — applied to this metal's subtotal */
  wastageCharges?: ICharges;
}

export interface IProductVideo {
  /** 'upload' = hosted on R2, 'external' = YouTube/Vimeo embed URL */
  type: "upload" | "external";
  url: string;
  thumbnailUrl?: string;
}

export interface IGemstoneComposition {
  gemstone: Types.ObjectId;
  variantId: Types.ObjectId;
  variantName: string;
  weightInCarats: number;
  quantity: number;
  pricePerCarat: number;
  subtotal: number;
  /** Per-gemstone wastage — applied to this gemstone's subtotal */
  wastageCharges?: ICharges;
}

export interface ICharges {
  type: "fixed" | "percentage" | "per_gram";
  value: number;
}

// Intentional forward-declaration so ICharges is available above
// when used in composition interfaces below.

export interface IOtherCharge {
  name: string;
  amount: number;
}

export interface IColorImage {
  color: string;
  images: string[];
}

/** Per-weight option for bullion / bar products (shown as weight chips on PDP). */
export interface IBarWeightOption {
  weightGrams: number;
  sku?: string;
  dimension?: string;
  /** Net metal weight — usually same as weightGrams */
  netWeight?: number;
  isDefault?: boolean;
  isOutOfStock?: boolean;
}

/** Specs unique to gold/silver/platinum bars (not jewelry). */
export interface IBarSpecs {
  shape: string;
  /** Fineness scale e.g. 999.9 (not percentage) */
  purity: number;
  countryOfOrigin: string;
  importer: string;
  mintBrand?: string;
  weightOptions: IBarWeightOption[];
}

export interface IProduct {
  _id: Types.ObjectId;
  name: string;
  productCode: string;
  slug: string;
  description: string;
  category: Types.ObjectId;
  gender: "men" | "women" | "unisex" | "kids";

  metalComposition: IMetalComposition[];
  gemstoneComposition: IGemstoneComposition[];

  /** Present when this listing is a metal bar / bullion product */
  barSpecs?: IBarSpecs;

  makingCharges: ICharges;
  wastageCharges: ICharges;
  gstPercentage: number;
  otherCharges: IOtherCharge[];

  metalTotal: number;
  gemstoneTotal: number;
  makingChargeAmount: number;
  wastageChargeAmount: number;
  otherChargesTotal: number;
  subtotal: number;
  gstAmount: number;
  totalPrice: number;

  images: string[];
  thumbnailImage: string;
  colorImages: IColorImage[];
  videos: IProductVideo[];

  isNewArrival: boolean;
  isOutOfStock: boolean;
  isFeatured: boolean;
  isActive: boolean;

  /** Which metal variant's price to use as base for making/wastage charges.
   * If set, making charges and per-metal wastage are calculated using this variant's
   * price-per-gram instead of each row's own price. */
  chargeBasedOnVariant?: {
    metalId: string;
    variantId: string;
    variantName: string;
  };

  /** Which metal variants to show on the product page for variant-switching */
  displayVariants: { metal: Types.ObjectId | string; variants: { variantId: Types.ObjectId | string; weightInGrams: number }[] }[];

  /** Which gemstone options to show on the product page for gemstone-switching */
  displayGemstones: {
    gemstone: Types.ObjectId | string;
    variantId: Types.ObjectId | string;
    variantName: string;
    weightInCarats: number;
    quantity: number;
    pricePerCarat: number;
  }[];

  hallmarkCertified: boolean;

  metaTitle?: string;
  metaDescription?: string;

  grossWeight: number;
  netWeight: number;
  size?: string;
  sizes: string[];
  colors: string[];
  lastPriceSync: Date;

  createdAt: Date;
  updatedAt: Date;
}

// ─── Customer Record (standalone) ────────────────────

export interface IPaymentHistory {
  _id?: Types.ObjectId;
  bill?: Types.ObjectId;
  billNumber?: string;
  billAmount: number;
  amountPaid: number;
  debtAdded: number;
  debtBefore: number;
  debtAfter: number;
  note?: string;
  date: Date;
}

export interface ICustomerRecord {
  _id: Types.ObjectId;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstin?: string;
  gstinVerified?: boolean;
  totalDebt: number;
  totalPurchases: number;
  totalPaid: number;
  billCount: number;
  paymentHistory: IPaymentHistory[];
  notes?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Bill ────────────────────────────────────────────

export interface ICustomer {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstin?: string;
}

export interface IDiscount {
  type: "fixed" | "percentage";
  value: number;
  amount: number;
}

export interface IBillItem {
  product?: Types.ObjectId;
  quantity: number;
  productSnapshot: Record<string, unknown>;
  selectedSize?: string;
  selectedColor?: string;
  itemDiscount?: IDiscount;
  unitPrice?: number;
  lineTotal?: number;
}

export interface IBillAdditionalCharge {
  name: string;
  amount: number;
}

export interface IBill {
  _id: Types.ObjectId;
  billNumber: string;
  product: Types.ObjectId;
  customer: ICustomer;
  customerRef?: Types.ObjectId;
  productSnapshot: Record<string, unknown>;
  items?: IBillItem[];
  discount?: IDiscount;
  additionalCharges?: IBillAdditionalCharge[];
  gstEnabled?: boolean;
  gstPercentage?: number;
  taxableAmount?: number;
  gstAmount?: number;
  finalAmount: number;
  amountPaid: number;
  paymentMode: "cash" | "card" | "upi" | "bank_transfer";
  notes?: string;
  smsSent?: boolean;
  generatedBy: Types.ObjectId;
  createdAt: Date;
}

// ─── Price History ───────────────────────────────────

export interface IPriceHistory {
  _id: Types.ObjectId;
  entityType: "metal" | "gemstone";
  entityId: Types.ObjectId;
  entityName: string;
  variantName: string;
  oldPrice: number;
  newPrice: number;
  unit: string;
  affectedProducts: number;
  changedBy: Types.ObjectId;
  createdAt: Date;
}

// ─── Counter ─────────────────────────────────────────

export interface ICounter {
  _id: Types.ObjectId;
  name: string;
  prefix: string;
  year: number;
  seq: number;
}

// ─── Cart (client-side) ──────────────────────────────

export interface ICartItemMetalVariant {
  metalId: string;
  metalName: string;
  variantId: string;
  variantName: string;
  pricePerGram: number;
  weightInGrams: number;
}

export interface ICartItemGemstone {
  gemstoneId: string;
  gemstoneName: string;
  variantId: string;
  variantName: string;
  weightInCarats: number;
  quantity: number;
  pricePerCarat: number;
}

export interface ICartItem {
  /** Unique key: productId|selectedSize|selectedColor|metalVariants — allows same product in different variant combos as separate items */
  cartItemId: string;
  productId: string;
  name: string;
  slug: string;
  productCode: string;
  thumbnailImage: string;
  totalPrice: number;
  quantity: number;
  category?: string;
  metalComposition?: { variantName: string; weightInGrams: number }[];
  selectedSize?: string;
  selectedColor?: string;
  selectedMetalVariants?: ICartItemMetalVariant[];
  selectedGemstone?: ICartItemGemstone;
}

// ─── API Response Types ──────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
