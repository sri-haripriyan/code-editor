import React from "react";
import Link from "next/link";
import { RoomDto } from "@/services/roomService";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Users, Globe, Lock, Shield, ArrowRight } from "lucide-react";

interface RoomCardProps {
  room: RoomDto;
  isOwner: boolean;
}

export const RoomCard: React.FC<RoomCardProps> = ({ room, isOwner }) => {
  const isActive = room.status === "ACTIVE";

  return (
    <Card className={`relative overflow-hidden transition-all hover:border-slate-800 hover:scale-[1.01] ${!isActive ? "opacity-65" : ""}`}>
      {/* Visual Accent for Ownership status */}
      <div className={`absolute top-0 left-0 right-0 h-[3px] ${isOwner ? "bg-violet-500" : "bg-indigo-500"}`} />
      
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-[10px] font-mono font-semibold tracking-widest text-slate-500 uppercase">
              Code: {room.roomCode}
            </span>
            <CardTitle className="text-lg line-clamp-1">{room.name}</CardTitle>
          </div>
          
          <div className="flex gap-2 shrink-0">
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
              room.visibility === "PUBLIC" 
                ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-450 text-emerald-400" 
                : "border-amber-500/20 bg-amber-500/5 text-amber-450 text-amber-400"
            }`}>
              {room.visibility === "PUBLIC" ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
              {room.visibility}
            </span>
          </div>
        </div>
        <CardDescription className="line-clamp-2 mt-1 h-9">
          {room.description || "No description provided."}
        </CardDescription>
      </CardHeader>

      <CardContent className="pb-3 text-sm">
        <div className="flex items-center justify-between border-t border-slate-900/60 pt-3 text-slate-400">
          <div className="flex items-center gap-1.5 text-xs">
            <Users className="h-4 w-4" />
            <span>
              {room.participantCount} / {room.maxParticipants} members
            </span>
          </div>
          <span className="text-xs text-slate-500">
            Created by: <span className="text-slate-400">@{room.createdBy.username}</span>
          </span>
        </div>

        {/* Capacity Progress Bar */}
        <div className="w-full bg-slate-950 rounded-full h-1 mt-2.5 overflow-hidden">
          <div 
            className="bg-violet-500 h-1 rounded-full transition-all duration-300"
            style={{ width: `${Math.min(100, (room.participantCount / room.maxParticipants) * 100)}%` }}
          />
        </div>
      </CardContent>

      <CardFooter className="pt-2 border-t border-slate-900/60 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isOwner && (
            <span className="flex items-center gap-1 text-[10px] font-semibold text-violet-400">
              <Shield className="h-3 w-3" />
              Owner
            </span>
          )}
          {!isActive && (
            <span className="text-[10px] font-semibold text-red-400 uppercase tracking-wider">
              Closed
            </span>
          )}
        </div>
        <Link href={`/room/${room.roomCode}`} className="shrink-0">
          <Button variant="ghost" size="sm" className="h-8 px-3 text-xs flex items-center gap-1.5">
            {isOwner ? "Manage" : "Enter"}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
};
