"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Leaf, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, type LoginFormValues } from "@/lib/validation/auth-schemas";

export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });

    if (result?.error) {
      setFormError(
        "Invalid credentials or authentication service unavailable. Check DATABASE_URL and AUTH_SECRET if running locally."
      );
      return;
    }

    router.push("/migrate");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#000000] text-[#FFFFFF] ">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-[0.08em] text-[#000000]">
              FITOS
            </span>
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#000000]">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-[#000000]">
            Sign in to sync your health profile, nutrition diary, and logs.
          </p>
        </div>

        <div className="glass-panel rounded-[28px] p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {formError && (
              <div className="rounded-2xl border border-[#FFFFFF] bg-[#FFFFFF] p-3 text-xs leading-relaxed text-[#000000]">
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-[11px] text-[#000000]">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="pr-10"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#000000] hover:text-[#000000] cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-[#000000]">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#000000]">
            New to FitOS?{" "}
            <Link href="/register" className="font-semibold text-[#000000] hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <p className="mt-4 text-center text-[11px] text-[#000000]">
          <Link href="/" className="hover:text-[#000000] hover:underline">
            Continue in local preview mode
          </Link>
        </p>
      </div>
    </div>
  );
}
