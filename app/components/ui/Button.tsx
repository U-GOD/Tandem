import clsx from "clsx";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "oxide" | "secondary" | "ghost" | "link" | "light" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-ink text-cream border border-ink hover:bg-ink-2 disabled:bg-muted disabled:border-muted",
  oxide:
    "bg-oxide text-cream border border-oxide hover:bg-oxide-ink disabled:bg-muted disabled:border-muted",
  secondary:
    "bg-transparent text-ink border border-line-strong hover:border-ink hover:bg-paper-2 disabled:text-muted disabled:border-line",
  ghost:
    "bg-transparent text-ink border border-transparent hover:bg-sand-2 disabled:text-muted",
  link:
    "bg-transparent text-ink border border-transparent underline decoration-line-strong underline-offset-4 hover:decoration-ink disabled:text-muted",
  light:
    "bg-cream text-ink border border-cream hover:bg-paper-2 disabled:bg-sand disabled:text-muted",
  danger:
    "bg-transparent text-oxide-ink border border-oxide/40 hover:border-oxide hover:bg-oxide-soft disabled:text-muted disabled:border-line",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-2.5 text-[11px]",
  md: "h-9 px-3.5 text-[12px]",
  lg: "h-11 px-5 text-[13px]",
};

export function buttonClasses(
  variant: Variant = "primary",
  size: Size = "md",
  className?: string,
) {
  return clsx(
    "inline-flex items-center justify-center gap-2 rounded-xs font-medium tracking-[-0.005em] transition-colors duration-140 focus-ring disabled:cursor-not-allowed",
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
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <span className="inline-block h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
      ) : null}
      {children}
    </button>
  );
}
