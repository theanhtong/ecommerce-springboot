# Tài khoản test (chỉ dùng cho môi trường local)

Tạo bởi dữ liệu mẫu `seed-demo.sql` (xem [README.md](README.md)).

| Email | Mật khẩu | Vai trò | Trạng thái |
|---|---|---|---|
| `admin@test.local` | `Admin@12345` | ADMIN | Đã xác thực |
| `quanly@test.local` | `Admin@12345` | ADMIN | Đã xác thực |
| `khach@test.local` | `Khach@12345` | CUSTOMER | Đã xác thực, có số điện thoại |
| `khach2@test.local` | `Khach@12345` | CUSTOMER | Đã xác thực |
| `chuaxacthuc@test.local` | `Khach@12345` | CUSTOMER | Chưa xác thực email (đăng nhập bị chặn) |
| `khoa@test.local` | `Khach@12345` | CUSTOMER | Bị khoá |
| `khach03@test.local` … `khach30@test.local` | `Khach@12345` | CUSTOMER | Phần lớn đã xác thực, vài tài khoản chưa xác thực, `khach17` bị khoá |

Chỉ tạo lại hoặc đặt lại mật khẩu `admin@test.local`, `khach@test.local`, `khach2@test.local` mà không xoá dữ liệu khác:

```powershell
Get-Content scripts/seed-test-accounts.sql -Raw | docker exec -i ecommerce-postgres psql -U ecommerce -d ecommerce
```

Không dùng các mật khẩu này ở môi trường thật.
