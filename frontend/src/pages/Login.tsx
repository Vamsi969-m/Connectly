import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailWarning,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../services/api";
import BrandLogo from "../components/common/BrandLogo";
import Button from "../components/common/Button";
import { Field, Input } from "../components/common/Input";
import AuthVisual from "../components/auth/AuthVisual";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

type NotVerifiedError = {
  response?: {
    status?: number;
    data?: { code?: string; email?: string };
  };
};

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const reduce = useReducedMotion();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from
      ?.pathname || "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      setServerError(null);
      setUnverifiedEmail(null);
      await login(values);
      navigate(fromPath, { replace: true });
    } catch (error) {
      const apiError = error as NotVerifiedError;
      if (apiError.response?.data?.code === "EMAIL_NOT_VERIFIED") {
        setUnverifiedEmail(apiError.response.data.email || values.email.trim().toLowerCase());
        setServerError(null);
        return;
      }
      setServerError(
        getApiErrorMessage(error, "Invalid email or password. Please try again.")
      );
    }
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
      <AuthVisual />

      <main className="relative flex min-h-screen flex-col justify-center bg-white px-5 py-14 sm:px-10 lg:px-14">
        <Link
          to="/"
          className="absolute left-4 top-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 shadow-xs transition hover:border-orange-200 hover:text-orange-700 sm:left-8 sm:top-8"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to home
        </Link>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[430px]"
        >
          <Link to="/" className="inline-flex lg:hidden" aria-label="Connectly home">
            <BrandLogo size="md" />
          </Link>

          <h1 className="mt-6 text-[28px] font-extrabold tracking-[-0.03em] text-slate-900 lg:mt-0">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in to your Connectly account.
          </p>

          {unverifiedEmail && (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="mt-5 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-3 text-sm text-orange-900"
            >
              <div className="flex items-start gap-2.5">
                <MailWarning className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
                <div>
                  <p className="font-bold">Verify your email first</p>
                  <p className="mt-1 text-xs text-orange-900/80">
                    Your account is not active until you enter the 6-digit code
                    we emailed to you.
                  </p>
                </div>
              </div>
              <Link
                to={`/verify-email?email=${encodeURIComponent(unverifiedEmail)}`}
                className="mt-3 inline-flex w-full items-center justify-center rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-orange-700"
              >
                Enter verification code
              </Link>
            </motion.div>
          )}

          {serverError && (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{serverError}</span>
            </motion.div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4" noValidate>
            <Field
              label="Email address"
              htmlFor="login-email"
              error={errors.email?.message}
            >
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                leadingIcon={<Mail className="h-4 w-4" />}
                invalid={Boolean(errors.email)}
                {...register("email")}
              />
            </Field>

            <Field
              label="Password"
              htmlFor="login-password"
              error={errors.password?.message}
            >
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                leadingIcon={<Lock className="h-4 w-4" />}
                trailing={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-orange-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                }
                invalid={Boolean(errors.password)}
                {...register("password")}
              />
            </Field>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={isSubmitting}
              className="mt-2"
            >
              {isSubmitting ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <div className="mt-7 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-100" />
            <span className="text-[11px] font-semibold text-slate-400">
              New to Connectly?
            </span>
            <span className="h-px flex-1 bg-slate-100" />
          </div>

          <p className="mt-5 text-center text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-bold text-orange-600 hover:text-orange-700"
            >
              Create one free
            </Link>
          </p>

          <p className="mt-6 text-center text-[11px] font-medium text-slate-400">
            All events are free. No tickets, no fees.
          </p>
        </motion.div>
      </main>
    </div>
  );
}

export default Login;
