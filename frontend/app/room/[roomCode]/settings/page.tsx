"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { roomService, UpdateRoomPayload } from "@/services/roomService";
import { useAuthStore } from "@/store/authStore";
import { useRoomStore } from "@/store/roomStore";
import { MemberCard } from "@/components/ui/MemberCard";
import { InviteDialog } from "@/components/ui/InviteDialog";
import { Button } from "@/components/ui/Button";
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
  Globe,
  Lock,
  Calendar,
  Shield,
  Edit3,
  Save,
} from "lucide-react";

interface SettingsPageProps {
  params: Promise<{ roomCode: string }>;
}

export default function RoomSettingsPage({ params }: SettingsPageProps) {
  const router = useRouter();
  const { roomCode } = use(params);

  const { isAuthenticated, user, isHydrated } = useAuthStore();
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

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [password, setPassword] = useState("");

  // Modal toggles
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);
  const [isCloseConfirmOpen, setIsCloseConfirmOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Router guard
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isHydrated, router]);

  // Load details
  const loadRoomDetails = async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const roomRes = await roomService.getRoomDetails(roomCode);
      if (roomRes.success && roomRes.data) {
        setCurrentRoom(roomRes.data);
        setName(roomRes.data.name);
        setDescription(roomRes.data.description || "");
        setVisibility(roomRes.data.visibility as any);
        setMaxParticipants(roomRes.data.maxParticipants);
      }

      const membersRes = await roomService.getRoomMembers(roomCode);
      if (membersRes.success && membersRes.data) {
        setMembers(membersRes.data);
        const me = membersRes.data.find((m) => m.user.uuid === user?.uuid);
        if (me) {
          setUserRole(me.role);
        }
      }

      const activitiesRes = await roomService.getRoomActivities(roomCode);
      if (activitiesRes.success && activitiesRes.data) {
        setActivities(activitiesRes.data);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load room details.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoomDetails();
  }, [roomCode, isAuthenticated]);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const payload: UpdateRoomPayload = {
        name,
        description,
        visibility,
        maxParticipants,
        password: password.trim() ? password : undefined,
      };

      const response = await roomService.updateRoom(roomCode, payload);
      if (response.success && response.data) {
        setCurrentRoom(response.data);
        setSuccessMsg("Room settings updated successfully!");
        
        // Refresh activities
        const actRes = await roomService.getRoomActivities(roomCode);
        if (actRes.success && actRes.data) {
          setActivities(actRes.data);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update room settings.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangeRole = async (username: string, newRole: "EDITOR" | "VIEWER") => {
    try {
      await roomService.updateMemberRole(roomCode, username, newRole);

      // Broadcast changes over the Yjs doc map channel
      if (window.yjsProvider) {
        const doc = window.yjsProvider.doc;
        const memberRoles = doc.getMap<string>("member-roles");
        memberRoles.set(username, newRole);
      }

      // Reload members list
      const membersRes = await roomService.getRoomMembers(roomCode);
      if (membersRes.success && membersRes.data) {
        setMembers(membersRes.data);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update member role.");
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

  if (isLoading && !currentRoom) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
      </div>
    );
  }

  if (error && !currentRoom) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-400">
          <XCircle className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-white">Error Loading Settings</h3>
        <p className="text-sm text-slate-400 mt-2">{error}</p>
        <Link href={`/room/${roomCode}`} className="inline-block mt-6">
          <Button variant="outline" className="flex items-center gap-2 border-slate-800">
            <ArrowLeft className="h-4 w-4" />
            Back to Room
          </Button>
        </Link>
      </div>
    );
  }

  if (!currentRoom) return null;

  const isOwner = userRole === "OWNER";
  const isClosed = currentRoom.status === "CLOSED";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header Navigation */}
      <div className="flex items-center justify-between border-b border-slate-900 pb-5">
        <div className="space-y-1">
          <Link href={`/room/${roomCode}`} className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Room Workspace
          </Link>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Settings className="h-5 w-5 text-violet-400" />
            Room Settings
          </h1>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-3">
          {!isClosed && isOwner && (
            <Button
              onClick={() => setIsInviteOpen(true)}
              variant="outline"
              className="flex items-center gap-2 border-slate-800 text-slate-300 hover:text-white"
            >
              <UserPlus className="h-4 w-4" />
              Invite Partners
            </Button>
          )}

          {isOwner ? (
            !isClosed && (
              <Button
                onClick={() => setIsCloseConfirmOpen(true)}
                variant="ghost"
                className="flex items-center gap-2 border border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300"
              >
                <XCircle className="h-4 w-4" />
                Close Room
              </Button>
            )
          ) : (
            <Button
              onClick={() => setIsLeaveConfirmOpen(true)}
              variant="ghost"
              className="flex items-center gap-2 border border-slate-800 text-slate-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-500/20"
            >
              <LogOut className="h-4 w-4" />
              Leave Room
            </Button>
          )}
        </div>
      </div>

      {successMsg && (
        <Alert variant="success">
          <span>{successMsg}</span>
        </Alert>
      )}

      {error && (
        <Alert variant="error">
          <span>{error}</span>
        </Alert>
      )}

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Columns: Config Form & Workspace Members */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Config Form (Admins only get to edit, Viewer gets view-only) */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950/40 p-6 backdrop-blur-md space-y-6">
            <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-900 pb-3">
              <Edit3 className="h-4.5 w-4.5 text-violet-400" />
              Room Specifications
            </h2>

            <form onSubmit={handleUpdateSettings} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Room Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={!isOwner || isSaving || isClosed}
                    className="w-full rounded bg-slate-950/60 border border-slate-900 px-3.5 py-2 text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-slate-800 transition-colors text-sm disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1.5 col-span-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Max Participants
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={50}
                    required
                    value={maxParticipants}
                    onChange={(e) => setMaxParticipants(parseInt(e.target.value) || 2)}
                    disabled={!isOwner || isSaving || isClosed}
                    className="w-full rounded bg-slate-950/60 border border-slate-900 px-3.5 py-2 text-slate-300 focus:outline-none focus:border-slate-800 transition-colors text-sm disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional details or instructions..."
                  disabled={!isOwner || isSaving || isClosed}
                  className="w-full rounded bg-slate-950/60 border border-slate-900 px-3.5 py-2 text-slate-300 placeholder:text-slate-600 focus:outline-none focus:border-slate-800 transition-colors text-sm disabled:opacity-50 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 col-span-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Visibility
                  </label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as any)}
                    disabled={!isOwner || isSaving || isClosed}
                    className="w-full rounded bg-slate-950/60 border border-slate-900 px-3.5 py-2 text-slate-300 focus:outline-none focus:border-slate-800 transition-colors text-sm disabled:opacity-50 cursor-pointer"
                  >
                    <option value="PUBLIC">PUBLIC</option>
                    <option value="PRIVATE">PRIVATE (Password Protected)</option>
                  </select>
                </div>

                {visibility === "PRIVATE" && isOwner && (
                  <div className="space-y-1.5 col-span-1">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Set New Password
                    </label>
                    <input
                      type="password"
                      value={password}
                      placeholder="Leave blank to keep current password"
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isSaving || isClosed}
                      className="w-full rounded bg-slate-950/60 border border-slate-900 px-3.5 py-2 text-slate-300 focus:outline-none focus:border-slate-800 transition-colors text-sm disabled:opacity-50"
                    />
                  </div>
                )}
              </div>

              {isOwner && !isClosed && (
                <div className="flex justify-end pt-3">
                  <Button type="submit" variant="primary" className="flex items-center gap-2" isLoading={isSaving}>
                    <Save className="h-4 w-4" />
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </div>

          {/* Members list */}
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-900 pb-3">
              <Users className="h-5 w-5 text-violet-400" />
              Registered Workspace Members ({members.length})
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {members.map((member) => (
                <MemberCard
                  key={member.id}
                  member={member}
                  isCurrentUserOwner={isOwner}
                  isCurrentUserSelf={member.user.uuid === user?.uuid}
                  onChangeRole={handleChangeRole}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Session details & Logs */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Metadata Card */}
          <div className="rounded-2xl border border-slate-900 bg-slate-950/20 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-violet-400" />
              Session details
            </h3>
            <div className="space-y-3.5 text-xs">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-slate-500 font-medium">Owner</span>
                <span className="font-mono text-slate-300">@{currentRoom.createdBy.username}</span>
              </div>
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-slate-500 font-medium">Visibility</span>
                <span className="text-slate-300 flex items-center gap-1">
                  {currentRoom.visibility === "PUBLIC" ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                  {currentRoom.visibility}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-slate-500 font-medium">Status</span>
                <span className={`font-semibold ${currentRoom.status === "ACTIVE" ? "text-emerald-450 text-emerald-405" : "text-red-400"}`}>
                  {currentRoom.status}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-slate-500 font-medium">Created At</span>
                <span className="text-slate-300">
                  {new Date(currentRoom.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric', month: 'short', day: 'numeric'
                  })}
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-400">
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

          {/* Activities Timeline */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-2">
              <History className="h-4.5 w-4.5 text-violet-400" />
              Session History logs
            </h3>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {activities.length > 0 ? (
                activities.map((activity) => (
                  <div key={activity.id} className="relative flex gap-3 text-xs pl-4 border-l border-slate-900 pb-4 last:pb-0">
                    <div className="absolute left-0 top-1 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-violet-500/40 border border-violet-500" />
                    <div className="space-y-1">
                      <p className="text-slate-300 leading-normal">{activity.details}</p>
                      <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                        <Calendar className="h-2.5 w-2.5" />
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

      {/* Invite Partners Dialog */}
      <InviteDialog
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        roomCode={currentRoom.roomCode}
        roomName={currentRoom.name}
      />

      {/* Leave Room Dialog */}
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

      {/* Close Room Dialog */}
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
