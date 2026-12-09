import { Shirt } from "lucide-react";
import { colorHex } from "@/lib/colors";
import { cn } from "@/lib/utils";

export function LineThumb({ color, className }: { color: string; className?: string }) {
  return (
    <div className={cn("flex aspect-[3/4] shrink-0 items-center justify-center bg-surface-muted", className)}>
      <Shirt aria-hidden strokeWidth={1} className="size-3/5 text-line-strong" style={{ fill: colorHex(color) }} />
    </div>
  );
}
