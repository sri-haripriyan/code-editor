import { api } from "@/lib/axios";

export interface RegisterPayload {
  name: string;
  username: string;
  email: string;
  password?: string;
  confirmPassword?: string;
}

export interface LoginPayload {
  usernameOrEmail: string;
  password?: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword?: string;
  confirmNewPassword?: string;
}

export const authService = {
  async register(payload: RegisterPayload) {
    const response = await api.post("/auth/register", payload);
    return response.data;
  },

  async login(payload: LoginPayload) {
    const response = await api.post("/auth/login", payload);
    return response.data;
  },

  async refresh() {
    const response = await api.post("/auth/refresh");
    return response.data;
  },

  async logout() {
    const response = await api.post("/auth/logout");
    return response.data;
  },

  async verifyEmail(token: string) {
    const response = await api.get(`/auth/verify?token=${token}`);
    return response.data;
  },

  async forgotPassword(email: string) {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },

  async resetPassword(payload: ResetPasswordPayload) {
    const response = await api.post("/auth/reset-password", payload);
    return response.data;
  },
};
