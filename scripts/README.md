# Dữ liệu mẫu cho môi trường local

Chỉ dùng cho máy dev, không chạy trên môi trường thật.

## Bộ dữ liệu đầy đủ (khuyên dùng)

`seed-demo.sql` **xoá toàn bộ dữ liệu** (trừ lịch sử migration) rồi tạo lại:

- 8 danh mục, 24 sản phẩm (1 ngừng bán, 1 hết hàng toàn bộ, 1 sản phẩm giá 2.000–5.000₫ để thử chuyển khoản thật), 178 phân loại.
- Ảnh thật từ Unsplash cho phần lớn phân loại, một số phân loại cố ý không có ảnh. Nguồn ảnh: [seed/IMAGE-SOURCES.md](seed/IMAGE-SOURCES.md).
- 2 admin và 32 khách với nhiều trạng thái (xem [TEST-ACCOUNTS.md](TEST-ACCOUNTS.md)), địa chỉ, giỏ hàng.
- ~210 đơn trải trong 90 ngày với đủ trạng thái, giao dịch SePay (khớp, chưa khớp, chuyển dư) và lịch sử kho.

Ngày tháng tính theo lúc chạy script, nên chạy lại script trước khi nạp để biểu đồ luôn có dữ liệu gần đây:

```powershell
python scripts/seed/demo.py
Get-Content scripts/seed-demo.sql -Raw | docker exec -i ecommerce-postgres psql -U ecommerce -d ecommerce
```

Script tải ảnh vào `uploads/images/seed/` (chỉ tải ảnh chưa có). Nạp xong, khởi động lại `npm run dev` của frontend
để bỏ bộ nhớ đệm danh mục và sản phẩm. Mọi phiên đăng nhập cũ bị xoá, cần đăng nhập lại.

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
