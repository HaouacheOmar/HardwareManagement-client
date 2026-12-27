import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/format";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  block?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      block = false,
      icon,
      className,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "btn",
          `btn--${variant}`,
          size !== "md" && `btn--${size}`,
          block && "btn--block",
          className,
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? (
          <span className="btn__spinner" aria-hidden />
        ) : icon ? (
          <span className="btn__icon" aria-hidden>
            {icon}
          </span>
        ) : null}
        {children}
      </button>
    );
  },
);
