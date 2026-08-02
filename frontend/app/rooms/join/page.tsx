"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { useAuthStore } from "@/store/authStore";
import { roomService } from "@/services/roomService";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { LogIn, ArrowLeft } from "lucide-react";

const joinRoomSchema = z.object({
  roomCode: z
    .string()
    .min(6, "Room code must be at least 6 characters")
    .max(10, "Room code cannot exceed 10 characters")
    .regex(/^[a-zA-Z0-9]+$/, "Room code must be alphanumeric"),
  password: z.string().optional(),
});

export default function JoinRoomPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrated } = useAuthStore();

  const [formData, setFormData] = useState({
    roomCode: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requirePassword, setRequirePassword] = useState(false);

  // Router guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isHydrated, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "roomCode" ? value.toUpperCase() : value,
    }));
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
    const validation = joinRoomSchema.safeParse(formData);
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
      const response = await roomService.joinRoom({
        roomCode: formData.roomCode,
        password: formData.password || undefined,
      });

      if (response.success && response.data) {
        router.push(`/room/${response.data.roomCode}`);
      }
    } catch (err: any) {
      console.error(err);
      const serverMessage = err.response?.data?.message || "Failed to join room.";
      
      // If the server warns that a password is required, prompt for it in UI
      if (serverMessage.toLowerCase().includes("password is required")) {
        setRequirePassword(true);
        setGlobalError("This room is Private. Please enter the room password to join.");
      } else {
        setGlobalError(serverMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      {/* Background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -z-10 h-72 w-72 rounded-full bg-violet-600/10 blur-3xl" />

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <LogIn className="h-6 w-6" />
          </div>
          <CardTitle>Join Room</CardTitle>
          <CardDescription>Enter a room code to access a team session</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {globalError && (
              <Alert variant={requirePassword ? "info" : "error"}>
                <span>{globalError}</span>
              </Alert>
            )}

            <FormField label="Room Code" error={fieldErrors.roomCode} required>
              <Input
                name="roomCode"
                placeholder="ABC123"
                value={formData.roomCode}
                onChange={handleChange}
                error={!!fieldErrors.roomCode}
                disabled={isLoading}
                autoComplete="off"
                className="tracking-widest text-center font-bold text-violet-400 placeholder-slate-650"
              />
            </FormField>

            {requirePassword && (
              <FormField label="Room Password" error={fieldErrors.password} required>
                <PasswordInput
                  name="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  error={!!fieldErrors.password}
                  disabled={isLoading}
                />
              </FormField>
            )}

            <Button type="submit" variant="primary" className="w-full mt-4" isLoading={isLoading}>
              Enter Workspace
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-slate-900/60 mt-4 pt-4">
          <Link href="/dashboard" className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
