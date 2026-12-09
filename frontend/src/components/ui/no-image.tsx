import { Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function NoImage({ className, label }: { className?: string; label?: string }) {
  return (
    <ImageIcon
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      strokeWidth={1.25}
      className={cn("size-1/4 max-w-16 text-placeholder-ink", className)}
    />
  );
}
