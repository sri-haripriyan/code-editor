import React, { useRef } from "react";
import QRCode from "react-qr-code";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Download, Share2 } from "lucide-react";

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  value: string;
  roomName: string;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  value,
  roomName,
}) => {
  const qrRef = useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    const svgElement = qrRef.current?.querySelector("svg");
    if (!svgElement) return;

    // Convert SVG to XML String
    const svgXml = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(svgBlob);

    // Create download link and trigger click
    const downloadLink = document.createElement("a");
    downloadLink.href = blobUrl;
    downloadLink.download = `${roomName.replace(/\s+/g, "_")}_invite_qr.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(blobUrl);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Room Invite QR Code">
      <div className="flex flex-col items-center justify-center gap-6 py-4">
        <p className="text-sm text-slate-400 text-center max-w-sm">
          Scan this QR code with your mobile device camera to join the collaboration space instantly.
        </p>

        {/* QR Code Container with white background for scannability */}
        <div 
          ref={qrRef} 
          className="rounded-2xl bg-white p-6 shadow-xl border border-slate-200"
        >
          <QRCode 
            value={value} 
            size={200}
            style={{ height: "auto", maxWidth: "100%", width: "100%" }}
            viewBox="0 0 256 256"
          />
        </div>

        <div className="flex items-center gap-3 w-full mt-4">
          <Button 
            onClick={handleDownload} 
            variant="primary" 
            className="flex-1 flex items-center justify-center gap-2"
          >
            <Download className="h-4.5 w-4.5" />
            Download SVG
          </Button>
          <Button 
            onClick={onClose} 
            variant="outline" 
            className="flex-1"
          >
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
};
