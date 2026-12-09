"use client";

import { useState, type FormEvent } from "react";
import { Button, Input, toast } from "@/components/ui";
import { PHONE_RE } from "@/lib/api/auth";
import { api, updateSessionUser } from "@/lib/api/client";
import { errorMessage, fieldErrors } from "@/lib/api/messages";
import type { User } from "@/lib/api/types";
import { useAuth } from "@/providers/auth-provider";

const section = "flex flex-col gap-5 rounded-md border border-line bg-surface p-6 shadow-card md:p-8";

export function ProfileForms() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <ProfileForm user={user} />
      <PasswordForm />
    </div>
  );
}

function ProfileForm({ user }: { user: User }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const fullName = String(f.get("fullName") ?? "").trim();
    const phone = String(f.get("phone") ?? "").replace(/\s/g, "");
    const local: Record<string, string> = {};
    if (!fullName) local.fullName = "Vui lòng nhập họ tên.";
    if (phone && !PHONE_RE.test(phone)) local.phone = "Số điện thoại không hợp lệ.";
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    try {
      const updated = await api<User>("/users/me", { method: "PUT", body: { fullName, phone: phone || null } });
      updateSessionUser(updated);
      toast.success("Đã lưu thông tin");
    } catch (err) {
      const fields = fieldErrors(err);
      setErrors(fields);
      if (!Object.keys(fields).length) toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={section}>
      <div className="flex flex-col gap-1">
        <h2 className="text-h2">Thông tin cá nhân</h2>
        <p className="text-body-sm text-ink-muted">Dùng để liên hệ khi giao hàng.</p>
      </div>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-1">
        <Input name="fullName" label="Họ và tên" defaultValue={user.fullName} maxLength={100} error={errors.fullName} />
        <Input name="phone" label="Số điện thoại" type="tel" defaultValue={user.phone ?? ""} placeholder="0912345678" error={errors.phone} />
        <div className="flex flex-col gap-1 pb-6">
          <span className="text-label uppercase">Email</span>
          <span className="truncate">{user.email}</span>
          {!user.emailVerified && <span className="text-body-sm text-warning">Chưa xác thực</span>}
        </div>
        <Button type="submit" loading={saving} className="self-start">
          Lưu thay đổi
        </Button>
      </form>
    </section>
  );
}

function PasswordForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const currentPassword = String(f.get("currentPassword") ?? "");
    const newPassword = String(f.get("newPassword") ?? "");
    const confirm = String(f.get("confirm") ?? "");
    const local: Record<string, string> = {};
    if (!currentPassword) local.currentPassword = "Vui lòng nhập mật khẩu hiện tại.";
    if (newPassword.length < 8 || newPassword.length > 72) local.newPassword = "Mật khẩu cần từ 8 đến 72 ký tự.";
    else if (newPassword === currentPassword) local.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại.";
    if (confirm !== newPassword) local.confirm = "Mật khẩu nhập lại không khớp.";
    setErrors(local);
    if (Object.keys(local).length) return;
    setSaving(true);
    try {
      const res = await api<{ signedOutSessions: number }>("/users/me/password", { method: "POST", body: { currentPassword, newPassword } });
      form.reset();
      toast.success("Đã đổi mật khẩu", {
        description: res.signedOutSessions > 0 ? `Đã đăng xuất ${res.signedOutSessions} thiết bị khác.` : undefined,
      });
    } catch (err) {
      const fields = fieldErrors(err);
      const msg = errorMessage(err);
      if (msg === "Mật khẩu hiện tại không đúng.") fields.currentPassword = msg;
      setErrors(fields);
      if (!Object.keys(fields).length) toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={section}>
      <div className="flex flex-col gap-1">
        <h2 className="text-h2">Đổi mật khẩu</h2>
        <p className="text-body-sm text-ink-muted">Các thiết bị khác sẽ bị đăng xuất.</p>
      </div>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-1">
        <Input name="currentPassword" label="Mật khẩu hiện tại" type="password" autoComplete="current-password" error={errors.currentPassword} />
        <Input name="newPassword" label="Mật khẩu mới" type="password" autoComplete="new-password" hint="Từ 8 đến 72 ký tự" maxLength={72} error={errors.newPassword} />
        <Input name="confirm" label="Nhập lại mật khẩu mới" type="password" autoComplete="new-password" maxLength={72} error={errors.confirm} />
        <Button type="submit" variant="secondary" loading={saving} className="self-start">
          Đổi mật khẩu
        </Button>
      </form>
    </section>
  );
}
