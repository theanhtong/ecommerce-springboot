import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "accent" | "ghost" | "danger";
type Size = "md" | "sm";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
  icon?: ReactNode;
}

const variants: Record<Variant, string> = {
  primary: "border-transparent bg-primary text-on-primary hover:enabled:bg-primary-hover",
  secondary: "bg-surface text-ink border-line-strong hover:enabled:border-ink",
  accent: "border-transparent bg-accent text-on-accent hover:enabled:bg-accent/90",
  danger: "border-transparent bg-danger text-white hover:enabled:bg-danger/90",
  ghost: "border-transparent bg-transparent text-ink hover:enabled:bg-surface-muted",
};

const sizes: Record<Size, string> = {
  md: "h-11 px-6 text-body [&_svg]:size-[18px]",
  sm: "h-9 px-4 text-body-sm [&_svg]:size-4",
};

export function linkButtonClass(variant: Variant = "secondary", size: Size = "sm", className?: string) {
  return cn(
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm border font-semibold transition-colors [&_svg]:shrink-0",
    variants[variant].replaceAll("hover:enabled:", "hover:"),
    sizes[size],
    className,
  );
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  block = false,
  icon,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-sm border font-semibold transition-colors [&_svg]:shrink-0",
        "disabled:cursor-not-allowed disabled:opacity-45",
        loading && "cursor-progress opacity-100!",
        variants[variant],
        sizes[size],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>
        {icon}
        {children}
      </span>
      {loading && (
        <span className="absolute inset-0 flex items-center justify-center">
          <LoaderCircle aria-hidden className="animate-spin" />
        </span>
      )}
    </button>
  );
}
