import Link from "next/link";
import { Shirt } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge, type Tone } from "./badge";
import { Price } from "./price";
import { SafeImage } from "./safe-image";

export interface ProductCardProps {
  name: string;
  price: number;
  compareAt?: number;
  image?: string;
  colors?: string[];
  badge?: string;
  badgeTone?: Tone;
  soldOut?: boolean;
  href?: string;
  className?: string;
}

export function ProductCard({
  name,
  price,
  compareAt,
  image,
  colors = [],
  badge,
  badgeTone = "accent",
  soldOut,
  href,
  className,
}: ProductCardProps) {
  const body = (
    <>
      <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-surface-muted">
        {image ? (
          <SafeImage
            src={image}
            alt={name}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            fallback={<Shirt aria-hidden strokeWidth={1} className="size-1/2 text-line-strong" />}
          />
        ) : (
          <Shirt aria-hidden strokeWidth={1} className="size-1/2 text-line-strong" />
        )}
        {(badge || soldOut) && (
          <span className="absolute left-2 top-2 flex gap-1">
            {soldOut && <Badge className="bg-surface">Hết hàng</Badge>}
            {badge && (
              <Badge tone={badgeTone} className={badgeTone === "neutral" ? "bg-surface" : undefined}>
                {badge}
              </Badge>
            )}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex h-3 items-center gap-1.5" aria-label={`${colors.length} màu`}>
          {colors.slice(0, 5).map((hex) => (
            <span
              key={hex}
              className="size-3 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgba(128,128,128,0.45)]"
              style={{ background: hex }}
            />
          ))}
          {colors.length > 5 && <span className="text-label leading-3 text-ink-muted">+{colors.length - 5}</span>}
        </div>
        <p className={cn("truncate text-[15px] leading-[22px]", soldOut && "text-ink-muted")} title={name}>
          {name}
        </p>
        <Price value={price} compareAt={compareAt} size="sm" className={soldOut ? "text-ink-muted" : undefined} />
      </div>
    </>
  );

  const classes = cn("group flex w-full min-w-0 flex-col gap-3 text-ink", className);
  return href ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
