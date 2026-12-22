import { Users } from "lucide-react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  onDark?: boolean;
}

function BrandLogo({ size = "md", onDark = false }: BrandLogoProps) {
  const iconBox =
    size === "lg"
      ? "h-11 w-11"
      : size === "sm"
        ? "h-8 w-8"
        : "h-10 w-10";

  const iconSize =
    size === "lg" ? "h-5 w-5" : size === "sm" ? "h-4 w-4" : "h-[18px] w-[18px]";

  const textSize =
    size === "lg" ? "text-[22px]" : size === "sm" ? "text-[17px]" : "text-xl";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={`brand-gradient flex shrink-0 items-center justify-center rounded-xl text-white shadow-[0_8px_18px_-8px_rgba(255,107,0,0.8)] ${iconBox}`}
      >
        <Users className={iconSize} strokeWidth={2.4} aria-hidden="true" />
      </span>
      <span
        className={`font-extrabold tracking-[-0.03em] ${
          onDark ? "text-white" : "text-slate-900"
        } ${textSize}`}
      >
        Connectly
      </span>
    </span>
  );
}

export default BrandLogo;
