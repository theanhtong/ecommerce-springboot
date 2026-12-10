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
  colorHexes: Record<string, string>;
  thumbnailUrl: string | null;
}

export interface PublicModel {
  id: number;
  color: string;
  colorHex: string | null;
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

export type OrderStatus = "PENDING" | "CONFIRMED" | "SHIPPING" | "DELIVERED" | "CANCELLED" | "RETURNED";
export type PaymentStatus = "UNPAID" | "PAID" | "FAILED" | "REFUNDED";
export type PaymentMethod = "COD" | "BANK_QR";
export type ItemStatus = "ACTIVE" | "INACTIVE";
export type PaymentResult = "APPLIED" | "EXCESS" | "LATE" | "UNMATCHED";
export type StockMovementReason = "ORDER_PLACED" | "ORDER_CANCELLED" | "ORDER_RETURNED" | "ADMIN_ADJUST";

export interface Address {
  id: number;
  recipientName: string;
  recipientPhone: string;
  province: string;
  ward: string;
  streetAddress: string;
  fullAddress: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressInput {
  recipientName: string;
  recipientPhone: string;
  province: string;
  ward: string;
  streetAddress: string;
  isDefault?: boolean;
}

export interface CheckoutLine {
  cartItemId: number | null;
  modelId: number;
  itemName: string;
  itemSlug: string;
  color: string;
  size: string;
  imageUrl: string | null;
  unitPrice: number | null;
  quantity: number;
  lineTotal: number | null;
  availableQuantity: number;
  purchasable: boolean;
  problem: string | null;
}

export interface CheckoutPreview {
  lines: CheckoutLine[];
  subtotal: number;
  shippingFee: number;
  total: number;
  canPlaceOrder: boolean;
}

export interface OrderItem {
  id: number;
  modelId: number;
  itemName: string;
  sku: string;
  color: string;
  size: string;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderHistory {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  changedBy: string | null;
  note: string | null;
  createdAt: string;
}

export interface Order {
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  shippingFee: number;
  total: number;
  paidAmount: number;
  note: string | null;
  cancelReason: string | null;
  cancellable: boolean;
  address: { recipientName: string; recipientPhone: string; fullAddress: string };
  items: OrderItem[];
  history: OrderHistory[];
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderSummary {
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  total: number;
  totalQuantity: number;
  firstItemName: string;
  firstImageUrl: string | null;
  createdAt: string;
}

export interface PaymentInfo {
  orderCode: string;
  paymentStatus: PaymentStatus;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferContent: string;
  qrImageUrl: string | null;
  expiresAt: string | null;
}

export interface AdminOrder {
  order: Order;
  customerId: number;
  customerEmail: string;
  customerName: string;
  allowedNextStatuses: OrderStatus[];
}

export interface AdminOrderSummary {
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  total: number;
  totalQuantity: number;
  customerEmail: string;
  recipientName: string;
  recipientPhone: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPayment {
  id: number;
  provider: string;
  providerTxnId: string;
  gateway: string | null;
  amount: number;
  transferContent: string | null;
  referenceCode: string | null;
  accountNumber: string | null;
  subAccount: string | null;
  description: string | null;
  transactionAt: string | null;
  result: PaymentResult;
  note: string | null;
  orderCode: string | null;
  createdAt: string;
}

export interface StatsOverview {
  from: string;
  to: string;
  totalOrders: number;
  ordersByStatus: Partial<Record<OrderStatus, number>>;
  deliveredRevenue: number;
  openOrderValue: number;
  newCustomers: number;
  daily: Array<{ date: string; orders: number; deliveredRevenue: number }>;
}

export interface TopItem {
  itemId: number;
  itemName: string;
  quantitySold: number;
  revenue: number;
}

export interface LowStock {
  itemId: number;
  itemName: string;
  modelId: number;
  sku: string;
  color: string;
  size: string;
  quantity: number;
}

export interface CustomerSummary {
  id: number;
  email: string;
  fullName: string;
  phone: string | null;
  emailVerified: boolean;
  locked: boolean;
  lockedAt: string | null;
  orderCount: number;
  deliveredSpent: number;
  createdAt: string;
}

export interface CustomerDetail {
  customer: CustomerSummary;
  addressCount: number;
  recentOrders: OrderSummary[];
}

export interface AdminItemSummary {
  id: number;
  slug: string;
  name: string;
  status: ItemStatus;
  categoryName: string;
  modelCount: number;
  activeModelCount: number;
  totalStock: number;
  minPrice: number | null;
  maxPrice: number | null;
  thumbnailUrl: string | null;
  updatedAt: string;
}

export interface AdminModel {
  id: number;
  sku: string;
  color: string;
  colorHex: string | null;
  size: string;
  price: number;
  sortOrder: number | null;
  status: ItemStatus;
  quantity: number;
  images: string[];
}

export interface AdminItem {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  gender: Gender;
  status: ItemStatus;
  category: Category;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
  models: AdminModel[];
}

export interface StockMovement {
  id: number;
  modelId: number;
  sku: string;
  color: string;
  size: string;
  change: number;
  reason: StockMovementReason;
  orderCode: string | null;
  createdAt: string;
}
