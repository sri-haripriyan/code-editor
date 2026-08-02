"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { authService } from "@/services/authService";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { ShieldAlert, ArrowLeft, CheckCircle } from "lucide-react";

// Client-side validation schema matching password strength rules
const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[a-z]/, "Password must contain at least one lowercase letter")
      .regex(/[0-9]/, "Password must contain at least one number")
      .regex(/[^A-Za-z0-9]/, "Password must contain at least one special character"),
    confirmNewPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Passwords do not match",
    path: ["confirmNewPassword"],
  });

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [formData, setFormData] = useState({
    token: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Autofill token from search query parameters if available
  useEffect(() => {
    const tokenQuery = searchParams.get("token");
    if (tokenQuery) {
      setFormData((prev) => ({ ...prev, token: tokenQuery }));
    }
  }, [searchParams]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
    setGlobalError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setGlobalError(null);

    // Validate inputs
    const validation = resetPasswordSchema.safeParse(formData);
    if (!validation.success) {
      const formattedErrors: Record<string, string> = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0]) {
          formattedErrors[err.path[0].toString()] = err.message;
        }
      });
      setFieldErrors(formattedErrors);
      return;
    }

    setIsLoading(true);

    try {
      await authService.resetPassword({
        token: formData.token,
        newPassword: formData.newPassword,
        confirmNewPassword: formData.confirmNewPassword,
      });
      setIsSuccess(true);
    } catch (err: any) {
      console.error(err);
      const serverMessage = err.response?.data?.message || "Reset failed. The token may be invalid or expired.";
      setGlobalError(serverMessage);
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-450">
            <CheckCircle className="h-10 w-10 text-emerald-500" />
          </div>
          <CardTitle>Password Reset Complete</CardTitle>
          <CardDescription>Your account password has been updated successfully.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-400 mb-6">
            You can now log in using your new credentials.
          </p>
          <Link href="/login" className="block w-full">
            <Button className="w-full">Go to Sign In</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <CardTitle>Reset Password</CardTitle>
        <CardDescription>Enter your recovery token and new password</CardDescription>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {globalError && (
            <Alert variant="error">
              <span>{globalError}</span>
            </Alert>
          )}

          <FormField label="Recovery Token" error={fieldErrors.token} required>
            <Input
              name="token"
              placeholder="Enter reset token UUID"
              value={formData.token}
              onChange={handleChange}
              error={!!fieldErrors.token}
              disabled={isLoading}
            />
          </FormField>

          <FormField label="New Password" error={fieldErrors.newPassword} required>
            <PasswordInput
              name="newPassword"
              placeholder="••••••••"
              value={formData.newPassword}
              onChange={handleChange}
              error={!!fieldErrors.newPassword}
              disabled={isLoading}
              autoComplete="new-password"
            />
          </FormField>

          <FormField label="Confirm New Password" error={fieldErrors.confirmNewPassword} required>
            <PasswordInput
              name="confirmNewPassword"
              placeholder="••••••••"
              value={formData.confirmNewPassword}
              onChange={handleChange}
              error={!!fieldErrors.confirmNewPassword}
              disabled={isLoading}
              autoComplete="new-password"
            />
          </FormField>

          <Button type="submit" variant="primary" className="w-full mt-4" isLoading={isLoading}>
            Reset Password
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-slate-900/60 mt-4 pt-4">
        <Link href="/login" className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="relative flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      {/* Decorative Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -z-10 h-72 w-72 rounded-full bg-violet-600/10 blur-3xl" />
      <Suspense fallback={
        <div className="flex items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
        </div>
      }>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
