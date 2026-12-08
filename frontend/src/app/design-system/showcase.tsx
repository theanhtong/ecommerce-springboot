"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Mail, Phone, Ticket } from "lucide-react";
import {
  Badge,
  Button,
  Input,
  PaymentQrCard,
  Price,
  ProductCard,
  ProductGallery,
  QuantityStepper,
  VariantPicker,
  toast,
  type OrderStatus,
  type PaymentStatus,
  type VariantValue,
} from "@/components/ui";

const COLORS = [
  ["surface", "Nền trang, thẻ"],
  ["surface-muted", "Nền ảnh chờ, khung tổng tiền"],
  ["ink", "Chữ chính, nút chính"],
  ["ink-muted", "Chữ phụ, gợi ý"],
  ["line", "Đường kẻ trang trí"],
  ["line-strong", "Viền ô nhập, chip"],
  ["accent", "Giá giảm, khuyến mãi"],
  ["accent-soft", "Nền tag giảm giá"],
  ["success", "Đã thanh toán, còn hàng"],
  ["warning", "Chưa thanh toán, sắp hết"],
  ["danger", "Lỗi, đã huỷ"],
  ["info", "Đã xác nhận, đang giao"],
] as const;

const TYPE = [
  ["text-display", "display · 40/44", "Bộ sưu tập Thu Đông"],
  ["text-h1", "h1 · 28/34", "Áo Thun Basic"],
  ["text-h2", "h2 · 20/28", "Thông tin giao hàng"],
  ["text-body", "body · 15/24", "Chất liệu cotton 100%, form regular, mặc thoáng mát cả ngày."],
  ["text-body-sm", "body-sm · 13/20", "Miễn phí đổi trả trong 7 ngày"],
  ["text-label uppercase", "label · 12/16", "Màu sắc"],
  ["text-price tabular-nums", "price · 18/24", "150.000₫"],
] as const;

const SWATCHES = [
  { name: "Xanh", hex: "#3d5a80" },
  { name: "Đen", hex: "#1f1f1f" },
  { name: "Trắng", hex: "#f4f1ea" },
  { name: "Be", hex: "#d8c3a5", available: false },
];

const GALLERY = SWATCHES.map((c) => ({ alt: `Áo Thun Basic, ${c.name}`, tint: c.hex }));

const ORDER: OrderStatus[] = ["PENDING", "CONFIRMED", "SHIPPING", "DELIVERED", "CANCELLED", "RETURNED"];
const PAYMENT: PaymentStatus[] = ["UNPAID", "PAID", "FAILED", "REFUNDED"];

