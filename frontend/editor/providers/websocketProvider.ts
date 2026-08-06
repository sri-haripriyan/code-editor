import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";
import { useConnectionStore, ConnectionStatus } from "@/store/connectionStore";
import { usePresenceStore, RemoteUser } from "@/store/presenceStore";
import { useRoomStore } from "@/store/roomStore";
import { useEditorStore } from "@/store/editorStore";

const getConsistentColor = (username: string): string => {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = [
    "#F59E0B", // amber-500
    "#10B981", // emerald-500
    "#3B82F6", // blue-500
  ];
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

interface CachedProvider {
  doc: Y.Doc;
  provider: WebsocketProvider;
  refCount: number;
  destroyTimeout?: NodeJS.Timeout;
}

const providerCache = new Map<string, CachedProvider>();

export const getOrCreateCollaborationProvider = (
  roomCode: string,
  activeFile: string,
  accessToken: string,
  userInfo: { username: string; name: string }
) => {
  const cacheKey = `${roomCode}:${activeFile}`;
  let cached = providerCache.get(cacheKey);

  if (cached) {
    if (cached.destroyTimeout) {
      clearTimeout(cached.destroyTimeout);
      cached.destroyTimeout = undefined;
    }
    cached.refCount++;
    console.log(`[WebSocketCache] Reusing provider for ${cacheKey} (refCount: ${cached.refCount})`);
    return cached;
  }

  const doc = new Y.Doc();
  // Node.js server expects room name: {roomCode}-{activeFile}
  const roomName = `${roomCode}-${activeFile}`;
  const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8081/collaboration";

  const provider = new WebsocketProvider(wsUrl, roomName, doc, {
    params: { token: accessToken },
    connect: true,
  });

  const connectionStore = useConnectionStore.getState();
  const presenceStore = usePresenceStore.getState();

  const handleWsMessage = (event: MessageEvent) => {
    try {
      if (event.data instanceof ArrayBuffer) {
        const data = new Uint8Array(event.data);
        if (data.length >= 2 && data[0] === 100) {
          const isReadOnly = data[1] === 0;
          const newRole = isReadOnly ? "VIEWER" : "EDITOR";
          console.log(`[RoleSync] Immediate permissionChanged message received: ${newRole}`);
          useRoomStore.getState().setUserRole(newRole);
          useEditorStore.getState().setReadOnly(isReadOnly);
        }
      }
    } catch (e) {
      console.error("[RoleSync] Failed to process socket message:", e);
    }
  };

  provider.on("status", (event: { status: string }) => {
    let mappedStatus: ConnectionStatus = "disconnected";
    if (event.status === "connected") {
      mappedStatus = "connected";
      connectionStore.resetRetryCount();
      
      if (provider.ws) {
        provider.ws.addEventListener("message", handleWsMessage);
      }
    } else if (event.status === "connecting") {
      mappedStatus = connectionStore.retryCount > 0 ? "reconnecting" : "connecting";
      connectionStore.incrementRetryCount();
    }
    connectionStore.setStatus(mappedStatus);
    console.log(`[WebSocket] Connection status: ${mappedStatus} (Yjs: ${event.status})`);
  });

  const localColor = getConsistentColor(userInfo.username);
  provider.awareness.setLocalStateField("user", {
    username: userInfo.username,
    name: userInfo.name,
    color: localColor,
    isTyping: false,
    status: "ONLINE",
  });

  provider.awareness.on("change", () => {
    const states = provider.awareness.getStates();
    const remoteUsers: RemoteUser[] = [];

    states.forEach((state: any, clientId: number) => {
      if (clientId === provider.awareness.clientID) return;

      if (state.user) {
        remoteUsers.push({
          clientId,
          username: state.user.username,
          name: state.user.name,
          color: state.user.color || "#cccccc",
          isTyping: !!state.user.isTyping,
          status: state.user.status || "ONLINE",
          lastActive: Date.now(),
        });
      }
    });

    presenceStore.setUsers(remoteUsers);
  });

  cached = {
    doc,
    provider,
    refCount: 1,
  };
  providerCache.set(cacheKey, cached);
  console.log(`[WebSocketCache] Created new provider for ${cacheKey}`);
  return cached;
};

export const releaseCollaborationProvider = (roomCode: string, activeFile: string) => {
  const cacheKey = `${roomCode}:${activeFile}`;
  const cached = providerCache.get(cacheKey);
  if (!cached) return;

  cached.refCount--;
  console.log(`[WebSocketCache] Released provider for ${cacheKey} (refCount: ${cached.refCount})`);

  if (cached.refCount <= 0) {
    cached.destroyTimeout = setTimeout(() => {
      console.log(`[WebSocketCache] Destroying cached provider for ${cacheKey}`);
      cached.provider.disconnect();
      cached.provider.destroy();
      cached.doc.destroy();
      providerCache.delete(cacheKey);
    }, 2000);
  }
};
