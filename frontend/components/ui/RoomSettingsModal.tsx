import React, { useState, useEffect } from "react";
import { RoomDto, UpdateRoomPayload } from "@/services/roomService";
import { Modal } from "@/components/ui/Modal";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Alert";
import { Settings } from "lucide-react";
import { z } from "zod";

interface RoomSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  room: RoomDto;
  onSave: (payload: UpdateRoomPayload) => Promise<void>;
}

const settingsSchema = z.object({
  name: z.string().min(3, "Room name must be at least 3 characters").max(100, "Room name must be under 100 characters"),
  description: z.string().max(500, "Description must be under 500 characters").optional(),
  visibility: z.enum(["PUBLIC", "PRIVATE"]),
  maxParticipants: z.number().min(2, "Minimum participants is 2").max(50, "Maximum participants is 50"),
  password: z.string().optional(),
}).refine(data => {
  if (data.visibility === "PRIVATE" && (!data.password || data.password.trim() === "")) {
    return false;
  }
  return true;
}, {
  message: "Password is required for private rooms",
  path: ["password"]
});

export const RoomSettingsModal: React.FC<RoomSettingsModalProps> = ({
  isOpen,
  onClose,
  room,
  onSave,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    visibility: "PUBLIC" as "PUBLIC" | "PRIVATE",
    maxParticipants: 10,
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync state with room when opened
  useEffect(() => {
    if (room) {
      setFormData({
        name: room.name,
        description: room.description || "",
        visibility: room.visibility as "PUBLIC" | "PRIVATE",
        maxParticipants: room.maxParticipants,
        password: "",
      });
      setFieldErrors({});
      setGlobalError(null);
    }
  }, [room, isOpen]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === "maxParticipants" ? parseInt(value) || 0 : value
    }));
    if (fieldErrors[name]) {
      setFieldErrors(prev => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
    setGlobalError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setGlobalError(null);

    const validation = settingsSchema.safeParse(formData);
    if (!validation.success) {
      const formattedErrors: Record<string, string> = {};
      validation.error.errors.forEach(err => {
        if (err.path[0]) {
          formattedErrors[err.path[0].toString()] = err.message;
        }
      });
      setFieldErrors(formattedErrors);
      return;
    }

    setIsLoading(true);
    try {
      await onSave({
        name: formData.name,
        description: formData.description,
        visibility: formData.visibility,
        maxParticipants: formData.maxParticipants,
        password: formData.visibility === "PRIVATE" && formData.password ? formData.password : undefined,
      });
      onClose();
    } catch (err: any) {
      console.error(err);
      setGlobalError(err.response?.data?.message || "Failed to update settings.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Configure Room Settings">
      <form onSubmit={handleSubmit} className="space-y-4">
        {globalError && (
          <Alert variant="error">
            <span>{globalError}</span>
          </Alert>
        )}

        <FormField label="Room Name" error={fieldErrors.name} required>
          <Input
            name="name"
            value={formData.name}
            onChange={handleChange}
            error={!!fieldErrors.name}
            disabled={isLoading}
          />
        </FormField>

        <FormField label="Description" error={fieldErrors.description}>
          <textarea
            name="description"
            rows={3}
            value={formData.description}
            onChange={handleChange}
            disabled={isLoading}
            className="flex w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
          />
        </FormField>

        <div className="grid grid-cols-2 gap-4">
          <FormField label="Visibility" error={fieldErrors.visibility} required>
            <select
              name="visibility"
              value={formData.visibility}
              onChange={handleChange}
              disabled={isLoading}
              className="flex h-10 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50"
            >
              <option value="PUBLIC">PUBLIC</option>
              <option value="PRIVATE">PRIVATE</option>
            </select>
          </FormField>

          <FormField label="Max Capacity" error={fieldErrors.maxParticipants} required>
            <Input
              name="maxParticipants"
              type="number"
              value={formData.maxParticipants}
              onChange={handleChange}
              error={!!fieldErrors.maxParticipants}
              disabled={isLoading}
            />
          </FormField>
        </div>

        {formData.visibility === "PRIVATE" && (
          <FormField label="Room Password" error={fieldErrors.password} required>
            <PasswordInput
              name="password"
              placeholder={room.visibility === "PRIVATE" ? "•••••••• (Leave blank to keep current)" : "••••••••"}
              value={formData.password}
              onChange={handleChange}
              error={!!fieldErrors.password}
              disabled={isLoading}
            />
          </FormField>
        )}

        <div className="flex items-center gap-3 w-full border-t border-slate-900/60 pt-4 mt-6">
          <Button onClick={onClose} variant="outline" type="button" className="flex-1 border-slate-800">
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isLoading} className="flex-1">
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};
