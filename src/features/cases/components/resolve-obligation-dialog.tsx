"use client";

import { useState } from "react";
import { BadgeCheck, Loader2 } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  ObligationItem,
  ResolveObligationValues,
} from "../types/cases.types";

interface ResolveObligationDialogProps {
  item: ObligationItem | null;
  isLoading: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: ResolveObligationValues) => void;
}

export function ResolveObligationDialog({
  item,
  isLoading,
  onOpenChange,
  onSubmit,
}: ResolveObligationDialogProps) {
  return (
    <ModalDialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!isLoading) onOpenChange(open);
      }}
      size="md"
      title="Verifikasi Kewajiban Buku"
      description="Pastikan perbaikan atau buku pengganti sudah diperiksa petugas."
      icon={<BadgeCheck className="w-4 h-4" />}
      hideClose={isLoading}
    >
      {item && (
        <ResolveForm
          key={item.id}
          item={item}
          isLoading={isLoading}
          onCancel={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      )}
    </ModalDialog>
  );
}

function ResolveForm({
  item,
  isLoading,
  onCancel,
  onSubmit,
}: {
  item: ObligationItem;
  isLoading: boolean;
  onCancel: () => void;
  onSubmit: (values: ResolveObligationValues) => void;
}) {
  const [notes, setNotes] = useState("");
  const [newCopyCode, setNewCopyCode] = useState("");
  const isReplace = item.type === "REPLACE_BOOK";
  const canSubmit = !isReplace || newCopyCode.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || isLoading) return;
    onSubmit({
      verificationNotes: notes.trim() || undefined,
      newCopyCode: isReplace ? newCopyCode.trim() : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-4 p-6">
        <div className="rounded-xl border border-border bg-muted/30 p-4 text-xs space-y-1">
          <div className="font-bold text-foreground text-sm">{item.bookTitle}</div>
          <div className="font-mono text-muted-foreground">{item.copyCode}</div>
          <div>
            <span className="text-muted-foreground">Siswa: </span>
            <span className="font-semibold">{item.studentName}</span>{" "}
            <span className="font-mono text-muted-foreground">({item.nis})</span>
          </div>
          {item.description && (
            <div className="text-muted-foreground leading-relaxed pt-1">
              {item.description}
            </div>
          )}
        </div>

        {isReplace ? (
          <div className="space-y-1.5">
            <Label htmlFor="new-copy-code" className="text-xs font-bold text-foreground">
              Kode Eksemplar Pengganti <span className="text-rose-500">*</span>
            </Label>
            <Input
              id="new-copy-code"
              value={newCopyCode}
              onChange={(e) => setNewCopyCode(e.target.value)}
              disabled={isLoading}
              maxLength={100}
              placeholder="Contoh: COPY-045"
              className="text-xs font-mono"
            />
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Buku pengganti dicatat sebagai eksemplar baru (tersedia) pada judul
              yang sama. Eksemplar lama tetap tersimpan sebagai histori dengan
              status {item.copyStatus === "LOST" ? "hilang" : "rusak"}.
            </p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground leading-relaxed rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-3.5">
            Setelah diverifikasi, eksemplar{" "}
            <span className="font-mono font-semibold">{item.copyCode}</span> akan
            kembali berstatus <b>tersedia</b>.
          </p>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="verification-notes" className="text-xs font-bold text-foreground">
            Catatan Verifikasi (opsional)
          </Label>
          <Textarea
            id="verification-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isLoading}
            maxLength={500}
            placeholder="Contoh: buku pengganti sesuai judul & edisi, kondisi baik."
            className="text-xs min-h-20"
          />
        </div>
      </div>

      <div className="p-4 px-6 border-t border-border flex items-center justify-end gap-2.5 bg-muted/40">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isLoading}
          className="text-xs font-semibold"
        >
          Batal
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={!canSubmit || isLoading}
          className="gap-1.5 text-xs font-bold bg-emerald-800 hover:bg-emerald-900 dark:bg-emerald-700 dark:hover:bg-emerald-800 text-white"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memproses...
            </>
          ) : (
            "Verifikasi & Selesaikan"
          )}
        </Button>
      </div>
    </form>
  );
}
