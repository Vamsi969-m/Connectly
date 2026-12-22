interface StrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  tone: string;
  bar: string;
}

function getPasswordStrength(password: string): StrengthResult {
  if (!password) {
    return { score: 0, label: "", tone: "text-slate-500", bar: "bg-slate-200" };
  }

  const checks = [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = Math.max(1, checks.filter(Boolean).length) as 1 | 2 | 3 | 4;

  const map: Record<1 | 2 | 3 | 4, Omit<StrengthResult, "score">> = {
    1: { label: "Weak", tone: "text-red-600", bar: "bg-red-500" },
    2: { label: "Fair", tone: "text-amber-600", bar: "bg-amber-500" },
    3: { label: "Good", tone: "text-orange-700", bar: "bg-orange-500" },
    4: { label: "Strong", tone: "text-emerald-700", bar: "bg-emerald-500" },
  };

  return { score, ...map[score] };
}

interface PasswordStrengthProps {
  password: string;
  className?: string;
}

function PasswordStrength({ password, className = "" }: PasswordStrengthProps) {
  if (!password) return null;
  const { score, label, tone, bar } = getPasswordStrength(password);

  return (
    <div className={className}>
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              step <= score ? bar : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <p className={`mt-1.5 text-[11px] font-semibold ${tone}`} aria-live="polite">
        Password strength: {label}
      </p>
    </div>
  );
}

export default PasswordStrength;
