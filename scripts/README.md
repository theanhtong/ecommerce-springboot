# Dữ liệu mẫu cho môi trường local

Chỉ dùng cho máy dev, không chạy trên môi trường thật.

## Tài khoản test

Xem [TEST-ACCOUNTS.md](TEST-ACCOUNTS.md). Tạo lại hoặc đặt lại mật khẩu:

```powershell
Get-Content scripts/seed-test-accounts.sql -Raw | docker exec -i ecommerce-postgres psql -U ecommerce -d ecommerce
```

## Sản phẩm mẫu

14 sản phẩm thuộc 8 danh mục (13 đang bán, 1 đã ẩn), không kèm ảnh: giao diện hiện ảnh mặc định.
Thêm ảnh thật qua trang quản trị khi cần.
Có sẵn các trường hợp để thử: size hết hàng, còn ít hàng (1–3), một sản phẩm hết hàng toàn bộ (Quần Short Kaki)
và một sản phẩm ngừng bán (Áo Thun Kẻ Sọc).

Script **xoá toàn bộ danh mục, sản phẩm, tồn kho, lịch sử kho và giỏ hàng** rồi tạo lại.
Nó sẽ dừng và không đổi gì nếu đã có đơn hàng tham chiếu tới sản phẩm.

```powershell
Get-Content scripts/seed-catalog.sql -Raw | docker exec -i ecommerce-postgres psql -U ecommerce -d ecommerce
```

Sau khi seed, khởi động lại `npm run dev` của frontend để bỏ cache danh mục và danh sách sản phẩm.

Muốn sửa danh sách sản phẩm: chỉnh `scripts/seed/catalog.py`, chạy `python scripts/seed/catalog.py`
để sinh lại `seed-catalog.sql`, rồi chạy lệnh seed ở trên.
