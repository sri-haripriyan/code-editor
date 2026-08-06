import React from "react";
import { RoomMemberDto } from "@/services/roomService";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Shield, User, LogOut, Trash2 } from "lucide-react";

interface MemberCardProps {
  member: RoomMemberDto;
  isCurrentUserOwner: boolean;
  isCurrentUserSelf: boolean;
  onKick?: (userId: string) => void;
  onChangeRole?: (username: string, newRole: "EDITOR" | "VIEWER") => void;
}

export const MemberCard: React.FC<MemberCardProps> = ({
  member,
  isCurrentUserOwner,
  isCurrentUserSelf,
  onKick,
  onChangeRole,
}) => {
  const isOwner = member.role === "OWNER";
  const isEditor = member.role === "EDITOR";

  const getRoleBadge = () => {
    if (isOwner) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-400 uppercase tracking-wider">
          <Shield className="h-3 w-3" />
          Owner
        </span>
      );
    }
    
    if (isCurrentUserOwner && !isCurrentUserSelf && onChangeRole) {
      return (
        <select
          value={member.role}
          onChange={(e) => onChangeRole(member.user.username, e.target.value as "EDITOR" | "VIEWER")}
          className="bg-slate-950 border border-slate-900 text-slate-300 text-[10px] font-semibold rounded px-2 py-0.5 focus:outline-none focus:border-slate-800 transition-colors uppercase tracking-wider cursor-pointer"
        >
          <option value="VIEWER">Viewer</option>
          <option value="EDITOR">Editor</option>
        </select>
      );
    }

    if (isEditor) {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-400 uppercase tracking-wider">
          Editor
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded bg-slate-900 border border-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
        Viewer
      </span>
    );
  };

  return (
    <div className="flex items-center justify-between p-4 rounded-xl border border-slate-900 bg-slate-950/20 hover:border-slate-800/80 transition-colors">
      <div className="flex items-center gap-3">
        <Avatar src={member.user.avatarUrl} name={member.user.name} size="md" />
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">
              {member.user.name}
            </span>
            {isCurrentUserSelf && (
              <span className="text-[10px] font-mono text-slate-500 bg-slate-900/60 px-1.5 py-0.2 rounded">
                You
              </span>
            )}
          </div>
          <p className="text-xs text-slate-450 font-mono">@{member.user.username}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {getRoleBadge()}
        
        {/* Manage member controls */}
        {isCurrentUserOwner && !isOwner && !isCurrentUserSelf && onKick && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onKick(member.user.uuid)}
            className="h-8 w-8 p-0 text-slate-500 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20"
            title="Remove Member"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
};
