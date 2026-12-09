"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button, Price, ProductGallery, QuantityStepper, VariantPicker, toast, type VariantValue } from "@/components/ui";
import { useAddToCart } from "@/hooks/use-cart";
import { errorMessage } from "@/lib/api/messages";
import { isApiError } from "@/lib/api/errors";
import type { ItemDetail } from "@/lib/api/types";
import { colorHex, sortSizes } from "@/lib/colors";
import { useAuth } from "@/providers/auth-provider";

export function ProductDetail({ item, genderLabel }: { item: ItemDetail; genderLabel: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, user } = useAuth();
  const addToCart = useAddToCart();

  const firstAvailable = item.models.find((m) => m.inStock) ?? item.models[0];
  const [value, setValue] = useState<VariantValue>({ color: firstAvailable?.color, size: undefined });
  const [qty, setQty] = useState(1);
  const [photo, setPhoto] = useState(0);

  const colorInStock = (color: string) => item.models.some((m) => m.color === color && m.inStock);
  const model = item.models.find((m) => m.color === value.color && m.size === value.size);

  const images = useMemo(() => {
    const ofColor = item.models.find((m) => m.color === value.color && m.images.length > 0)?.images ?? [];
    const src = ofColor.length > 0 ? ofColor : item.thumbnailUrl ? [item.thumbnailUrl] : [];
    return src.length > 0
      ? src.map((url, i) => ({
          src: url,
          alt: `${item.name}, ${value.color ?? ""} ${i + 1}`,
        }))
      : [{ alt: `${item.name}, ${value.color ?? ""}` }];
  }, [item, value.color]);

  const sizes = sortSizes(item.sizes).map((size) => {
    const m = item.models.find((x) => x.color === value.color && x.size === size);
    return { label: size, stock: m ? m.availableQuantity : 0 };
  });

  const maxQty = Math.max(1, Math.min(model?.availableQuantity ?? 1, 99));

  const isAdmin = status === "authenticated" && user?.role === "ADMIN";

  const onAdd = () => {
    if (!model) {
      toast.warning("Vui lòng chọn kích thước");
      return;
    }
    if (status !== "authenticated") {
      toast("Đăng nhập để thêm vào giỏ hàng", {
        action: { label: "Đăng nhập", onClick: () => router.push(`/login?next=${encodeURIComponent(pathname)}`) },
      });
      return;
    }
    if (user?.role !== "CUSTOMER") {
      toast.error("Tài khoản quản trị không dùng được giỏ hàng");
      return;
    }
    addToCart.mutate(
      { modelId: model.id, quantity: qty },
      {
        onSuccess: () =>
          toast.success("Đã thêm vào giỏ hàng", {
            description: `${item.name} · ${model.color} · ${model.size} · SL ${qty}`,
            action: { label: "Xem giỏ", onClick: () => router.push("/cart") },
          }),
        onError: (error) => {
          if (isApiError(error) && error.status === 429) return;
          toast.error("Không thêm được vào giỏ", {
            description: errorMessage(error),
          });
        },
      },
    );
  };

  return (
    <div className="grid gap-10 md:grid-cols-2 md:gap-12">
      <ProductGallery key={value.color} images={images} index={photo} onIndexChange={setPhoto} />

      <div className="flex min-w-0 flex-col gap-6 md:sticky md:top-24 md:self-start">
        <div className="flex flex-col gap-2">
          <p className="text-label uppercase text-ink-muted">
            {[item.category?.name, genderLabel].filter(Boolean).join(" · ")}
          </p>
          <h1 className="text-h1">{item.name}</h1>
          <Price value={model?.price ?? item.minPrice} size="lg" />
        </div>

        {item.inStock ? (
          <>
            <VariantPicker
              value={value}
              onChange={(v) => {
                const colorChanged = v.color !== value.color;
                setValue(colorChanged ? { color: v.color, size: undefined } : v);
                setQty(1);
                if (colorChanged) setPhoto(0);
              }}
              colors={item.colors.map((name) => ({ name, hex: colorHex(name, item.colorHexes?.[name]), available: colorInStock(name) }))}
              sizes={sizes}
            />
            <div className="flex flex-wrap items-center gap-3">
              <QuantityStepper value={qty} onChange={setQty} max={maxQty} disabled={!model || isAdmin} />
              <Button className="min-w-48 flex-1 sm:flex-none" loading={addToCart.isPending} onClick={onAdd} disabled={isAdmin}>
                Thêm vào giỏ
              </Button>
            </div>
            {isAdmin && <p className="text-body-sm text-ink-muted">Tài khoản quản trị không thể đặt hàng. Đăng nhập bằng tài khoản khách để mua.</p>}
          </>
        ) : (
          <p className="rounded-md border border-line px-4 py-3 text-body-sm text-ink-muted">
            Sản phẩm tạm hết hàng ở mọi màu và kích thước.
          </p>
        )}

        {item.description && (
          <div className="flex flex-col gap-2 border-t border-line pt-6">
            <p className="text-label uppercase">Mô tả</p>
            <p className="whitespace-pre-line text-ink-muted">{item.description}</p>
          </div>
        )}
        <div className="flex flex-col gap-1 border-t border-line pt-6 text-body-sm text-ink-muted">
          <p>Đổi trả miễn phí trong 7 ngày nếu còn nguyên tem mác.</p>
          <p>Thanh toán khi nhận hàng (COD) hoặc chuyển khoản qua mã QR.</p>
        </div>
      </div>
    </div>
  );
}
