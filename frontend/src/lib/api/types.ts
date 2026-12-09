export interface FieldError {
  field: string;
  message: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
  errors?: FieldError[];
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type Gender = "MEN" | "WOMEN" | "UNISEX";
export type Role = "CUSTOMER" | "ADMIN";

export interface Category {
  id: number;
  name: string;
  slug: string;
  sortOrder: number | null;
}

export interface ItemSummary {
  id: number;
  slug: string;
  name: string;
  gender: Gender;
  category: Category | null;
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
  colors: string[];
  thumbnailUrl: string | null;
}

export interface PublicModel {
  id: number;
  color: string;
  size: string;
  price: number;
  availableQuantity: number;
  inStock: boolean;
  images: string[];
}

export interface ItemDetail extends Omit<ItemSummary, "colors"> {
  description: string | null;
  colors: string[];
  sizes: string[];
  models: PublicModel[];
}

export interface User {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  role: Role;
  emailVerified: boolean;
}

export interface AuthSession {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  user: User;
}

export type CartLineStatus = "AVAILABLE" | "INSUFFICIENT_STOCK" | "OUT_OF_STOCK" | "UNAVAILABLE";

export interface CartItem {
  id: number;
  itemId: number;
  itemSlug: string;
  itemName: string;
  modelId: number;
  color: string;
  size: string;
  imageUrl: string | null;
  unitPrice: number | null;
  quantity: number;
  lineTotal: number | null;
  availableQuantity: number;
  status: CartLineStatus;
  purchasable: boolean;
}

export interface Cart {
  items: CartItem[];
  lineCount: number;
  totalQuantity: number;
  purchasableSubtotal: number;
}
