interface AvatarProps {
  name?: string;
  src?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  online?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps["size"]>, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-12 w-12 text-base",
  xl: "h-20 w-20 text-2xl",
};

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function Avatar({ name, src, size = "md", className = "", online }: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size];
  const dotSize = size === "sm" ? "h-2 w-2" : size === "xl" ? "h-4 w-4" : "h-2.5 w-2.5";

  const inner =
    src && src.trim() ? (
      <img
        src={src}
        alt={name || "User avatar"}
        className={`${sizeClass} shrink-0 rounded-full border-2 border-white object-cover shadow-sm ${className}`}
      />
    ) : (
      <div
        aria-label={name || "User avatar"}
        role="img"
        className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border-2 border-white bg-orange-50 font-bold text-orange-700 shadow-sm ${className}`}
      >
        {getInitials(name)}
      </div>
    );

  if (typeof online !== "boolean") return inner;

  return (
    <span className="relative inline-flex shrink-0">
      {inner}
      <span
        className={`absolute bottom-0 right-0 ${dotSize} rounded-full border-2 border-white ${
          online ? "bg-emerald-500" : "bg-slate-300"
        }`}
        aria-label={online ? "Online" : "Offline"}
        role="img"
      />
    </span>
  );
}

export default Avatar;
