# Tài khoản test (chỉ dùng cho môi trường local)

| Email | Mật khẩu | Vai trò | Trạng thái |
|---|---|---|---|
| `admin@test.local` | `Admin@12345` | ADMIN | Đã xác thực |
| `khach@test.local` | `Khach@12345` | CUSTOMER | Đã xác thực, có số điện thoại |
| `khach2@test.local` | `Khach@12345` | CUSTOMER | Chưa xác thực email |
| `khoa@test.local` | `Khach@12345` | CUSTOMER | Bị khoá (đăng nhập sẽ báo lỗi) |

Admin gốc `ADMIN_EMAIL` (mặc định `admin@ecommerce.local`) được backend tự tạo khi khởi động, mật khẩu là `ADMIN_PASSWORD` trong `.env`.

Xem thêm dữ liệu sản phẩm mẫu trong [README.md](README.md).

Tạo lại hoặc đặt lại mật khẩu về giá trị trên (chạy lại bao nhiêu lần cũng được):

```powershell
Get-Content scripts/seed-test-accounts.sql -Raw | docker exec -i ecommerce-postgres psql -U ecommerce -d ecommerce
```

Không dùng các mật khẩu này ở môi trường thật.
