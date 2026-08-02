"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { roomService, RoomDto, Page } from "@/services/roomService";
import { useAuthStore } from "@/store/authStore";
import { RoomCard } from "@/components/ui/RoomCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Search, Plus, LogIn, ChevronLeft, ChevronRight, LayoutGrid, Users, Shield } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isHydrated } = useAuthStore();

  const [rooms, setRooms] = useState<RoomDto[]>([]);
  const [activeTab, setActiveTab] = useState<"OWNED" | "JOINED">("OWNED");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);

  // Guard routing
  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, isHydrated, router]);

  // Fetch rooms on filter/page modification
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchRooms = async () => {
      setIsLoading(true);
      try {
        const response = await roomService.getMyRooms({
          search,
          type: activeTab,
          page,
          size: 6,
        });
        if (response.success && response.data) {
          setRooms(response.data.content);
          setTotalPages(response.data.totalPages);
          setTotalElements(response.data.totalElements);
        }
      } catch (err) {
        console.error("Error fetching rooms:", err);
      } finally {
        setIsLoading(false);
      }
    };

    const timer = setTimeout(fetchRooms, 300); // Debounce search
    return () => clearTimeout(timer);
  }, [search, activeTab, page, isAuthenticated]);

  const handleTabChange = (tab: "OWNED" | "JOINED") => {
    setActiveTab(tab);
    setPage(0);
    setRooms([]);
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(0);
  };

  if (!isHydrated || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Decorative Glow */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -z-10 h-96 w-96 rounded-full bg-indigo-600/5 blur-3xl" />

      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 border-b border-slate-900 pb-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-extrabold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Workspace Dashboard
          </h1>
          <p className="text-slate-400 text-sm">
            Welcome back, <strong className="text-violet-400">@{user.username}</strong>. Create a room or join existing team workspaces.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link href="/rooms/join">
            <Button variant="outline" className="flex items-center gap-2 border-slate-800 text-slate-350 hover:text-white">
              <LogIn className="h-4.5 w-4.5" />
              Join Room
            </Button>
          </Link>
          <Link href="/rooms/create">
            <Button variant="primary" className="flex items-center gap-2">
              <Plus className="h-4.5 w-4.5" />
              Create Room
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-2 border border-slate-900 bg-slate-950/40 p-1.5 rounded-xl shrink-0">
          <button
            onClick={() => handleTabChange("OWNED")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "OWNED"
                ? "bg-violet-500/10 text-violet-400 border border-violet-500/20"
                : "text-slate-450 hover:text-white"
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Owned Rooms
          </button>
          <button
            onClick={() => handleTabChange("JOINED")}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              activeTab === "JOINED"
                ? "bg-violet-500/10 text-violet-400 border border-violet-500/20"
                : "text-slate-450 hover:text-white"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Joined Rooms
          </button>
        </div>

        <div className="relative flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
            <Search className="h-4 w-4" />
          </div>
          <input
            type="text"
            placeholder="Search rooms by name..."
            value={search}
            onChange={handleSearchChange}
            className="w-full pl-9 rounded-xl border border-slate-900 bg-slate-950/40 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
        </div>
      </div>

      {/* Grid List */}
      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-solid border-violet-500 border-r-transparent" />
        </div>
      ) : rooms.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rooms.map((room) => (
            <RoomCard
              key={room.uuid}
              room={room}
              isOwner={room.createdBy.uuid === user.uuid}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center text-center py-20 rounded-2xl border border-dashed border-slate-900 bg-slate-950/10">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 border border-slate-900 text-slate-500">
            <LayoutGrid className="h-6 w-6" />
          </div>
          <h3 className="text-lg font-semibold text-white">No rooms found</h3>
          <p className="text-sm text-slate-500 max-w-sm mt-1.5">
            {search
              ? "We couldn't find any rooms matching your search term. Try another name."
              : activeTab === "OWNED"
              ? "You haven't created any rooms yet. Start by creating a workspace."
              : "You haven't joined any team rooms. Enter a room code to get started."}
          </p>
          {!search && (
            <Link href={activeTab === "OWNED" ? "/rooms/create" : "/rooms/join"} className="mt-5">
              <Button size="sm">
                {activeTab === "OWNED" ? "Create First Room" : "Join a Room"}
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-900 pt-8 mt-12 text-sm text-slate-400">
          <span>
            Showing <strong className="text-slate-200">{page * 6 + 1}</strong> to{" "}
            <strong className="text-slate-200">{Math.min(totalElements, (page + 1) * 6)}</strong> of{" "}
            <strong className="text-slate-200">{totalElements}</strong> rooms
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0 || isLoading}
              onClick={() => setPage((prev) => Math.max(0, prev - 1))}
              className="h-9 px-3 border-slate-800 text-slate-300 disabled:opacity-50"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </Button>
            <span className="text-xs px-2 select-none">
              Page {page + 1} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1 || isLoading}
              onClick={() => setPage((prev) => prev + 1)}
              className="h-9 px-3 border-slate-800 text-slate-300 disabled:opacity-50"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
