import { create } from "zustand";

export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "reconnecting";

interface ConnectionState {
  status: ConnectionStatus;
  retryCount: number;
  latency: number | null;
  
  setStatus: (status: ConnectionStatus) => void;
  incrementRetryCount: () => void;
  resetRetryCount: () => void;
  setLatency: (latency: number | null) => void;
  resetConnectionState: () => void;
}

export const useConnectionStore = create<ConnectionState>((set) => ({
  status: "disconnected",
  retryCount: 0,
  latency: null,

  setStatus: (status) => set({ status }),
  incrementRetryCount: () => set((state) => ({ retryCount: state.retryCount + 1 })),
  resetRetryCount: () => set({ retryCount: 0 }),
  setLatency: (latency) => set({ latency }),
  resetConnectionState: () =>
    set({
      status: "disconnected",
      retryCount: 0,
      latency: null,
    }),
}));
