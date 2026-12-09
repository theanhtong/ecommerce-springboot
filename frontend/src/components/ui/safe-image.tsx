"use client";

import { useState, type ReactNode } from "react";

export interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
  fallback: ReactNode;
}

export function SafeImage({ src, alt, className, loading = "lazy", fallback }: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src) return <>{fallback}</>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading={loading} className={className} onError={() => setFailedSrc(src)} />
  );
}
