import { api } from "@/lib/axios";

export interface CreateRoomPayload {
  name: string;
  description?: string;
  visibility: "PUBLIC" | "PRIVATE";
  maxParticipants: number;
  password?: string;
}

export interface UpdateRoomPayload {
  name: string;
  description?: string;
  visibility: "PUBLIC" | "PRIVATE";
  maxParticipants: number;
  password?: string;
}

export interface JoinRoomPayload {
  roomCode: string;
  password?: string;
}

export interface UserDto {
  uuid: string;
  name: string;
  username: string;
  email: string;
  role: string;
  avatarUrl?: string;
  bio?: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface RoomDto {
  uuid: string;
  roomCode: string;
  name: string;
  description?: string;
  visibility: string;
  maxParticipants: number;
  participantCount: number;
  createdBy: UserDto;
  status: string;
  createdAt: string;
  updatedAt: string;
  lastActivity: string;
}

export interface RoomMemberDto {
  id: number;
  user: UserDto;
  role: "OWNER" | "EDITOR" | "VIEWER";
  joinedAt: string;
  lastSeen: string;
  status: "ACTIVE" | "LEFT" | "KICKED";
}

export interface RoomActivityDto {
  id: number;
  actorUsername?: string;
  actorName?: string;
  type: string;
  details?: string;
  timestamp: string;
}

export interface Page<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}

export const roomService = {
  async createRoom(payload: CreateRoomPayload): Promise<ApiResponse<RoomDto>> {
    const response = await api.post("/rooms", payload);
    return response.data;
  },

  async joinRoom(payload: JoinRoomPayload): Promise<ApiResponse<RoomDto>> {
    const response = await api.post("/rooms/join", payload);
    return response.data;
  },

  async leaveRoom(roomCode: string): Promise<ApiResponse<void>> {
    const response = await api.post(`/rooms/leave/${roomCode}`);
    return response.data;
  },

  async updateRoom(roomCode: string, payload: UpdateRoomPayload): Promise<ApiResponse<RoomDto>> {
    const response = await api.put(`/rooms/${roomCode}`, payload);
    return response.data;
  },

  async closeRoom(roomCode: string): Promise<ApiResponse<void>> {
    const response = await api.delete(`/rooms/${roomCode}`);
    return response.data;
  },

  async getMyRooms(params: { search?: string; type?: string; page?: number; size?: number }): Promise<ApiResponse<Page<RoomDto>>> {
    const response = await api.get("/rooms/my", { params });
    return response.data;
  },

  async getRoomDetails(roomCode: string): Promise<ApiResponse<RoomDto>> {
    const response = await api.get(`/rooms/${roomCode}`);
    return response.data;
  },

  async getRoomMembers(roomCode: string): Promise<ApiResponse<RoomMemberDto[]>> {
    const response = await api.get(`/rooms/${roomCode}/members`);
    return response.data;
  },

  async getRoomActivities(roomCode: string): Promise<ApiResponse<RoomActivityDto[]>> {
    const response = await api.get(`/rooms/${roomCode}/activities`);
    return response.data;
  },

  async updateMemberRole(roomCode: string, username: string, role: "EDITOR" | "VIEWER"): Promise<ApiResponse<void>> {
    const response = await api.put(`/rooms/${roomCode}/members/${username}/role`, null, {
      params: { role },
    });
    return response.data;
  },
};
