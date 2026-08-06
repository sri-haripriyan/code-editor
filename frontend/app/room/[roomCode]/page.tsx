"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { roomService, RoomDto, RoomMemberDto, RoomActivityDto, UpdateRoomPayload } from "@/services/roomService";
import { useAuthStore } from "@/store/authStore";
import { useRoomStore } from "@/store/roomStore";
import { useEditorStore } from "@/store/editorStore";
import { usePresenceStore } from "@/store/presenceStore";
import { MemberCard } from "@/components/ui/MemberCard";
import { InviteDialog } from "@/components/ui/InviteDialog";
import { RoomSettingsModal } from "@/components/ui/RoomSettingsModal";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import dynamic from "next/dynamic";

const CollaborativeEditor = dynamic(
  () => import("@/components/editor/CollaborativeEditor").then((mod) => mod.CollaborativeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-col h-[500px] items-center justify-center rounded-2xl border border-slate-900 bg-slate-950/40 backdrop-blur-md">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
          <span className="text-xs text-slate-500 font-semibold font-mono">Loading Collaborative Editor Workspace...</span>
        </div>
      </div>
    )
  }
);
import { Alert } from "@/components/ui/Alert";
import { Modal } from "@/components/ui/Modal";
import {
  ArrowLeft,
  Settings,
  UserPlus,
  LogOut,
  XCircle,
  Users,
  Clock,
  History,
  Activity,
  Globe,
  Lock,
  Calendar,
} from "lucide-react";

interface RoomPageProps {
  params: Promise<{ roomCode: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const router = useRouter();
  const { roomCode } = use(params);

  const { user, isAuthenticated, isHydrated } = useAuthStore();
  const {
    currentRoom,
    members,
    activities,
    userRole,
    setCurrentRoom,
    setMembers,
    setActivities,
    setUserRole,
    clearRoomContext,
  } = useRoomStore();

  const { setReadOnly, resetEditorConfig } = useEditorStore();
  const { users: presenceUsers, clearPresence } = usePresenceStore();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Password verification prompt states for private links
  const [isPasswordPromptOpen, setIsPasswordPromptOpen] = useState(false);
  const [roomPassword, setRoomPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Router guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isHydrated, router]);

