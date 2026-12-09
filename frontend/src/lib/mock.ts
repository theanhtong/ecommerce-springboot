import type { OrderStatus, PaymentStatus } from "@/components/ui";

export type PaymentMethod = "COD" | "BANK_QR";

export interface MockAddress {
  id: number;
  recipientName: string;
  recipientPhone: string;
  fullAddress: string;
  isDefault: boolean;
}

export interface MockOrderItem {
  id: number;
  itemName: string;
  slug: string;
  color: string;
  size: string;
  unitPrice: number;
  quantity: number;
}

export interface MockOrder {
  code: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  shippingFee: number;
  total: number;
  note?: string;
  cancellable: boolean;
  address: { recipientName: string; recipientPhone: string; fullAddress: string };
  items: MockOrderItem[];
  history: Array<{ toStatus: OrderStatus; note?: string; createdAt: string }>;
  customerEmail: string;
  createdAt: string;
}

export const MOCK_USER = {
  fullName: "Nguyễn Văn A",
  email: "khachhang@example.com",
  phone: "0912345678",
  emailVerified: true,
};

export const MOCK_ADDRESSES: MockAddress[] = [
  {
    id: 1,
    recipientName: "Nguyễn Văn A",
    recipientPhone: "0912345678",
    fullAddress: "12 Nguyễn Huệ, Phường Bến Nghé, TP. Hồ Chí Minh",
    isDefault: true,
  },
  {
    id: 2,
    recipientName: "Trần Thị B",
    recipientPhone: "0987654321",
    fullAddress: "45 Láng Hạ, Phường Láng Hạ, Hà Nội",
    isDefault: false,
  },
];

export const MOCK_CART = [
  { id: 1, itemName: "Áo Thun Basic", slug: "ao-thun-basic", color: "Xanh", size: "S", unitPrice: 150000, quantity: 2, available: 5, status: "AVAILABLE" as const },
  { id: 2, itemName: "Quần Jean Slim", slug: "quan-jean-slim", color: "Xanh đậm", size: "30", unitPrice: 459000, quantity: 1, available: 2, status: "AVAILABLE" as const },
  { id: 3, itemName: "Áo Khoác Gió", slug: "ao-khoac-gio", color: "Đen", size: "L", unitPrice: 520000, quantity: 1, available: 0, status: "OUT_OF_STOCK" as const },
];

const items: MockOrderItem[] = [
  { id: 1, itemName: "Áo Thun Basic", slug: "ao-thun-basic", color: "Xanh", size: "S", unitPrice: 150000, quantity: 2 },
  { id: 2, itemName: "Quần Jean Slim", slug: "quan-jean-slim", color: "Xanh đậm", size: "30", unitPrice: 459000, quantity: 1 },
];

function order(code: string, status: OrderStatus, paymentMethod: PaymentMethod, paymentStatus: PaymentStatus, createdAt: string, list = items, email = MOCK_USER.email): MockOrder {
  const subtotal = list.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  return {
    code,
    status,
    paymentMethod,
    paymentStatus,
    subtotal,
    shippingFee: 30000,
    total: subtotal + 30000,
    cancellable: status === "PENDING",
    address: { recipientName: MOCK_ADDRESSES[0].recipientName, recipientPhone: MOCK_ADDRESSES[0].recipientPhone, fullAddress: MOCK_ADDRESSES[0].fullAddress },
    items: list,
    history: [
      { toStatus: "PENDING", createdAt },
      ...(status !== "PENDING" && status !== "CANCELLED" ? [{ toStatus: "CONFIRMED" as const, createdAt }] : []),
      ...(status === "SHIPPING" || status === "DELIVERED" ? [{ toStatus: "SHIPPING" as const, createdAt }] : []),
      ...(status === "DELIVERED" ? [{ toStatus: "DELIVERED" as const, createdAt }] : []),
      ...(status === "CANCELLED" ? [{ toStatus: "CANCELLED" as const, note: "Khách đổi ý", createdAt }] : []),
    ],
    customerEmail: email,
    createdAt,
  };
}

export const MOCK_ORDERS: MockOrder[] = [
  order("DH261209QRPAY1", "PENDING", "BANK_QR", "UNPAID", "2026-12-09T09:12:00+07:00"),
  order("DH261208SBPRUX", "CONFIRMED", "BANK_QR", "PAID", "2026-12-08T14:30:00+07:00", [items[0]]),
  order("DH261205KXT8MA", "SHIPPING", "COD", "UNPAID", "2026-12-05T10:05:00+07:00", [items[1]], "tranb@example.com"),
  order("DH261128ZQ1LPO", "DELIVERED", "COD", "PAID", "2026-11-28T19:45:00+07:00", items, "levanc@example.com"),
  order("DH261120ABCD12", "CANCELLED", "BANK_QR", "UNPAID", "2026-11-20T08:00:00+07:00", [items[0]], "phamd@example.com"),
];

export function findOrder(code: string): MockOrder {
  return MOCK_ORDERS.find((o) => o.code === code) ?? { ...MOCK_ORDERS[0], code };
}

export const MOCK_CATEGORIES = [
  { id: 1, name: "Áo Thun", slug: "ao-thun", sortOrder: 0, itemCount: 12 },
  { id: 2, name: "Quần Jean", slug: "quan-jean", sortOrder: 1, itemCount: 6 },
  { id: 3, name: "Áo Khoác", slug: "ao-khoac", sortOrder: 2, itemCount: 4 },
];

