# Triển khai lên VPS

Toàn bộ shop chạy bằng Docker Compose trên một VPS: Postgres, backend (Spring Boot), frontend (Next.js), Caddy (HTTPS tự động) và một container backup.

```
Internet ──443──> Caddy ──/api, /uploads──> backend:8080 ──> postgres
                        └──còn lại─────────> frontend:3000
```

Chỉ Caddy mở cổng ra ngoài (80, 443). Backend, frontend và Postgres chỉ nói chuyện với nhau trong mạng Docker.

## Cần chuẩn bị

- VPS Ubuntu 22.04/24.04, tối thiểu 2 GB RAM (4 GB nếu build image ngay trên VPS).
- Một tên miền, bản ghi `A` trỏ về IP của VPS (ví dụ `shop.example.com`).
- Docker Engine và Docker Compose plugin: <https://docs.docker.com/engine/install/ubuntu/>.
- Tường lửa mở cổng 22, 80, 443.

## Lần đầu

```bash
git clone <repo> /opt/shop && cd /opt/shop
cp .env.example .env
nano .env
```

Trong `.env` phải đổi:

| Biến | Giá trị |
|---|---|
| `DOMAIN` | tên miền, ví dụ `shop.example.com` |
| `POSTGRES_PASSWORD` | mật khẩu mạnh, `openssl rand -base64 24` |
| `JWT_SECRET` | chuỗi ngẫu nhiên dài, `openssl rand -base64 48` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | tài khoản admin đầu tiên |
| `SEPAY_*` | tài khoản ngân hàng và API key webhook SePay |
| `MAIL_*` | SMTP gửi mail (Resend: phải xác thực tên miền gửi) |
| `SHIPPING_FEE` | phí ship |

Không cần đặt `COOKIE_SECURE`, `CORS_ALLOWED_ORIGINS`, `FRONTEND_URL`, `API_DOCS_ENABLED`, `RATE_LIMIT_CLIENT_IP_HEADER`: `compose.prod.yml` tự đặt theo `DOMAIN`.

Chạy:

```bash
docker compose -f compose.prod.yml up -d --build
docker compose -f compose.prod.yml ps
```

Mở `https://<DOMAIN>`. Lần đầu Caddy mất khoảng nửa phút để lấy chứng chỉ.

Cuối cùng, trong trang quản lý SePay đặt URL webhook là `https://<DOMAIN>/api/payments/sepay/webhook`.

## Cập nhật phiên bản mới

```bash
cd /opt/shop
git pull
docker compose -f compose.prod.yml up -d --build
```

Migration database (Flyway) tự chạy khi backend khởi động.

## Xem log

```bash
docker compose -f compose.prod.yml logs -f backend
docker compose -f compose.prod.yml logs --tail 100 caddy
```

## Backup

Container `backup` chạy mỗi `BACKUP_INTERVAL_HOURS` giờ (mặc định 24), ghi vào thư mục `backups/` trên VPS:

- `db-<thời gian>.dump`: database, định dạng `pg_dump --format=custom`.
- `uploads-<thời gian>.tar.gz`: toàn bộ ảnh sản phẩm.

Bản cũ hơn `BACKUP_KEEP_DAYS` ngày (mặc định 14) tự bị xoá. Backup nằm trên cùng VPS, nên hãy chép định kỳ sang nơi khác, ví dụ:

```bash
rsync -a user@vps:/opt/shop/backups/ ./shop-backups/
```

### Khôi phục

Database:

```bash
docker compose -f compose.prod.yml stop backend
docker compose -f compose.prod.yml exec -T postgres \
  sh -c 'pg_restore --clean --if-exists -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backups/db-<thời gian>.dump
docker compose -f compose.prod.yml start backend
```

Ảnh:

```bash
docker compose -f compose.prod.yml run --rm -v "$PWD/backups:/backups" --entrypoint sh backend \
  -c 'tar -xzf /backups/uploads-<thời gian>.tar.gz -C /app/uploads'
```

## Kiểm tra sức khoẻ

Backend có `GET /actuator/health` (cùng `/liveness`, `/readiness`). Endpoint này chỉ dùng trong mạng Docker, Caddy không mở nó ra ngoài.

- Frontend chỉ khởi động khi backend đã báo khoẻ, backend chỉ khởi động khi Postgres sẵn sàng.
- `docker compose -f compose.prod.yml ps` hiện `healthy` hoặc `unhealthy` cho từng container.
- Container nào bị tắt (lỗi, hết bộ nhớ, VPS khởi động lại) sẽ tự chạy lại nhờ `restart: unless-stopped`. Docker không tự khởi động lại container chỉ vì nó báo `unhealthy`.
