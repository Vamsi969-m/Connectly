import type { HTMLAttributes, ReactNode } from "react";

export type CardVariant = "default" | "elevated" | "dark" | "outline";

const VARIANTS: Record<CardVariant, string> = {
  default:
    "border border-slate-200 bg-white shadow-card",
  elevated:
    "border border-orange-100 bg-white shadow-pop",
  dark:
    "border border-white/10 bg-[#151515] text-white",
  outline:
    "border border-slate-200 bg-transparent",
};

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: "none" | "sm" | "md" | "lg";
  interactive?: boolean;
  children?: ReactNode;
}

const PADDING = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

function Card({
  variant = "default",
  padding = "md",
  interactive = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      {...rest}
      className={[
        "rounded-2xl",
        VARIANTS[variant],
        PADDING[padding],
        interactive
          ? "transition duration-200 hover:-translate-y-0.5 hover:border-orange-200"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}

export default Card;
