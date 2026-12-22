import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MailCheck,
  RotateCw,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { resendOtpRequest } from "../services/authService";
import { getApiErrorMessage } from "../services/api";
import { useToast } from "../components/common/Toast";
import BrandLogo from "../components/common/BrandLogo";
import Button from "../components/common/Button";
import AuthVisual from "../components/auth/AuthVisual";

const OTP_LENGTH = 6;
const OTP_TTL_SECONDS = 5 * 60;
const RESEND_COOLDOWN_SECONDS = 60;

type ApiErrorShape = {
  response?: {
    status?: number;
    data?: {
      code?: string;
      message?: string;
      attemptsLeft?: number;
      retryAfterSeconds?: number;
    };
  };
};

const maskEmail = (email: string) => {
  const [local, domain] = email.split("@");
  if (!domain || !local) return email;
  const head = local.slice(0, Math.min(2, local.length));
  const stars = "•".repeat(Math.max(3, local.length - head.length));
  return `${head}${stars}@${domain}`;
};

const formatClock = (totalSeconds: number) => {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

function VerifyEmail() {
  const { verifyEmail, isAuthenticated, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reduce = useReducedMotion();
  const { toast } = useToast();

  const email = (searchParams.get("email") || "").trim().toLowerCase();

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [needsNewCode, setNeedsNewCode] = useState(false);

  // Local UI hints only. The backend expiry and cooldown are authoritative.
  const [expiresAt, setExpiresAt] = useState(() => Date.now() + OTP_TTL_SECONDS * 1000);
  const [secondsLeft, setSecondsLeft] = useState(OTP_TTL_SECONDS);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_SECONDS);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((expiresAt - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);
    }, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  useEffect(() => {
    if (!email) return;
    inputRefs.current[0]?.focus();
  }, [email]);

  const otp = useMemo(() => digits.join(""), [digits]);
  const codeExpired = secondsLeft <= 0;
  const maskedEmail = useMemo(() => maskEmail(email), [email]);

  const focusBox = useCallback((index: number) => {
    const box = inputRefs.current[index];
    if (box) {
      box.focus();
      box.select();
    }
  }, []);

  const setDigitAt = useCallback(
    (index: number, value: string) => {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = value;
        return next;
      });
    },
    []
  );

  const applyPastedCode = useCallback(
    (raw: string, startIndex = 0) => {
      const clean = raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
      if (!clean) return;
      setError(null);
      setInfo(null);
      setDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < clean.length; i += 1) {
          const target = startIndex + i;
          if (target < OTP_LENGTH) next[target] = clean[i];
        }
        return next;
      });
      const nextFocus = Math.min(OTP_LENGTH - 1, startIndex + clean.length);
      focusBox(nextFocus);
    },
    [focusBox]
  );

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    setError(null);
    setInfo(null);

    // Paste or fast typing can fill several boxes at once.
    if (clean.length > 1) {
      applyPastedCode(clean, index);
      return;
    }

    setDigitAt(index, clean);
    if (clean && index < OTP_LENGTH - 1) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      if (digits[index]) {
        setDigitAt(index, "");
      } else if (index > 0) {
        setDigitAt(index - 1, "");
        focusBox(index - 1);
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusBox(index - 1);
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusBox(index + 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const form = event.currentTarget.form;
      if (form) form.requestSubmit();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text");
    if (!pasted) return;
    event.preventDefault();
    applyPastedCode(pasted, 0);
  };

  const handleVerify = async (event: FormEvent) => {
    event.preventDefault();
    if (verifying) return;

    if (otp.length !== OTP_LENGTH) {
      setError("Enter all 6 digits of the code.");
      return;
    }

    try {
      setVerifying(true);
      setError(null);
      setInfo(null);
      await verifyEmail({ email, otp });
      setVerified(true);
      toast({
        tone: "success",
        title: "Email verified",
        description: "Your Connectly account is ready.",
      });
      window.setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 700);
    } catch (err) {
      const apiError = err as ApiErrorShape;
      const code = apiError.response?.data?.code;
      const fallback = getApiErrorMessage(err, "Unable to verify the code. Please try again.");
      setError(fallback);

      if (code === "OTP_EXPIRED" || code === "OTP_ATTEMPTS_EXCEEDED") {
        setNeedsNewCode(true);
        setDigits(Array(OTP_LENGTH).fill(""));
        focusBox(0);
      } else if (code === "OTP_INVALID") {
        setDigits(Array(OTP_LENGTH).fill(""));
        focusBox(0);
      }
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;

    try {
      setResending(true);
      setError(null);
      setInfo(null);
      const response = await resendOtpRequest(email);
      setDigits(Array(OTP_LENGTH).fill(""));
      setNeedsNewCode(false);
      setExpiresAt(Date.now() + OTP_TTL_SECONDS * 1000);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setInfo(response.message || "If this email needs verification, we sent a new code.");
      focusBox(0);
    } catch (err) {
      const apiError = err as ApiErrorShape;
      const retryAfter = apiError.response?.data?.retryAfterSeconds;
      if (apiError.response?.status === 429) {
        if (typeof retryAfter === "number" && retryAfter > 0) {
          setCooldown(retryAfter);
        }
        setError(getApiErrorMessage(err, "Please wait before requesting a new code."));
      } else {
        setError(getApiErrorMessage(err, "Unable to resend the code. Please try again."));
      }
    } finally {
      setResending(false);
    }
  };

  if (!authLoading && isAuthenticated && !verified) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!email) {
    return (
      <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
        <AuthVisual />
        <main className="flex min-h-screen flex-col items-center justify-center px-5 py-14">
          <div className="w-full max-w-[420px] text-center">
            <Link to="/" className="inline-flex" aria-label="Connectly home">
              <BrandLogo size="md" />
            </Link>
            <h1 className="mt-6 text-2xl font-extrabold tracking-[-0.03em] text-slate-900">
              Verify your email
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              We need the email address that received the code. Start the
              registration again to get a new code.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button to="/register" size="lg">
                Create an account
              </Button>
              <Button to="/login" variant="outline" size="lg">
                Go to sign in
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
      <AuthVisual />

      <main className="relative flex min-h-screen flex-col justify-center bg-white px-5 py-14 sm:px-10 lg:px-14">
        <Link
          to="/register"
          className="absolute left-4 top-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 shadow-xs transition hover:border-orange-200 hover:text-orange-700 sm:left-8 sm:top-8"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to registration
        </Link>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[440px]"
        >
          <Link to="/" className="inline-flex lg:hidden" aria-label="Connectly home">
            <BrandLogo size="md" />
          </Link>

          {verified ? (
            <div className="text-center" role="status" aria-live="polite">
              <motion.div
                initial={reduce ? false : { scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 18 }}
                className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"
              >
                <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
              </motion.div>
              <h1 className="mt-6 text-[28px] font-extrabold tracking-[-0.03em] text-slate-900">
                Email verified
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Your account is active. Taking you to your dashboard...
              </p>
            </div>
          ) : (
            <>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
                <MailCheck className="h-6 w-6" aria-hidden="true" />
              </div>

              <h1 className="mt-5 text-[28px] font-extrabold tracking-[-0.03em] text-slate-900">
                Check your email
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                We sent a 6-digit code to{" "}
                <span className="font-bold text-slate-800">{maskedEmail}</span>.
                Enter the code below to verify your account.
              </p>

              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-3 text-xs text-orange-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
                <span>
                  The code expires 5 minutes after it was sent. You can enter a
                  wrong code up to 5 times.
                </span>
              </div>

              {error && (
                <motion.div
                  key={error}
                  initial={reduce ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                  <span>{error}</span>
                </motion.div>
              )}

              {info && !error && (
                <motion.div
                  initial={reduce ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  role="status"
                  className="mt-4 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span>{info}</span>
                </motion.div>
              )}

              <form onSubmit={handleVerify} className="mt-6" noValidate>
                <div
                  className="grid grid-cols-6 gap-2 sm:gap-2.5"
                  role="group"
                  aria-label="6-digit verification code"
                >
                  {digits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(node) => {
                        inputRefs.current[index] = node;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={OTP_LENGTH}
                      value={digit}
                      onChange={(event) => handleChange(index, event.target.value)}
                      onKeyDown={(event) => handleKeyDown(index, event)}
                      onPaste={handlePaste}
                      onFocus={(event) => event.target.select()}
                      disabled={verifying || verified}
                      aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
                      aria-invalid={error ? true : undefined}
                      className={`h-13 w-full rounded-xl border bg-white text-center text-xl font-extrabold text-slate-900 shadow-xs transition focus:outline-none focus:ring-2 disabled:bg-slate-50 sm:h-14 sm:text-2xl ${
                        error
                          ? "border-red-300 focus:border-red-500 focus:ring-red-500/15"
                          : "border-slate-200 focus:border-orange-500 focus:ring-orange-500/15"
                      }`}
                    />
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span
                    className={codeExpired ? "font-semibold text-red-600" : "text-slate-500"}
                    aria-live="polite"
                  >
                    {codeExpired
                      ? "The code may have expired. Request a new code."
                      : `Code expires in ${formatClock(secondsLeft)}`}
                  </span>
                  {!codeExpired && (
                    <span className="text-slate-400">Sent just now</span>
                  )}
                </div>

                {needsNewCode && cooldown === 0 && (
                  <p className="mt-2 text-xs font-semibold text-orange-700">
                    Request a new code to try again.
                  </p>
                )}

                <Button
                  type="submit"
                  size="lg"
                  fullWidth
                  loading={verifying}
                  disabled={otp.length !== OTP_LENGTH || verified}
                  className="mt-5"
                >
                  {verifying ? "Verifying..." : "Verify email"}
                </Button>
              </form>

              <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm text-slate-600">
                <p>Didn&apos;t get the email? Check your spam folder.</p>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending || cooldown > 0}
                  className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700 transition hover:border-orange-300 hover:bg-orange-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <RotateCw
                    className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {resending
                    ? "Sending new code..."
                    : cooldown > 0
                      ? `Resend code in ${cooldown}s`
                      : "Resend code"}
                </button>
              </div>

              <p className="mt-6 text-center text-xs text-slate-500">
                Wrong email address?{" "}
                <Link
                  to="/register"
                  className="font-bold text-orange-600 hover:text-orange-700"
                >
                  Start again
                </Link>
              </p>
            </>
          )}
        </motion.div>
      </main>
    </div>
  );
}

export default VerifyEmail;
