"use client";

import React, { useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { authService } from "@/services/authService";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { KeyRound, ArrowLeft, ArrowRight, Copy, Check } from "lucide-react";

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (resetToken) {
      navigator.clipboard.writeText(resetToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setResetToken(null);

    const validation = forgotPasswordSchema.safeParse({ email });
    if (!validation.success) {
      setError(validation.error.errors[0].message);
      return;
    }

    setIsLoading(true);

    try {
      const response = await authService.forgotPassword(email);
      setSuccessMessage("Password reset request processed.");
      
      // In development mode, retrieve the token from response
      if (response.data) {
        setResetToken(response.data);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      {/* Decorative Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -z-10 h-72 w-72 rounded-full bg-violet-600/10 blur-3xl" />

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <KeyRound className="h-6 w-6" />
          </div>
          <CardTitle>Forgot Password</CardTitle>
          <CardDescription>Request a password reset link for your account</CardDescription>
        </CardHeader>

        <CardContent>
          {!successMessage ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <Alert variant="error">
                  <span>{error}</span>
                </Alert>
              )}

              <FormField label="Email Address" error={error || undefined} required>
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError(null);
                  }}
                  disabled={isLoading}
                  autoComplete="email"
                />
              </FormField>

              <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
                Request Reset Token
              </Button>
            </form>
          ) : (
            <div className="space-y-6">
              <Alert variant="success">
                <span>{successMessage}</span>
              </Alert>

              {resetToken ? (
                <div className="rounded-xl border border-slate-900 bg-slate-950 p-4 space-y-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Development Reset Token
                  </span>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 select-all break-all rounded bg-slate-900 p-2 text-xs font-mono text-violet-300">
                      {resetToken}
                    </code>
                    <Button variant="ghost" size="sm" onClick={handleCopy} className="h-8 w-8 p-0 shrink-0">
                      {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-slate-400" />}
                    </Button>
                  </div>

                  <Link href={`/reset-password?token=${resetToken}`} className="block">
                    <Button variant="outline" size="sm" className="w-full flex items-center justify-center gap-2">
                      Proceed to Reset
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-slate-400 text-center">
                  If your email exists in our records, a reset token has been dispatched.
                </p>
              )}
            </div>
          )}
        </CardContent>

        <CardFooter className="justify-center border-t border-slate-900/60 mt-4 pt-4">
          <Link href="/login" className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Back to Sign In
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