function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 border-t border-line py-10">
      <div className="mb-6 flex flex-col gap-1">
        <h2 className="text-h2">{title}</h2>
        {note && <p className="text-body-sm text-ink-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export function Showcase() {
  const [variant, setVariant] = useState<VariantValue>({ color: "Xanh", size: "M" });
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setExpiresAt(new Date(Date.now() + 30 * 60 * 1000).toISOString()), 0);
    return () => clearTimeout(id);
  }, []);

  const fakeSubmit = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1500);
  };

  const nav = [
    ["colors", "Màu"],
    ["type", "Chữ"],
    ["buttons", "Button"],
    ["forms", "Input"],
    ["status", "Badge"],
    ["commerce", "Sản phẩm"],
    ["payment", "Thanh toán"],
    ["toast", "Toast"],
  ];

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
          <span className="whitespace-nowrap text-h2 tracking-tight">Shop</span>
          <nav className="hidden gap-5 whitespace-nowrap text-body-sm lg:flex">
            {nav.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="text-ink-muted hover:text-ink">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-24 md:px-8">
        <div className="py-12 md:py-16">
          <p className="text-label uppercase text-ink-muted">Design system</p>
          <h1 className="mt-3 text-display">Tối giản, sản phẩm là nhân vật chính.</h1>
          <p className="mt-4 max-w-2xl text-ink-muted">
            Nền trắng, chữ đen, ảnh sản phẩm tràn mép và một màu nhấn đất nung cho khuyến mãi. Tất cả component
            dưới đây dùng chung token màu, chữ, khoảng cách.
          </p>
        </div>

        <Section id="colors" title="Màu" note="Dùng token theo vai trò, không gọi mã màu trực tiếp trong component.">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {COLORS.map(([name, usage]) => (
              <div key={name} className="flex min-w-0 flex-col gap-2">
                <div className="h-16 rounded-md border border-line" style={{ background: `var(--${name})` }} />
                <div>
                  <p className="truncate text-body-sm font-semibold">{name}</p>
                  <p className="truncate text-body-sm text-ink-muted">{usage}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section id="type" title="Chữ" note="Be Vietnam Pro, hiển thị dấu tiếng Việt rõ ràng.">
          <div className="flex flex-col divide-y divide-line">
            {TYPE.map(([cls, meta, sample]) => (
              <div key={meta} className="grid gap-2 py-4 md:grid-cols-[180px_minmax(0,1fr)] md:items-baseline">
                <span className="text-body-sm text-ink-muted">{meta}</span>
                <span className={`truncate ${cls}`} title={sample}>{sample}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section id="buttons" title="Button" note="Mỗi màn hình một nút primary. Bấm Đặt hàng để xem loading, nút giữ nguyên kích thước.">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Thêm vào giỏ</Button>
            <Button variant="secondary">Mua ngay</Button>
            <Button variant="accent">Xem ưu đãi</Button>
            <Button variant="ghost">Bảng size</Button>
            <Button loading={loading} onClick={fakeSubmit}>
              Đặt hàng
            </Button>
            <Button disabled>Hết hàng</Button>
            <Button size="sm" variant="secondary">
              Áp dụng
            </Button>
          </div>
        </Section>

        <Section id="forms" title="Input" note="Focus không viền, không ring. Dòng gợi ý và lỗi luôn giữ chỗ nên form không nhảy.">
          <div className="grid gap-6 md:grid-cols-3">
            <Input label="Email" icon={<Mail />} type="email" placeholder="ban@example.com" hint="Dùng để nhận xác nhận đơn hàng" />
            <Input label="Số điện thoại" icon={<Phone />} defaultValue="09123" error="Số điện thoại phải có 10 chữ số" />
            <Input label="Mã giảm giá" icon={<Ticket />} placeholder="Nhập mã" suffix="Tuỳ chọn" />
          </div>
        </Section>

        <Section id="status" title="Badge" note="Truyền thẳng enum của backend để có chữ và màu tương ứng.">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="accent">-20%</Badge>
              <Badge>Mới</Badge>
              <Badge tone="success">Còn hàng</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {ORDER.map((s) => (
                <Badge key={s} status={s} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {PAYMENT.map((s) => (
                <Badge key={s} status={s} />
              ))}
            </div>
          </div>
        </Section>

        <Section id="commerce" title="Sản phẩm" note="Thẻ sản phẩm, chọn màu và size, số lượng, giá.">
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
            <ProductCard name="Áo Thun Basic" price={150000} colors={["#3d5a80", "#1f1f1f", "#f4f1ea"]} badge="Mới" badgeTone="neutral" href="#commerce" />
            <ProductCard name="Quần Jean Slim" price={459000} compareAt={599000} colors={["#2b3a55", "#6b7f99"]} badge="-23%" href="#commerce" />
            <ProductCard name="Áo Sơ Mi Linen" price={389000} colors={["#f4f1ea", "#d8c3a5"]} href="#commerce" />
            <ProductCard
              name="Áo Khoác Gió"
              price={520000}
              colors={["#1f1f1f", "#7a8450", "#d8c3a5", "#3d5a80", "#9b2c2c", "#f4f1ea"]}
              soldOut
            />
          </div>

          <div className="mt-12 grid gap-10 md:grid-cols-2 md:gap-12">
            <ProductGallery
              images={GALLERY}
              index={photo}
              onIndexChange={(i) => {
                setPhoto(i);
                if (SWATCHES[i].available !== false) setVariant((v) => ({ ...v, color: SWATCHES[i].name }));
              }}
            />
            <div className="flex min-w-0 flex-col gap-6">
              <div>
                <p className="truncate text-h1">Áo Thun Basic</p>
                <div className="mt-2">
                  <Price value={120000} compareAt={150000} size="lg" />
                </div>
              </div>
              <VariantPicker
                value={variant}
                onChange={(v) => {
                  setVariant(v);
                  setPhoto(Math.max(0, SWATCHES.findIndex((c) => c.name === v.color)));
                }}
                sizeGuideHref="#commerce"
                colors={SWATCHES}
                sizes={[
                  { label: "S", stock: 5 },
                  { label: "M", stock: 2 },
                  { label: "L", stock: 0 },
                  { label: "XL", stock: 9 },
                ]}
              />
              <div className="flex flex-wrap items-center gap-3">
                <QuantityStepper value={qty} onChange={setQty} max={5} />
                <Button>Thêm vào giỏ</Button>
                <Button variant="secondary">Mua ngay</Button>
              </div>
              <div className="flex min-w-0 flex-col gap-4 rounded-md border border-line bg-surface p-6 shadow-card">
                <p className="text-label uppercase">Tóm tắt đơn hàng</p>
                <div className="flex justify-between gap-4 whitespace-nowrap">
                  <span className="text-ink-muted">Tạm tính</span>
                  <Price value={120000 * qty} size="sm" />
                </div>
                <div className="flex justify-between gap-4 whitespace-nowrap">
                  <span className="text-ink-muted">Phí giao hàng</span>
                  <Price value={30000} size="sm" />
                </div>
                <div className="flex items-baseline justify-between gap-4 whitespace-nowrap border-t border-line pt-4">
                  <span className="font-semibold">Tổng cộng</span>
                  <Price value={120000 * qty + 30000} size="lg" />
                </div>
                <Button block>
                  Đặt hàng
                </Button>
              </div>
            </div>
          </div>
        </Section>

        <Section id="payment" title="Thanh toán" note="QR SePay, đếm ngược 30 phút; khi API báo PAID thì chuyển sang khung thành công.">
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <PaymentQrCard
              orderCode="DH261208SBPRUX"
              amount={180000}
              bankName="MBBank"
              accountNumber="0123456789"
              accountName="NGUYEN VAN A"
              transferContent="DH261208SBPRUX"
              expiresAt={expiresAt}
            />
            <PaymentQrCard
              orderCode="DH261208SBPRUX"
              amount={180000}
              bankName="MBBank"
              accountNumber="0123456789"
              accountName="NGUYEN VAN A"
              transferContent="DH261208SBPRUX"
              status="PAID"
              onDone={() => undefined}
            />
          </div>
        </Section>
        <Section id="toast" title="Toast" note="Sonner, góc dưới phải, tự tắt sau 4 giây. Dùng cho thông báo thoáng qua; lỗi theo field vẫn hiện dưới Input.">
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() =>
                toast.success("Đã thêm vào giỏ hàng", {
                  description: "Áo Thun Basic · Xanh · M",
                  action: { label: "Xem giỏ", onClick: () => undefined },
                })
              }
            >
              Thành công
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.info("Miễn phí đổi trả trong 7 ngày", { description: "Áp dụng cho sản phẩm còn nguyên tem mác." })}
            >
              Thông tin
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.warning("Đã nhận 100.000₫", { description: "Vui lòng chuyển thêm 80.000₫ với cùng nội dung." })}
            >
              Cảnh báo
            </Button>
            <Button
              variant="secondary"
              onClick={() => toast.error("Quá nhiều yêu cầu", { description: "Vui lòng thử lại sau 6 giây." })}
            >
              Lỗi
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                toast.promise(new Promise((resolve) => setTimeout(resolve, 1500)), {
                  loading: "Đang đặt hàng…",
                  success: "Đặt hàng thành công",
                  error: "Đặt hàng thất bại",
                })
              }
            >
              Đang xử lý
            </Button>
          </div>
        </Section>
      </main>
    </div>
  );
}
