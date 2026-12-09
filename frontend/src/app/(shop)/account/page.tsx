import type { Metadata } from "next";
import { DemoForm } from "@/components/template/demo-form";
import { Badge, Button, Input } from "@/components/ui";
import { MOCK_USER } from "@/lib/mock";

export const metadata: Metadata = { title: "Hồ sơ" };

export default function ProfilePage() {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-md border border-line bg-surface shadow-card p-6 md:p-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-h2">Thông tin cá nhân</h2>
          <p className="text-body-sm text-ink-muted">Dùng để liên hệ khi giao hàng.</p>
        </div>
        <DemoForm className="gap-1">
          <Input label="Họ và tên" defaultValue={MOCK_USER.fullName} />
          <Input label="Số điện thoại" type="tel" defaultValue={MOCK_USER.phone} />
          <div className="flex flex-col gap-2 pb-6">
            <span className="text-label uppercase">Email</span>
            <div className="flex h-11 items-center justify-between gap-3 rounded-sm bg-surface-muted px-3">
              <span className="truncate">{MOCK_USER.email}</span>
              <Badge tone="success">Đã xác thực</Badge>
            </div>
          </div>
          <Button type="submit" className="self-start">
            Lưu thay đổi
          </Button>
        </DemoForm>
      </section>

      <section className="flex flex-col gap-5 rounded-md border border-line bg-surface shadow-card p-6 md:p-8">
        <div className="flex flex-col gap-1">
          <h2 className="text-h2">Đổi mật khẩu</h2>
          <p className="text-body-sm text-ink-muted">Bạn sẽ bị đăng xuất khỏi các thiết bị khác.</p>
        </div>
        <DemoForm className="gap-1">
          <Input label="Mật khẩu hiện tại" type="password" autoComplete="current-password" />
          <Input label="Mật khẩu mới" type="password" autoComplete="new-password" hint="Ít nhất 8 ký tự, có chữ và số" />
          <Input label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" />
          <Button type="submit" variant="secondary" className="self-start">
            Đổi mật khẩu
          </Button>
        </DemoForm>
      </section>
    </div>
  );
}
