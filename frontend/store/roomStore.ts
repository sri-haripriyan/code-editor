import { create } from "zustand";
import { RoomDto, RoomMemberDto, RoomActivityDto } from "@/services/roomService";

interface RoomState {
  currentRoom: RoomDto | null;
  members: RoomMemberDto[];
  activities: RoomActivityDto[];
  userRole: "OWNER" | "EDITOR" | "VIEWER" | null;
  isLoading: boolean;
  
  setCurrentRoom: (room: RoomDto | null) => void;
  setMembers: (members: RoomMemberDto[]) => void;
  setActivities: (activities: RoomActivityDto[]) => void;
  setUserRole: (role: "OWNER" | "EDITOR" | "VIEWER" | null) => void;
  setIsLoading: (loading: boolean) => void;
  clearRoomContext: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  currentRoom: null,
  members: [],
  activities: [],
  userRole: null,
  isLoading: false,

  setCurrentRoom: (room) => set({ currentRoom: room }),
  setMembers: (members) => set({ members }),
  setActivities: (activities) => set({ activities }),
  setUserRole: (userRole) => set({ userRole }),
  setIsLoading: (isLoading) => set({ isLoading }),
  clearRoomContext: () =>
    set({
      currentRoom: null,
      members: [],
      activities: [],
      userRole: null,
      isLoading: false,
    }),
}));
