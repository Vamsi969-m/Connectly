import {
  useId,
  type ComponentPropsWithRef,
  type ReactNode,
} from "react";

const FIELD_BASE =
  "block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400";

const FIELD_OK = "border-slate-200 focus:border-orange-500 focus:ring-orange-500/15";

const FIELD_ERROR = "border-red-300 focus:border-red-500 focus:ring-red-500/15";

function fieldClass(invalid?: boolean, extra = "") {
  return [FIELD_BASE, invalid ? FIELD_ERROR : FIELD_OK, extra]
    .filter(Boolean)
    .join(" ");
}

interface FieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  className = "",
  children,
}: FieldProps) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-xs font-bold text-slate-700"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-orange-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className={label ? "mt-1.5" : ""}>{children}</div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

interface InputProps extends ComponentPropsWithRef<"input"> {
  invalid?: boolean;
  leadingIcon?: ReactNode;
  trailing?: ReactNode;
  inputClassName?: string;
}

export function Input({
  invalid,
  leadingIcon,
  trailing,
  inputClassName = "",
  className = "",
  id,
  ...props
}: InputProps) {
  const autoId = useId();
  const input = (
    <input
      id={id || autoId}
      {...props}
      aria-invalid={invalid || undefined}
      className={fieldClass(
        invalid,
        `${leadingIcon ? "pl-10" : ""} ${trailing ? "pr-10" : ""} ${inputClassName}`
      )}
    />
  );

  if (!leadingIcon && !trailing) {
    return className ? <div className={className}>{input}</div> : input;
  }

  return (
    <div className={`relative ${className}`}>
      {leadingIcon && (
        <span
          className="pointer-events-none absolute left-3.5 top-1/2 flex -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        >
          {leadingIcon}
        </span>
      )}
      {input}
      {trailing && (
        <span className="absolute right-2 top-1/2 flex -translate-y-1/2">
          {trailing}
        </span>
      )}
    </div>
  );
}

interface TextareaProps extends ComponentPropsWithRef<"textarea"> {
  invalid?: boolean;
  textareaClassName?: string;
}

export function Textarea({
  invalid,
  textareaClassName = "",
  className = "",
  id,
  ...props
}: TextareaProps) {
  const autoId = useId();
  return (
    <textarea
      id={id || autoId}
      {...props}
      aria-invalid={invalid || undefined}
      className={
        fieldClass(invalid, textareaClassName) + (className ? ` ${className}` : "")
      }
    />
  );
}

interface SelectProps extends ComponentPropsWithRef<"select"> {
  invalid?: boolean;
  selectClassName?: string;
}

export function Select({
  invalid,
  selectClassName = "",
  className = "",
  id,
  children,
  ...props
}: SelectProps) {
  const autoId = useId();
  return (
    <select
      id={id || autoId}
      {...props}
      aria-invalid={invalid || undefined}
      className={
        fieldClass(invalid, `appearance-none pr-9 ${selectClassName}`) +
        (className ? ` ${className}` : "")
      }
    >
      {children}
    </select>
  );
}

export default Input;
