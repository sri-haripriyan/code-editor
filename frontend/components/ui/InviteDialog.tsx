import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { QRCodeModal } from "@/components/ui/QRCodeModal";
import { Copy, Check, QrCode, Share2 } from "lucide-react";

interface InviteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  roomCode: string;
  roomName: string;
}

export const InviteDialog: React.FC<InviteDialogProps> = ({
  isOpen,
  onClose,
  roomCode,
  roomName,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);

  // Compute invite link dynamically using browser origin
  const getInviteLink = () => {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/room/${roomCode}`;
    }
    return `http://localhost:3000/room/${roomCode}`;
  };

  const inviteLink = getInviteLink();

  const handleCopyLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Invite Collaboration Partners">
        <div className="space-y-6">
          <p className="text-sm text-slate-400">
            Share these credentials with your team members to invite them to edit code collaboratively in real-time.
          </p>

          {/* Invite Link Form Group */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Invite Link
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={inviteLink}
                className="flex-1 rounded-lg border border-slate-900 bg-slate-950 px-3.5 py-2 text-sm text-violet-300 select-all focus:outline-none"
              />
              <Button
                onClick={handleCopyLink}
                variant="outline"
                className="h-9 px-3 shrink-0 flex items-center justify-center border-slate-800"
              >
                {copiedLink ? <Check className="h-4 w-4 text-emerald-450" /> : <Copy className="h-4 w-4 text-slate-400" />}
              </Button>
            </div>
          </div>

          {/* Room Code Form Group */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Room Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={roomCode}
                className="flex-1 rounded-lg border border-slate-900 bg-slate-950 px-3.5 py-2 text-sm font-mono font-bold text-violet-400 select-all focus:outline-none tracking-widest text-center"
              />
              <Button
                onClick={handleCopyCode}
                variant="outline"
                className="h-9 px-3 shrink-0 flex items-center justify-center border-slate-800"
              >
                {copiedCode ? <Check className="h-4 w-4 text-emerald-450" /> : <Copy className="h-4 w-4 text-slate-400" />}
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full border-t border-slate-900/60 pt-4 mt-6">
            <Button
              onClick={() => setIsQrOpen(true)}
              variant="outline"
              className="flex-1 flex items-center justify-center gap-2 border-slate-800 text-slate-300 hover:text-white"
            >
              <QrCode className="h-4.5 w-4.5" />
              Show QR Code
            </Button>
            <Button onClick={onClose} variant="primary" className="flex-1">
              Done
            </Button>
          </div>
        </div>
      </Modal>

      {/* QR Code Scan Modal */}
      <QRCodeModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        value={inviteLink}
        roomName={roomName}
      />
    </>
  );
};
