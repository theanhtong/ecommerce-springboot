import { cn } from "@/lib/utils";
import { NoImage } from "./no-image";
import { SafeImage } from "./safe-image";

export function Thumb({ src, alt, className }: { src: string | null | undefined; alt: string; className?: string }) {
  const placeholder = (
    <div className="flex size-full items-center justify-center">
      <NoImage className="size-1/3" />
    </div>
  );
  return (
    <div className={cn("aspect-[3/4] shrink-0 overflow-hidden rounded-[3px] border border-line bg-placeholder", className)}>
      {src ? <SafeImage src={src} alt={alt} className="size-full object-cover" fallback={placeholder} /> : placeholder}
    </div>
  );
}
