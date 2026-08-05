import { create } from "zustand";

export interface RemoteUser {
  clientId: number;
  username: string;
  name: string;
  color: string;
  isTyping: boolean;
  status: "ONLINE" | "IDLE" | "AWAY";
  lastActive: number;
}

interface PresenceState {
  users: RemoteUser[];
  setUsers: (users: RemoteUser[]) => void;
  updateUserTyping: (clientId: number, isTyping: boolean) => void;
  updateUserStatus: (clientId: number, status: "ONLINE" | "IDLE" | "AWAY") => void;
  clearPresence: () => void;
}

export const usePresenceStore = create<PresenceState>((set) => ({
  users: [],
  setUsers: (users) => set({ users }),
  updateUserTyping: (clientId, isTyping) =>
    set((state) => ({
      users: state.users.map((u) =>
        u.clientId === clientId ? { ...u, isTyping, lastActive: Date.now() } : u
      ),
    })),
  updateUserStatus: (clientId, status) =>
    set((state) => ({
      users: state.users.map((u) =>
        u.clientId === clientId ? { ...u, status, lastActive: Date.now() } : u
      ),
    })),
  clearPresence: () => set({ users: [] }),
}));
