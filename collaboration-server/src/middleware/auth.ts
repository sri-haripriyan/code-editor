import axios from "axios";
import { config } from "../config";

export interface RoomDetails {
  roomCode: string;
  name: string;
  visibility: "PUBLIC" | "PRIVATE";
  status: "ACTIVE" | "CLOSED";
  createdBy: { username: string };
}

export interface RoomMember {
  user: { username: string; name: string };
  role: "OWNER" | "EDITOR" | "VIEWER";
  status: "ACTIVE" | "LEFT";
}

export interface UserAuthorization {
  username: string;
  role: "OWNER" | "EDITOR" | "VIEWER";
  isReadOnly: boolean;
}

export const authorizeUserForRoom = async (
  roomCode: string,
  token: string,
  username: string
): Promise<UserAuthorization> => {
  try {
    // 1. Fetch room details from Spring Boot to verify token credentials and room active status
    const roomResponse = await axios.get<{ success: boolean; data: RoomDetails }>(
      `${config.springBootApiUrl}/rooms/${roomCode}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!roomResponse.data.success || !roomResponse.data.data) {
      throw new Error("Empty response returned from room service");
    }

    const room = roomResponse.data.data;
    if (room.status !== "ACTIVE") {
      throw new Error("Room workspace is CLOSED or inactive");
    }

    // 2. Fetch room member list to check active status and user role permissions
    const membersResponse = await axios.get<{ success: boolean; data: RoomMember[] }>(
      `${config.springBootApiUrl}/rooms/${roomCode}/members`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (!membersResponse.data.success || !membersResponse.data.data) {
      throw new Error("Empty response returned from room member list service");
    }

    const members = membersResponse.data.data;
    const member = members.find(
      (m) => m.user.username === username && m.status === "ACTIVE"
    );

    if (!member) {
      throw new Error("User is not registered as an active member of this room workspace");
    }

    return {
      username,
      role: member.role,
      isReadOnly: member.role === "VIEWER",
    };
  } catch (error: any) {
    const serverMessage = error.response?.data?.message || error.message;
    throw new Error(`Room Authorization Rejected: ${serverMessage}`);
  }
};
