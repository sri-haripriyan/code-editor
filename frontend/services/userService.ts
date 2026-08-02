import { api } from "@/lib/axios";

export interface UpdateProfilePayload {
  name: string;
  username: string;
  avatarUrl?: string;
  bio?: string;
}

export interface ChangePasswordPayload {
  oldPassword?: string;
  newPassword?: string;
  confirmNewPassword?: string;
}

export const userService = {
  async getProfile() {
    const response = await api.get("/users/me");
    return response.data;
  },

  async updateProfile(payload: UpdateProfilePayload) {
    const response = await api.put("/users/me", payload);
    return response.data;
  },

  async changePassword(payload: ChangePasswordPayload) {
    const response = await api.put("/users/change-password", payload);
    return response.data;
  },
};
