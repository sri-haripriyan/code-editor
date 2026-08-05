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

  // Modal display toggles
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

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

          // Determine current user role inside member list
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
    return () => {
      clearRoomContext();
      resetEditorConfig();
      clearPresence();
    };
  }, [roomCode, isAuthenticated]);

  const handleUpdateSettings = async (payload: UpdateRoomPayload) => {
    try {
      const response = await roomService.updateRoom(roomCode, payload);
      if (response.success && response.data) {
        setCurrentRoom(response.data);
        // Refresh activities
        const actRes = await roomService.getRoomActivities(roomCode);
        if (actRes.success && actRes.data) {
          setActivities(actRes.data);
        }
      }
    } catch (err: any) {
      throw err; // Passed to modal to display field or global alerts
    }
  };

  const handleLeaveRoom = async () => {
    setIsLeaving(true);
    try {
      await roomService.leaveRoom(roomCode);
      clearRoomContext();
      router.push("/dashboard");
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to leave the room.");
    } finally {
      setIsLeaving(false);
      setIsLeaveConfirmOpen(false);
    }
  };

  const handleCloseRoom = async () => {
    setIsClosing(true);
    try {
      await roomService.closeRoom(roomCode);
      clearRoomContext();
      router.push("/dashboard");
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to close the room.");
    } finally {
      setIsClosing(false);
      setIsCloseConfirmOpen(false);
    }
  };

  if (!isHydrated || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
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
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      {/* Back Button */}
      <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-white transition-colors">
        <ArrowLeft className="h-4 w-4" />
        Dashboard
      </Link>

      {/* Room Header Banner */}
      <div className="relative rounded-2xl border border-slate-900 bg-slate-950/40 p-6 md:p-8 backdrop-blur-md flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-violet-500 via-indigo-500 to-transparent" />

        <div className="space-y-3 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 text-[10px] font-mono font-bold text-violet-400 uppercase tracking-widest">
              Room Code: {currentRoom.roomCode}
            </span>
            <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${currentRoom.visibility === "PUBLIC"
              ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-450 text-emerald-400"
              : "border-amber-500/20 bg-amber-500/5 text-amber-450 text-amber-400"
              }`}>
              {currentRoom.visibility === "PUBLIC" ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              {currentRoom.visibility}
            </span>
            {isClosed && (
              <span className="rounded bg-red-500/10 border border-red-500/20 px-2 py-0.5 text-[10px] font-semibold text-red-400 uppercase tracking-wider">
                CLOSED
              </span>
            )}
          </div>

          <h1 className="text-3xl font-extrabold text-white">{currentRoom.name}</h1>
          <p className="text-slate-400 text-sm max-w-2xl">{currentRoom.description || "No description provided."}</p>
        </div>

        {/* Action Panel */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!isClosed && isOwner && (
            <Button
              onClick={() => setIsInviteOpen(true)}
              variant="outline"
              className="flex items-center gap-2 border-slate-800 text-slate-300 hover:text-white"
            >
              <UserPlus className="h-4.5 w-4.5" />
              Invite Partners
            </Button>
          )}

          {isOwner ? (
            <>
              {!isClosed && (
                <Button
                  onClick={() => setIsSettingsOpen(true)}
                  variant="outline"
                  className="flex items-center gap-2 border-slate-800 text-slate-350 hover:text-white"
                >
                  <Settings className="h-4.5 w-4.5" />
                  Settings
                </Button>
              )}
              {!isClosed && (
                <Button
                  onClick={() => setIsCloseConfirmOpen(true)}
                  variant="ghost"
                  className="flex items-center gap-2 border border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300"
                >
                  <XCircle className="h-4.5 w-4.5" />
                  Close Room
                </Button>
              )}
            </>
          ) : (
            <Button
              onClick={() => setIsLeaveConfirmOpen(true)}
              variant="ghost"
              className="flex items-center gap-2 border border-slate-800 text-slate-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-500/20"
            >
              <LogOut className="h-4.5 w-4.5" />
              Leave Room
            </Button>
          )}
        </div>
      </div>

      {/* Content Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* Left Column: Monaco Editor & Registered Members */}
        <div className="lg:col-span-2 space-y-8">

          {/* Collaborative Monaco Editor */}
          <CollaborativeEditor roomCode={roomCode} isClosed={isClosed} />

          {/* Registered Workspace Members */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-900 pb-3">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="h-5 w-5 text-violet-400" />
                Workspace Members ({members.length})
              </h2>
              <span className="text-xs text-slate-500">
                Capacity: {currentRoom.maxParticipants} max
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {members.map((member) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  isCurrentUserOwner={isOwner}
                  isCurrentUserSelf={member.user.uuid === user?.uuid}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Connection, Active Presence, Details & Logs */}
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
                    style={{ backgroundColor: "#8B5CF6" }} // Local consistent color
                  />
                  <span className="font-semibold text-white">@{user?.username} <span className="text-slate-500 font-medium">(You)</span></span>
                </div>
                <span className="text-[9px] font-semibold text-violet-400 bg-violet-500/5 border border-violet-500/20 px-1.5 py-0.2 rounded font-mono uppercase tracking-wider">
                  {userRole}
                </span>
              </div>

              {/* Connected Active Remote Users */}
              {presenceUsers.length > 0 ? (
                presenceUsers.map((u) => (
                  <div key={u.clientId} className="flex items-center justify-between text-slate-350">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full animate-pulse"
                        style={{ backgroundColor: u.color }}
                      />
                      <span className="font-medium text-slate-300">@{u.username}</span>
                      {u.isTyping && (
                        <span className="text-[10px] text-violet-450 text-violet-400 animate-pulse font-medium italic">
                          (editing...)
                        </span>
                      )}
                    </div>
                    <span className="text-[9px] font-semibold text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.2 rounded font-mono uppercase tracking-wider">
                      {u.status}
                    </span>
                  </div>
                ))
              ) : (
                <div className="text-center py-2 text-[11px] text-slate-500 font-medium">
                  No other partners connected
                </div>
              )}
            </div>
          </div>

          {/* Metadata Card */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-violet-400" />
              Session Details
            </h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center text-slate-450">
                <span className="text-slate-500 font-medium">Owner</span>
                <span className="font-mono text-slate-300">@{currentRoom.createdBy.username}</span>
              </div>
              <div className="flex justify-between items-center text-slate-450">
                <span className="text-slate-500 font-medium">Created At</span>
                <span className="text-slate-300">
                  {new Date(currentRoom.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric', month: 'short', day: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-450">
                <span className="text-slate-500 font-medium">Last Activity</span>
                <span className="text-slate-300 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(currentRoom.lastActivity).toLocaleTimeString(undefined, {
                    hour: 'numeric', minute: '2-digit'
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Activities Audit Timeline */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-2">
              <History className="h-4.5 w-4.5 text-violet-400" />
              Session History log
            </h3>
            <div className="space-y-4 max-h-[250px] overflow-y-auto pr-1">
              {activities.length > 0 ? (
                activities.map((activity) => (
                  <div key={activity.id} className="relative flex gap-3 text-xs pl-4 border-l border-slate-900 pb-4 last:pb-0">
                    <div className="absolute left-0 top-1 -translate-x-1/2 w-2 h-2 rounded-full bg-violet-500/40 border border-violet-500" />
                    <div className="space-y-1">
                      <p className="text-slate-300 leading-normal">{activity.details}</p>
                      <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                        <Activity className="h-2.5 w-2.5" />
                        {new Date(activity.timestamp).toLocaleTimeString(undefined, {
                          hour: 'numeric', minute: '2-digit', second: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 text-center py-4">No logged activity yet.</p>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Share/Invite Dialogue Dialog */}
      <InviteDialog
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        roomCode={currentRoom.roomCode}
        roomName={currentRoom.name}
      />

      {/* Room Settings Overlay Modal */}
      <RoomSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        room={currentRoom}
        onSave={handleUpdateSettings}
      />

      {/* Leave Room Confirmation Dialog */}
      <Modal isOpen={isLeaveConfirmOpen} onClose={() => setIsLeaveConfirmOpen(false)} title="Leave Collaborative Room">
        <div className="space-y-5 text-sm">
          <p className="text-slate-400">
            Are you sure you want to leave <strong className="text-white">{currentRoom.name}</strong>?
          </p>
          {isOwner && members.length > 1 && (
            <Alert variant="warning">
              <span>
                You are the Owner. Leaving will automatically transfer ownership to the oldest active member.
              </span>
            </Alert>
          )}
          {isOwner && members.length === 1 && (
            <Alert variant="error">
              <span>
                You are the only member. Leaving will automatically CLOSE the room.
              </span>
            </Alert>
          )}
          <div className="flex items-center gap-3 w-full mt-6">
            <Button onClick={() => setIsLeaveConfirmOpen(false)} variant="outline" className="flex-1 border-slate-800" disabled={isLeaving}>
              Cancel
            </Button>
            <Button onClick={handleLeaveRoom} variant="primary" className="flex-1 bg-red-650 bg-red-600 hover:bg-red-500 border-none" isLoading={isLeaving}>
              Leave Room
            </Button>
          </div>
        </div>
      </Modal>

      {/* Close Room Confirmation Dialog */}
      <Modal isOpen={isCloseConfirmOpen} onClose={() => setIsCloseConfirmOpen(false)} title="Close Workspace Room">
        <div className="space-y-5 text-sm">
          <p className="text-slate-400">
            Are you sure you want to permanently close <strong className="text-white">{currentRoom.name}</strong>?
          </p>
          <p className="text-xs text-slate-500">
            This action cannot be undone. Active workspace session partners will be disconnected, and new users won't be able to join.
          </p>
          <div className="flex items-center gap-3 w-full mt-6">
            <Button onClick={() => setIsCloseConfirmOpen(false)} variant="outline" className="flex-1 border-slate-800" disabled={isClosing}>
              Cancel
            </Button>
            <Button onClick={handleCloseRoom} variant="primary" className="flex-1 bg-red-650 bg-red-600 hover:bg-red-500 border-none" isLoading={isClosing}>
              Close Workspace
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
