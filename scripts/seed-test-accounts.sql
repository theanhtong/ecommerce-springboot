INSERT INTO users (email, password_hash, full_name, phone, role, email_verified_at, locked_at)
VALUES
    ('admin@test.local',  '{bcrypt}$2a$10$nj.PTIKj5sNe.3mYyq.PgOzCSsD53dqJCA6SWozquKl.Pxg09arxe', 'Quản trị viên', NULL,         'ADMIN',    now(), NULL),
    ('khach@test.local',  '{bcrypt}$2a$10$je/7Y5WT/4jD0k/mVspcYefVxPeC6OkeX5SSaelsGJDKE.IrJ3zLW', 'Nguyễn Văn A',  '0912345678', 'CUSTOMER', now(), NULL),
    ('khach2@test.local', '{bcrypt}$2a$10$je/7Y5WT/4jD0k/mVspcYefVxPeC6OkeX5SSaelsGJDKE.IrJ3zLW', 'Trần Thị B',    '0987654321', 'CUSTOMER', NULL,  NULL),
    ('khoa@test.local',   '{bcrypt}$2a$10$je/7Y5WT/4jD0k/mVspcYefVxPeC6OkeX5SSaelsGJDKE.IrJ3zLW', 'Lê Văn C',      NULL,         'CUSTOMER', now(), now())
ON CONFLICT (email) DO UPDATE SET
    password_hash     = EXCLUDED.password_hash,
    full_name         = EXCLUDED.full_name,
    phone             = EXCLUDED.phone,
    role              = EXCLUDED.role,
    email_verified_at = EXCLUDED.email_verified_at,
    locked_at         = EXCLUDED.locked_at,
    updated_at        = now();
