"use client";

import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Star, X } from "lucide-react";
import { toast } from "@/components/ui";
import { SafeImage } from "@/components/ui/safe-image";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/messages";
import { cn } from "@/lib/utils";

const MAX = 10;

export function ImagePicker({ value, onChange, className }: { value: string[]; onChange: (urls: string[]) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const room = MAX - value.length;
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) toast.warning(`Chỉ thêm được ${room} ảnh nữa (tối đa ${MAX}).`);
    if (picked.length === 0) return;
    const form = new FormData();
    for (const f of picked) form.append("files", f);
    setUploading(true);
    try {
      const res = await api<{ urls: string[] }>("/admin/uploads/images", { method: "POST", body: form });
      onChange([...value, ...res.urls]);
    } catch (err) {
      toast.error("Tải ảnh thất bại", { description: errorMessage(err) });
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {value.map((url, i) => (
        <div key={url} className="group relative aspect-[3/4] w-16 overflow-hidden rounded-sm border border-line bg-placeholder">
          <SafeImage src={url} alt={`Ảnh ${i + 1}`} className="size-full object-cover" fallback={<span className="flex size-full items-center justify-center text-[10px] text-danger">Lỗi ảnh</span>} />
          {i === 0 && <span className="absolute inset-x-0 bottom-0 bg-ink/70 text-center text-[10px] text-white">Ảnh chính</span>}
          <div className="absolute inset-0 hidden items-start justify-between bg-ink/30 p-1 group-hover:flex">
            {i > 0 ? (
              <button type="button" title="Đặt làm ảnh chính" aria-label="Đặt làm ảnh chính" onClick={() => onChange([url, ...value.filter((u) => u !== url)])} className="flex size-5 cursor-pointer items-center justify-center rounded-full bg-surface text-ink">
                <Star className="size-3" />
              </button>
            ) : (
              <span />
            )}
            <button type="button" title="Bỏ ảnh" aria-label="Bỏ ảnh" onClick={() => onChange(value.filter((u) => u !== url))} className="flex size-5 cursor-pointer items-center justify-center rounded-full bg-surface text-danger">
              <X className="size-3" />
            </button>
          </div>
        </div>
      ))}
      {value.length < MAX && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          className="flex aspect-[3/4] w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-line-strong text-[11px] text-ink-muted hover:border-ink hover:text-ink disabled:cursor-wait"
        >
          {uploading ? <LoaderCircle className="size-5 animate-spin" /> : <ImagePlus className="size-5" />}
          {uploading ? "Đang tải" : "Thêm ảnh"}
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
    </div>
  );
}
