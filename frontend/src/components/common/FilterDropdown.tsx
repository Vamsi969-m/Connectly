import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterDropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  label?: string;
  ariaLabel: string;
  icon?: ReactNode;
  className?: string;
  id?: string;
}

function FilterDropdown({
  value,
  onChange,
  options,
  label,
  ariaLabel,
  icon,
  className = "",
  id,
}: FilterDropdownProps) {
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      {label && (
        <span className="sr-only">{label}</span>
      )}
      {icon && (
        <span className="pointer-events-none absolute left-3 flex text-slate-400">
          {icon}
        </span>
      )}
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={ariaLabel}
        className={`h-10 appearance-none rounded-xl border border-slate-200 bg-white pr-9 text-xs font-semibold text-slate-700 transition hover:border-orange-200 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 ${
          icon ? "pl-9" : "pl-3.5"
        }`}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 h-3.5 w-3.5 text-slate-400"
        aria-hidden="true"
      />
    </label>
  );
}

export default FilterDropdown;
