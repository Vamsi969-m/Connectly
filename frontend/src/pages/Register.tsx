import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../services/api";
import BrandLogo from "../components/common/BrandLogo";
import Button from "../components/common/Button";
import { Field, Input } from "../components/common/Input";
import PasswordStrength from "../components/common/PasswordStrength";
import AuthVisual from "../components/auth/AuthVisual";

const SUGGESTED_INTERESTS = [
  "Sports",
  "Technology",
  "Music",
  "Travel",
  "Food",
  "Education",
  "Fitness",
  "Other",
];

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(50, "Name cannot exceed 50 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .max(128, "Password cannot exceed 128 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    terms: z.boolean().refine((value) => value === true, {
      message: "Please accept the Terms and Privacy Policy to continue",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

function Register() {
  const { register: registerAccount } = useAuth();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [showPassword, setShowPassword] = useState(false);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [serverError, setServerError] = useState<string | null>(null);
  const [passwordValue, setPasswordValue] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest)
        ? prev.filter((item) => item !== interest)
        : [...prev, interest]
    );
  };

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      setServerError(null);
      const email = values.email.trim().toLowerCase();

      await registerAccount({
        name: values.name,
        email,
        password: values.password,
        ...(selectedInterests.length > 0 ? { interests: selectedInterests } : {}),
      });

      // The account is not active until the email is verified.
      navigate(`/verify-email?email=${encodeURIComponent(email)}`, {
        replace: true,
      });
    } catch (error) {
      setServerError(
        getApiErrorMessage(error, "Unable to create account. Please try again.")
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
          className="mx-auto w-full max-w-[440px]"
        >
          <Link to="/" className="inline-flex lg:hidden" aria-label="Connectly home">
            <BrandLogo size="md" />
          </Link>

          <h1 className="mt-6 text-[28px] font-extrabold tracking-[-0.03em] text-slate-900 lg:mt-0">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Join Connectly free and find events within 10 km.
          </p>

          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-orange-200 bg-orange-50 px-3.5 py-3 text-xs text-orange-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" aria-hidden="true" />
            <span>
              We will email you a 6-digit code. Enter it on the next step to
              verify your email and finish creating your account.
            </span>
          </div>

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

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <Field label="Full name" htmlFor="register-name" error={errors.name?.message}>
              <Input
                id="register-name"
                type="text"
                autoComplete="name"
                placeholder="Aarav Sharma"
                leadingIcon={<UserIcon className="h-4 w-4" />}
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </Field>

            <Field
              label="Email address"
              htmlFor="register-email"
              error={errors.email?.message}
            >
              <Input
                id="register-email"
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
              htmlFor="register-password"
              error={errors.password?.message}
            >
              <Input
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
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
                {...register("password", {
                  onChange: (event) => setPasswordValue(event.target.value),
                })}
              />
              <PasswordStrength password={passwordValue} className="mt-2" />
            </Field>

            <Field
              label="Confirm password"
              htmlFor="register-confirm-password"
              error={errors.confirmPassword?.message}
            >
              <Input
                id="register-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat your password"
                leadingIcon={<Lock className="h-4 w-4" />}
                invalid={Boolean(errors.confirmPassword)}
                {...register("confirmPassword")}
              />
            </Field>

            <div className="pt-1">
              <p className="text-xs font-bold text-slate-700">
                Your interests{" "}
                <span className="font-medium text-slate-400">(Optional)</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUGGESTED_INTERESTS.map((interest) => {
                  const selected = selectedInterests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      aria-pressed={selected}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? "border-orange-600 bg-orange-600 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50"
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-orange-600"
                  aria-invalid={Boolean(errors.terms) || undefined}
                  {...register("terms")}
                />
                <span>
                  I agree to the Connectly{" "}
                  <span className="font-bold text-orange-700">Terms of Service</span>{" "}
                  and{" "}
                  <span className="font-bold text-orange-700">Privacy Policy</span>.
                </span>
              </label>
              {errors.terms?.message && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                  {errors.terms.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={isSubmitting}
              className="mt-2"
            >
              {isSubmitting ? "Sending verification code..." : "Create account & send code"}
            </Button>
          </form>

          <div className="mt-7 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-100" />
            <span className="text-[11px] font-semibold text-slate-400">
              Already a member?
            </span>
            <span className="h-px flex-1 bg-slate-100" />
          </div>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-orange-600 hover:text-orange-700"
            >
              Sign in
            </Link>
          </p>
        </motion.div>
      </main>
    </div>
  );
}

export default Register;