  // Load room details, member list, and activities logs
  const loadRoomContext = async (password?: string) => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      // 1. Join/re-join room (idempotent, returns details on success)
      const joinRes = await roomService.joinRoom({ roomCode, password });
      if (joinRes.success && joinRes.data) {
        setCurrentRoom(joinRes.data);

        // 2. Members
        const membersRes = await roomService.getRoomMembers(roomCode);
        if (membersRes.success && membersRes.data) {
          setMembers(membersRes.data);

          // Initial check of local user's role on join
          const me = membersRes.data.find(m => m.user.uuid === user?.uuid);
          if (me) {
            setUserRole(me.role);
            setReadOnly(me.role === "VIEWER");
          }
        }

        // 3. Activities
        const activitiesRes = await roomService.getRoomActivities(roomCode);
        if (activitiesRes.success && activitiesRes.data) {
          setActivities(activitiesRes.data);
        }
        setIsPasswordPromptOpen(false);
      }
    } catch (err: any) {
      console.error(err);
      const serverMessage = err.response?.data?.message || "";
      if (serverMessage.toLowerCase().includes("password is required") || serverMessage.toLowerCase().includes("incorrect password")) {
        setIsPasswordPromptOpen(true);
        setPasswordError(serverMessage || "Password is required to enter this private room.");
      } else {
        setError(serverMessage || "Failed to load room workspace context.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoomContext();

    // Polling interval to keep active members list, user roles, and activities in sync
    const interval = setInterval(async () => {
      if (!isAuthenticated) return;
      try {
        // 1. Fetch room members list
        const membersRes = await roomService.getRoomMembers(roomCode);
        if (membersRes.success && membersRes.data) {
          setMembers(membersRes.data);

          // Determine if the local user's role has been changed by the owner
          const me = membersRes.data.find(m => m.user.uuid === user?.uuid);
          const currentRole = useRoomStore.getState().userRole;
          
          if (me && me.role !== currentRole) {
            console.log(`[RoleSync] Local user role updated from ${currentRole} to ${me.role}`);
            setUserRole(me.role);
            setReadOnly(me.role === "VIEWER");
            
            // Re-negotiate Yjs provider WebSocket handshake connection to notify Node.js server
            if (window.yjsProvider) {
              console.log("[RoleSync] Reconnecting WebSocket session to register updated permissions...");
              window.yjsProvider.disconnect();
              window.yjsProvider.connect();
            }
          }
        }

        // 2. Fetch room activities log
        const activitiesRes = await roomService.getRoomActivities(roomCode);
        if (activitiesRes.success && activitiesRes.data) {
          setActivities(activitiesRes.data);
        }
      } catch (err) {
        console.error("[RoleSync] Polling check failed:", err);
      }
    }, 4000);

    return () => {
      clearInterval(interval);
      clearRoomContext();
      resetEditorConfig();
      clearPresence();
    };
  }, [roomCode, isAuthenticated]);

  const handleChangeRole = async (username: string, newRole: "EDITOR" | "VIEWER") => {
    try {
      await roomService.updateMemberRole(roomCode, username, newRole);
      
      // Broadcast the role change immediately via the Yjs doc map
      if (window.yjsProvider) {
        const doc = window.yjsProvider.doc;
        const memberRoles = doc.getMap<string>("member-roles");
        memberRoles.set(username, newRole);
      }

      // Instantly refresh members list to update UI local state
      const membersRes = await roomService.getRoomMembers(roomCode);
      if (membersRes.success && membersRes.data) {
        setMembers(membersRes.data);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update member role.");
    }
  };

  if (isLoading && !currentRoom) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
      </div>
    );
  }

  if (isPasswordPromptOpen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
        <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-900 bg-slate-950 p-6 shadow-2xl transition-all duration-300 md:p-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadRoomContext(roomPassword);
            }}
            className="space-y-5 text-sm"
          >
            <h3 className="text-lg font-semibold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent border-b border-slate-900/60 pb-4">
              Enter Room Password
            </h3>

            <p className="text-slate-400">
              This collaboration room is private. Please enter the password to join the session.
            </p>

            {passwordError && (
              <Alert variant="error">
                <span>{passwordError}</span>
              </Alert>
            )}

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Room Password
              </label>
              <PasswordInput
                name="password"
                placeholder="••••••••"
                value={roomPassword}
                onChange={(e) => {
                  setRoomPassword(e.target.value);
                  setPasswordError(null);
                }}
                disabled={isLoading}
              />
            </div>

            <div className="flex items-center gap-3 w-full mt-6">
              <Button
                onClick={() => {
                  setIsPasswordPromptOpen(false);
                  router.push("/dashboard");
                }}
                variant="outline"
                className="flex-1 border-slate-800"
                disabled={isLoading}
                type="button"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                isLoading={isLoading}
              >
                Join Room
              </Button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (error || !currentRoom) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
          <XCircle className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-white">Access Denied or Room Not Found</h3>
        <p className="text-sm text-slate-400 mt-2">{error || "Could not retrieve details for this session."}</p>
        <Link href="/dashboard" className="inline-block mt-6">
          <Button variant="outline" className="flex items-center gap-2 border-slate-800">
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  const isOwner = userRole === "OWNER";
  const isClosed = currentRoom.status === "CLOSED";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* Simplified Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-900 pb-5">
        <div className="space-y-1.5">
          <Link href="/dashboard" className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white tracking-tight">{currentRoom.name}</h1>
            <span className="rounded bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 text-[9px] font-mono font-bold text-violet-400 uppercase tracking-widest">
              Room Code: {currentRoom.roomCode}
            </span>
            {isClosed && (
              <span className="rounded bg-red-500/10 border border-red-500/20 px-2 py-0.5 text-[9px] font-semibold text-red-400 uppercase tracking-wider">
                CLOSED
              </span>
            )}
          </div>
        </div>

        <div>
          <Link href={`/room/${roomCode}/settings`}>
            <Button variant="outline" className="flex items-center gap-2 border-slate-800 text-slate-300 hover:text-white">
              <Settings className="h-4.5 w-4.5" />
              Settings
            </Button>
          </Link>
        </div>
      </div>

      {/* Content Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

        {/* Left Column: Monaco Editor */}
        <div className="lg:col-span-3 space-y-8">
          <CollaborativeEditor roomCode={roomCode} isClosed={isClosed} />
        </div>

        {/* Right Column: Connection, Active Presence */}
        <div className="lg:col-span-1 space-y-6">

          {/* Active Online Presence List */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-violet-400" />
              Online Collaborators ({presenceUsers.length + 1})
            </h3>

            <div className="space-y-3.5 text-xs">
              {/* Local User */}
              <div className="flex items-center justify-between text-slate-200">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full ring-2 ring-violet-500/10"
                    style={{ backgroundColor: "#8B5CF6" }}
                  />
                  <span className="font-semibold text-white">@{user?.username} <span className="text-slate-500 font-medium">(You)</span></span>
                </div>
                <span className="text-[9px] font-semibold text-violet-400 bg-violet-500/5 border border-violet-500/20 px-1.5 py-0.2 rounded font-mono uppercase tracking-wider">
                  {userRole}
                </span>
              </div>

              {/* Connected Active Remote Users */}
              {presenceUsers.length > 0 ? (
                presenceUsers.map((u) => {
                  const member = members.find(m => m.user.username === u.username);
                  const role = member ? member.role : "VIEWER";

                  return (
                    <div key={u.clientId} className="flex items-center justify-between text-slate-400">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full animate-pulse"
                          style={{ backgroundColor: u.color }}
                        />
                        <span className="font-medium text-slate-300">@{u.username}</span>
                        {u.isTyping && (
                          <span className="text-[10px] text-violet-400 animate-pulse font-medium italic">
                            (editing...)
                          </span>
                        )}
                      </div>

                      {/* Display select dropdown for admin, static badge for others */}
                      {isOwner && member && member.role !== "OWNER" ? (
                        <select
                          value={role}
                          onChange={(e) => handleChangeRole(u.username, e.target.value as "EDITOR" | "VIEWER")}
                          className="bg-slate-950 border border-slate-900 text-slate-300 text-[10px] font-semibold rounded px-1.5 py-0.5 focus:outline-none focus:border-slate-800 transition-colors uppercase tracking-wider cursor-pointer"
                        >
                          <option value="VIEWER">Viewer</option>
                          <option value="EDITOR">Editor</option>
                        </select>
                      ) : (
                        <span className="text-[9px] font-semibold text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.2 rounded font-mono uppercase tracking-wider">
                          {role}
                        </span>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-2 text-[11px] text-slate-500 font-medium">
                  No other partners connected
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
