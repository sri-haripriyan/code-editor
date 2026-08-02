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
import { PlusCircle, ArrowLeft } from "lucide-react";

const createRoomSchema = z
  .object({
    name: z.string().min(3, "Room name must be at least 3 characters").max(100, "Room name must be under 100 characters"),
    description: z.string().max(500, "Description must be under 500 characters").optional(),
    visibility: z.enum(["PUBLIC", "PRIVATE"]),
    maxParticipants: z.number().min(2, "Minimum participants is 2").max(50, "Maximum participants is 50"),
    password: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.visibility === "PRIVATE" && (!data.password || data.password.trim() === "")) {
        return false;
      }
      return true;
    },
    {
      message: "Password is required for private rooms",
      path: ["password"],
    }
  );

export default function CreateRoomPage() {
  const router = useRouter();
  const { isAuthenticated, isHydrated } = useAuthStore();

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    visibility: "PUBLIC" as "PUBLIC" | "PRIVATE",
    maxParticipants: 10,
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Router guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isHydrated, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "maxParticipants" ? parseInt(value) || 0 : value,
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
    const validation = createRoomSchema.safeParse(formData);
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
      const response = await roomService.createRoom({
        name: formData.name,
        description: formData.description,
        visibility: formData.visibility,
        maxParticipants: formData.maxParticipants,
        password: formData.visibility === "PRIVATE" ? formData.password : undefined,
      });

      if (response.success && response.data) {
        router.push(`/room/${response.data.roomCode}`);
      }
    } catch (err: any) {
      console.error(err);
      setGlobalError(err.response?.data?.message || "Failed to create room workspace. Please try again.");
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
      {/* Glow effect */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -z-10 h-72 w-72 rounded-full bg-violet-600/10 blur-3xl" />

      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
            <PlusCircle className="h-6 w-6" />
          </div>
          <CardTitle>Create Room</CardTitle>
          <CardDescription>Initiate a new collaborative workspace session</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {globalError && (
              <Alert variant="error">
                <span>{globalError}</span>
              </Alert>
            )}

            <FormField label="Room Name" error={fieldErrors.name} required>
              <Input
                name="name"
                placeholder="My Awesome Project Space"
                value={formData.name}
                onChange={handleChange}
                error={!!fieldErrors.name}
                disabled={isLoading}
              />
            </FormField>

            <FormField label="Description" error={fieldErrors.description}>
              <textarea
                name="description"
                rows={3}
                placeholder="Provide details about what you're working on (optional)"
                value={formData.description}
                onChange={handleChange}
                disabled={isLoading}
                className="flex w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 disabled:opacity-50"
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Visibility" error={fieldErrors.visibility} required>
                <select
                  name="visibility"
                  value={formData.visibility}
                  onChange={handleChange}
                  disabled={isLoading}
                  className="flex h-10 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                >
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="PRIVATE">PRIVATE</option>
                </select>
              </FormField>

              <FormField label="Max Capacity" error={fieldErrors.maxParticipants} required>
                <Input
                  name="maxParticipants"
                  type="number"
                  placeholder="10"
                  value={formData.maxParticipants}
                  onChange={handleChange}
                  error={!!fieldErrors.maxParticipants}
                  disabled={isLoading}
                />
              </FormField>
            </div>

            {formData.visibility === "PRIVATE" && (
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
              Create Workspace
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
