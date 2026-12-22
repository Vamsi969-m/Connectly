import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "success";

export type ButtonSize = "sm" | "md" | "lg";

const BASE =
  "inline-flex items-center justify-center gap-2 font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 focus-visible:ring-offset-2";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-orange-600 text-white shadow-soft hover:bg-orange-700 active:bg-orange-800",
  secondary:
    "bg-orange-50 text-orange-700 hover:bg-orange-100",
  outline:
    "border border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50/60 hover:text-orange-700",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger:
    "border border-red-200 bg-white text-red-600 hover:bg-red-50",
  success:
    "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "rounded-lg px-3 py-1.5 text-xs",
  md: "rounded-xl px-4 py-2.5 text-xs",
  lg: "rounded-xl px-5 py-3 text-sm",
};

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
  className?: string;
  children?: ReactNode;
}

type ButtonAsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    to?: undefined;
  };

type ButtonAsLink = CommonProps & {
  to: string;
  "aria-label"?: string;
  onClick?: () => void;
};

type ButtonProps = ButtonAsButton | ButtonAsLink;

function buildClass({
  variant = "primary",
  size = "md",
  fullWidth,
  className = "",
}: CommonProps) {
  return [
    BASE,
    VARIANTS[variant],
    SIZES[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    loading = false,
    icon,
    fullWidth,
    className = "",
    children,
  } = props;

  const classes = buildClass({ variant, size, fullWidth, className });
  const content = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : (
        icon
      )}
      {children}
    </>
  );

  if ("to" in props && props.to) {
    return (
      <Link
        to={props.to}
        onClick={props.onClick}
        aria-label={props["aria-label"]}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  const {
    variant: _variant,
    size: _size,
    loading: _loading,
    icon: _icon,
    fullWidth: _fullWidth,
    className: _className,
    children: _children,
    ...buttonProps
  } = props as ButtonAsButton;
  void _variant;
  void _size;
  void _loading;
  void _icon;
  void _fullWidth;
  void _className;
  void _children;

  return (
    <button type="button" {...buttonProps} disabled={buttonProps.disabled || loading} className={classes}>
      {content}
    </button>
  );
}

export default Button;
