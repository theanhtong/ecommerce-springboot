import { cn, formatVnd } from "@/lib/utils";

export interface PriceProps {
  value: number;
  compareAt?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "text-[15px] leading-[22px]",
  md: "text-price",
  lg: "text-2xl leading-8",
};

export function Price({ value, compareAt, size = "md", className }: PriceProps) {
  const onSale = compareAt !== undefined && compareAt > value;
  const percentOff = onSale ? Math.round((1 - value / compareAt) * 100) : 0;
  return (
    <span className={cn("inline-flex min-w-0 items-baseline gap-2 whitespace-nowrap tabular-nums", className)}>
      <span className={cn("font-semibold", sizes[size], onSale && "text-accent")}>{formatVnd(value)}</span>
      {onSale && (
        <>
          <s className="truncate text-body-sm text-ink-muted">{formatVnd(compareAt)}</s>
          <span className="text-label text-accent">-{percentOff}%</span>
        </>
      )}
    </span>
  );
}