export const MOCK_ADMIN_ITEMS = [
  { id: 22, slug: "ao-thun-basic", name: "Áo Thun Basic", status: "ACTIVE" as const, categoryName: "Áo Thun", modelCount: 3, totalStock: 8, minPrice: 150000, maxPrice: 160000, updatedAt: "2026-12-08T10:00:00+07:00" },
  { id: 23, slug: "quan-jean-slim", name: "Quần Jean Slim", status: "ACTIVE" as const, categoryName: "Quần Jean", modelCount: 6, totalStock: 24, minPrice: 459000, maxPrice: 459000, updatedAt: "2026-12-07T16:20:00+07:00" },
  { id: 24, slug: "ao-khoac-gio", name: "Áo Khoác Gió", status: "INACTIVE" as const, categoryName: "Áo Khoác", modelCount: 4, totalStock: 0, minPrice: 520000, maxPrice: 560000, updatedAt: "2026-12-01T09:00:00+07:00" },
  { id: 25, slug: "ao-so-mi-linen", name: "Áo Sơ Mi Linen", status: "ACTIVE" as const, categoryName: "Áo Thun", modelCount: 4, totalStock: 3, minPrice: 389000, maxPrice: 389000, updatedAt: "2026-11-30T11:15:00+07:00" },
];

export const MOCK_MODELS = [
  { id: 101, sku: "ATB-XANH-S", color: "Xanh", size: "S", price: 150000, stock: 5, active: true },
  { id: 102, sku: "ATB-XANH-L", color: "Xanh", size: "L", price: 160000, stock: 0, active: true },
  { id: 103, sku: "ATB-DEN-M", color: "Đen", size: "M", price: 150000, stock: 3, active: true },
];

export const MOCK_STOCK_MOVEMENTS = [
  { id: 1, sku: "ATB-XANH-S", change: 10, reason: "ADMIN_ADJUST", orderCode: null, createdAt: "2026-12-01T09:00:00+07:00" },
  { id: 2, sku: "ATB-XANH-S", change: -2, reason: "ORDER_PLACED", orderCode: "DH261208SBPRUX", createdAt: "2026-12-08T14:30:00+07:00" },
  { id: 3, sku: "ATB-DEN-M", change: 1, reason: "ORDER_CANCELLED", orderCode: "DH261120ABCD12", createdAt: "2026-11-20T09:00:00+07:00" },
];

export const MOCK_PAYMENTS = [
  { id: 105936713, gateway: "MBBank", amount: 180000, transferContent: "DH261208SBPRUX chuyen tien", transactionAt: "2026-12-08T14:31:20+07:00", result: "APPLIED" as const, orderCode: "DH261208SBPRUX" },
  { id: 105936790, gateway: "MBBank", amount: 50000, transferContent: "chuyen khoan", transactionAt: "2026-12-08T16:02:00+07:00", result: "UNMATCHED" as const, orderCode: null },
  { id: 105936801, gateway: "MBBank", amount: 200000, transferContent: "DH261128ZQ1LPO", transactionAt: "2026-11-28T20:00:00+07:00", result: "EXCESS" as const, orderCode: "DH261128ZQ1LPO" },
  { id: 105936822, gateway: "MBBank", amount: 150000, transferContent: "DH261120ABCD12", transactionAt: "2026-11-21T08:40:00+07:00", result: "LATE" as const, orderCode: "DH261120ABCD12" },
];

export const MOCK_CUSTOMERS = [
  { id: 7, fullName: "Nguyễn Văn A", email: "khachhang@example.com", phone: "0912345678", emailVerified: true, locked: false, orderCount: 4, deliveredSpent: 1098000, createdAt: "2026-10-02T10:00:00+07:00" },
  { id: 8, fullName: "Trần Thị B", email: "tranb@example.com", phone: "0987654321", emailVerified: true, locked: false, orderCount: 1, deliveredSpent: 0, createdAt: "2026-11-15T10:00:00+07:00" },
  { id: 9, fullName: "Lê Văn C", email: "levanc@example.com", phone: null, emailVerified: false, locked: false, orderCount: 2, deliveredSpent: 789000, createdAt: "2026-11-20T10:00:00+07:00" },
  { id: 10, fullName: "Phạm D", email: "phamd@example.com", phone: "0900000000", emailVerified: true, locked: true, orderCount: 1, deliveredSpent: 0, createdAt: "2026-11-01T10:00:00+07:00" },
];

export const MOCK_STATS = {
  totalOrders: 48,
  deliveredRevenue: 18_450_000,
  openOrderValue: 3_210_000,
  newCustomers: 12,
  ordersByStatus: { PENDING: 5, CONFIRMED: 7, SHIPPING: 4, DELIVERED: 29, CANCELLED: 3, RETURNED: 0 } as Record<OrderStatus, number>,
  daily: [
    { date: "03/12", orders: 4, revenue: 1_250_000 },
    { date: "04/12", orders: 6, revenue: 2_100_000 },
    { date: "05/12", orders: 3, revenue: 980_000 },
    { date: "06/12", orders: 8, revenue: 3_050_000 },
    { date: "07/12", orders: 5, revenue: 1_720_000 },
    { date: "08/12", orders: 9, revenue: 3_480_000 },
    { date: "09/12", orders: 4, revenue: 1_390_000 },
  ],
  topItems: [
    { itemName: "Áo Thun Basic", quantitySold: 64, revenue: 9_600_000 },
    { itemName: "Quần Jean Slim", quantitySold: 12, revenue: 5_508_000 },
    { itemName: "Áo Sơ Mi Linen", quantitySold: 7, revenue: 2_723_000 },
  ],
  lowStock: [
    { itemName: "Áo Sơ Mi Linen", sku: "ASM-TRANG-M", color: "Trắng", size: "M", quantity: 1 },
    { itemName: "Áo Thun Basic", sku: "ATB-DEN-M", color: "Đen", size: "M", quantity: 3 },
  ],
};

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(iso));
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
}
