"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Shirt } from "lucide-react";
import { cn } from "@/lib/utils";
import { SafeImage } from "./safe-image";

export interface GalleryImage {
  src?: string;
  alt: string;
  tint?: string;
}

export interface ProductGalleryProps {
  images: GalleryImage[];
  index?: number;
  onIndexChange?: (index: number) => void;
  className?: string;
}

function Frame({ image, iconClass }: { image: GalleryImage; iconClass: string }) {
  const placeholder = (
    <Shirt
      aria-label={image.alt}
      strokeWidth={1}
      className={cn("text-line-strong", iconClass)}
      style={image.tint ? { fill: image.tint } : undefined}
    />
  );
  if (!image.src) return placeholder;
  return <SafeImage src={image.src} alt={image.alt} loading="eager" className="size-full object-cover" fallback={placeholder} />;
}

export function ProductGallery({ images, index: controlled, onIndexChange, className }: ProductGalleryProps) {
  const [own, setOwn] = useState(0);
  const index = controlled ?? own;
  const setIndex = (next: number) => {
    setOwn(next);
    onIndexChange?.(next);
  };
  const count = images.length;
  if (count === 0) return null;
  const active = Math.min(index, count - 1);
  const go = (step: number) => setIndex((active + step + count) % count);
  const nav =
    "absolute top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-line bg-surface/90 text-ink shadow-card opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100";

  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-3", className)}>
      <div className="group relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-surface-muted">
        <Frame image={images[active]} iconClass="size-1/2" />
        {count > 1 && (
          <>
            <button type="button" aria-label="Ảnh trước" onClick={() => go(-1)} className={cn(nav, "left-3")}>
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button type="button" aria-label="Ảnh sau" onClick={() => go(1)} className={cn(nav, "right-3")}>
              <ChevronRight aria-hidden className="size-5" />
            </button>
            <span className="absolute bottom-3 right-3 rounded-sm bg-surface/90 px-2 py-0.5 text-label tabular-nums">
              {active + 1}/{count}
            </span>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="grid grid-cols-5 gap-2" role="tablist" aria-label="Ảnh sản phẩm">
          {images.map((image, i) => (
            <button
              key={`${image.alt}-${i}`}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={image.alt}
              onClick={() => setIndex(i)}
              className={cn(
                "flex aspect-square cursor-pointer items-center justify-center overflow-hidden border bg-surface-muted",
                i === active ? "border-primary" : "border-transparent hover:border-line-strong",
              )}
            >
              <Frame image={image} iconClass="size-3/5" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
