"use client";

import { useState } from "react";
import { Edit, Check, Loader2 } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ExtensionHistoryItem } from "../types/loan-extensions.types";

interface ExtensionHistoryEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: ExtensionHistoryItem | null;
  isUpdating: boolean;
  onSave: (id: string, reason: string) => void;
}

function EditReasonForm({
  item,
  isUpdating,
  onSave,
  onCancel,
}: {
  item: ExtensionHistoryItem;
  isUpdating: boolean;
  onSave: (id: string, reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState(item.reason === "-" ? "" : item.reason);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(item.id, reason);
  };

  return (
    <form onSubmit={handleSubmit} className="p-5 space-y-4">
      <div className="p-3 rounded-xl border border-border bg-muted/40 text-xs space-y-1">
        <div className="font-bold text-foreground">{item.judul}</div>
        <div className="text-muted-foreground">
          Peminjam: <b>{item.nama}</b> ({item.kode}) • +{item.plusDays} Hari
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-foreground block">
          Catatan / Alasan Perpanjangan
        </label>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Tuliskan alasan perpanjangan..."
          className="text-xs min-h-20"
        />
      </div>

      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
        <Button
          type="button"
          variant="outline"
          disabled={isUpdating}
          onClick={onCancel}
          className="text-xs h-9"
        >
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isUpdating}
          className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 gap-1.5"
        >
          {isUpdating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Check className="w-3.5 h-3.5" />
          )}
          <span>Simpan Catatan</span>
        </Button>
      </div>
    </form>
  );
}

export function ExtensionHistoryEditDialog({
  open,
  onOpenChange,
  item,
  isUpdating,
  onSave,
}: ExtensionHistoryEditDialogProps) {
  if (!item) return null;

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      title="Edit Catatan Histori Perpanjangan"
      description="Perbarui alasan perpanjangan yang tersimpan pada tabel loan_extensions."
      icon={<Edit className="w-4 h-4 text-amber-800 dark:text-amber-300" />}
      iconBgClass="bg-amber-100 dark:bg-amber-950/80"
    >
      <EditReasonForm
        key={item.id}
        item={item}
        isUpdating={isUpdating}
        onSave={onSave}
        onCancel={() => onOpenChange(false)}
      />
    </ModalDialog>
  );
}
