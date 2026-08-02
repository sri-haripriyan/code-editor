"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { useAuthStore } from "@/store/authStore";
import { userService } from "@/services/userService";
import { authService } from "@/services/authService";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { User, LockKeyhole, LogOut, Settings, ShieldAlert, BadgeCheck } from "lucide-react";

// Update profile validation schema
const updateProfileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be under 30 characters")
    .regex(/^[a-zA-Z0-9_.]+$/, "Username can only contain alphanumeric characters, underscores, and dots"),
  avatarUrl: z.string().optional(),
  bio: z.string().optional(),
});

// Change password validation schema
const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "Old password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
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

export default function ProfilePage() {
  const router = useRouter();
  const { user, updateUser, isAuthenticated, isHydrated, logout } = useAuthStore();

  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");

  // Profile Form States
  const [profileData, setProfileData] = useState({
    name: "",
    username: "",
    avatarUrl: "",
    bio: "",
  });
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({});
  const [profileGlobalMsg, setProfileGlobalMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);

  // Password Form States
  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [passwordGlobalMsg, setPasswordGlobalMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPasswordLoading, setIsPasswordLoading] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isHydrated, router]);

  // Load user data into form
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || "",
        username: user.username || "",
        avatarUrl: user.avatarUrl || "",
        bio: user.bio || "",
      });
    }
  }, [user]);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({ ...prev, [name]: value }));
    if (profileErrors[name]) {
      setProfileErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
    setProfileGlobalMsg(null);
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
    setPasswordGlobalMsg(null);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileErrors({});
    setProfileGlobalMsg(null);

    const validation = updateProfileSchema.safeParse(profileData);
    if (!validation.success) {
      const formattedErrors: Record<string, string> = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0]) {
          formattedErrors[err.path[0].toString()] = err.message;
        }
      });
      setProfileErrors(formattedErrors);
      return;
    }

    setIsProfileLoading(true);

    try {
      const response = await userService.updateProfile(profileData);
      updateUser(response.data);
      setProfileGlobalMsg({ type: "success", text: "Profile details updated successfully." });
    } catch (err: any) {
      console.error(err);
      const serverMessage = err.response?.data?.message || "Failed to update profile information.";
      setProfileGlobalMsg({ type: "error", text: serverMessage });
    } finally {
      setIsProfileLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordErrors({});
    setPasswordGlobalMsg(null);

    const validation = changePasswordSchema.safeParse(passwordData);
    if (!validation.success) {
      const formattedErrors: Record<string, string> = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0]) {
          formattedErrors[err.path[0].toString()] = err.message;
        }
      });
      setPasswordErrors(formattedErrors);
      return;
    }

    setIsPasswordLoading(true);

    try {
      await userService.changePassword(passwordData);
      setPasswordGlobalMsg({ type: "success", text: "Password has been successfully changed." });
      setPasswordData({ oldPassword: "", newPassword: "", confirmNewPassword: "" });
    } catch (err: any) {
      console.error(err);
      const serverMessage = err.response?.data?.message || "Failed to change password. Double check old credentials.";
      setPasswordGlobalMsg({ type: "error", text: serverMessage });
    } finally {
      setIsPasswordLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.error("Logout request error:", err);
    } finally {
      logout();
      router.push("/login");
    }
  };

  if (!isHydrated || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Profile Header Card */}
      <div className="relative rounded-2xl border border-slate-900 bg-slate-950/40 p-6 md:p-8 backdrop-blur-md mb-8 flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <Avatar src={user.avatarUrl} name={user.name} size="xl" />
          <div className="text-center md:text-left space-y-2 mt-2">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent flex items-center justify-center md:justify-start gap-2">
              {user.name}
              {user.emailVerified && <BadgeCheck className="h-6 w-6 text-emerald-450 fill-emerald-500/10 text-emerald-500" />}
            </h1>
            <p className="text-slate-400 font-mono text-sm">@{user.username}</p>
            <p className="text-slate-500 text-xs">{user.email}</p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/5 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-violet-400 uppercase mt-2">
              Role: {user.role}
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout} className="flex items-center gap-2 border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300">
          <LogOut className="h-4.5 w-4.5" />
          Log Out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1 flex flex-row lg:flex-col gap-2 border-b lg:border-b-0 lg:border-r border-slate-900 pb-4 lg:pb-0 lg:pr-4">
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-3 w-full rounded-lg px-4 py-3 text-sm font-semibold transition-colors duration-200 ${
              activeTab === "profile"
                ? "bg-violet-500/10 text-violet-400 border-l-2 border-violet-500 lg:rounded-l-none"
                : "text-slate-400 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <Settings className="h-4.5 w-4.5" />
            Account Settings
          </button>
          <button
            onClick={() => setActiveTab("password")}
            className={`flex items-center gap-3 w-full rounded-lg px-4 py-3 text-sm font-semibold transition-colors duration-200 ${
              activeTab === "password"
                ? "bg-violet-500/10 text-violet-400 border-l-2 border-violet-500 lg:rounded-l-none"
                : "text-slate-400 hover:bg-slate-900 hover:text-white"
            }`}
          >
            <LockKeyhole className="h-4.5 w-4.5" />
            Security & Password
          </button>
        </div>

        {/* Tab Forms */}
        <div className="lg:col-span-3">
          {activeTab === "profile" ? (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3 text-violet-400">
                  <User className="h-5 w-5" />
                  <CardTitle className="text-xl">Account Settings</CardTitle>
                </div>
                <CardDescription>Update your public profile information</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateProfile} className="space-y-5">
                  {profileGlobalMsg && (
                    <Alert variant={profileGlobalMsg.type === "success" ? "success" : "error"}>
                      <span>{profileGlobalMsg.text}</span>
                    </Alert>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <FormField label="Full Name" error={profileErrors.name} required>
                      <Input
                        name="name"
                        value={profileData.name}
                        onChange={handleProfileChange}
                        error={!!profileErrors.name}
                        disabled={isProfileLoading}
                      />
                    </FormField>

                    <FormField label="Username" error={profileErrors.username} required>
                      <Input
                        name="username"
                        value={profileData.username}
                        onChange={handleProfileChange}
                        error={!!profileErrors.username}
                        disabled={isProfileLoading}
                      />
                    </FormField>
                  </div>

                  <FormField label="Avatar Image URL" error={profileErrors.avatarUrl}>
                    <Input
                      name="avatarUrl"
                      placeholder="https://example.com/avatar.jpg"
                      value={profileData.avatarUrl}
                      onChange={handleProfileChange}
                      error={!!profileErrors.avatarUrl}
                      disabled={isProfileLoading}
                    />
                  </FormField>

                  <FormField label="Biography" error={profileErrors.bio}>
                    <textarea
                      name="bio"
                      rows={4}
                      placeholder="Write something about yourself..."
                      value={profileData.bio}
                      onChange={handleProfileChange}
                      disabled={isProfileLoading}
                      className={`flex w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 disabled:opacity-50 disabled:cursor-not-allowed`}
                    />
                  </FormField>

                  <Button type="submit" variant="primary" isLoading={isProfileLoading} className="w-full md:w-auto">
                    Save Changes
                  </Button>
                </form>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3 text-violet-400">
                  <ShieldAlert className="h-5 w-5" />
                  <CardTitle className="text-xl">Security Settings</CardTitle>
                </div>
                <CardDescription>Keep your account secure by modifying your password credentials</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePassword} className="space-y-5">
                  {passwordGlobalMsg && (
                    <Alert variant={passwordGlobalMsg.type === "success" ? "success" : "error"}>
                      <span>{passwordGlobalMsg.text}</span>
                    </Alert>
                  )}

                  <FormField label="Current Password" error={passwordErrors.oldPassword} required>
                    <PasswordInput
                      name="oldPassword"
                      placeholder="••••••••"
                      value={passwordData.oldPassword}
                      onChange={handlePasswordChange}
                      error={!!passwordErrors.oldPassword}
                      disabled={isPasswordLoading}
                      autoComplete="current-password"
                    />
                  </FormField>

                  <FormField label="New Password" error={passwordErrors.newPassword} required>
                    <PasswordInput
                      name="newPassword"
                      placeholder="••••••••"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      error={!!passwordErrors.newPassword}
                      disabled={isPasswordLoading}
                      autoComplete="new-password"
                    />
                  </FormField>

                  <FormField label="Confirm New Password" error={passwordErrors.confirmNewPassword} required>
                    <PasswordInput
                      name="confirmNewPassword"
                      placeholder="••••••••"
                      value={passwordData.confirmNewPassword}
                      onChange={handlePasswordChange}
                      error={!!passwordErrors.confirmNewPassword}
                      disabled={isPasswordLoading}
                      autoComplete="new-password"
                    />
                  </FormField>

                  <Button type="submit" variant="primary" isLoading={isPasswordLoading} className="w-full md:w-auto">
                    Update Password
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
