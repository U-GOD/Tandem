import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "quiet" | "light";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink text-cream border border-ink hover:bg-ink-2 disabled:bg-muted disabled:border-muted",
  secondary:
    "bg-transparent text-ink border border-line-strong hover:border-ink hover:bg-paper-2 disabled:text-muted",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-sand-2 disabled:text-muted",
  danger:
    "bg-transparent text-terracotta border border-terracotta hover:bg-terracotta hover:text-cream disabled:text-muted disabled:border-line",
  quiet:
    "bg-sand-2 text-ink border border-transparent hover:bg-sand disabled:text-muted",
  light:
    "bg-cream text-ink border border-cream hover:bg-paper-2 disabled:bg-sand disabled:text-muted",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[12px]",
  md: "h-10 px-4 text-[13px]",
  lg: "h-12 px-6 text-[14px]",
};

export function buttonClasses(
  variant: Variant = "primary",
  size: Size = "md",
  className?: string,
) {
  return clsx(
    "inline-flex items-center justify-center gap-2 rounded-sm font-medium tracking-[-0.01em] transition-colors duration-150 focus-ring disabled:cursor-not-allowed",
    variants[variant],
    sizes[size],
    className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  loading,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClasses(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}
