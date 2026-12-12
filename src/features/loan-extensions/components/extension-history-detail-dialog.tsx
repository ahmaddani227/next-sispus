"use client";

import { ArrowRight, BookOpen, Calendar, Eye, Loader2, User } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatIndonesianYmd } from "@/lib/circulation/circulation-utils";
import type { ExtensionHistoryDetail } from "../types/loan-extensions.types";

interface ExtensionHistoryDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: ExtensionHistoryDetail | null;
  isLoading: boolean;
}

const STATUS_BADGE: Record<
  ExtensionHistoryDetail["loanStatus"],
  { label: string; variant: "warning" | "success" | "danger" | "neutral" }
> = {
  BORROWED: { label: "Masih Dipinjam", variant: "warning" },
  RETURNED: { label: "Sudah Dikembalikan", variant: "success" },
  DAMAGED: { label: "Dikembalikan Rusak", variant: "danger" },
  LOST: { label: "Dilaporkan Hilang", variant: "neutral" },
};

export function ExtensionHistoryDetailDialog({
  open,
  onOpenChange,
  detail,
  isLoading,
}: ExtensionHistoryDetailDialogProps) {
  const statusMeta = detail ? STATUS_BADGE[detail.loanStatus] : null;

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<Eye className="w-4 h-4" />}
      title="Detail Histori Perpanjangan"
      description={
        detail
          ? `Kode Transaksi: ${detail.transactionCode} • Dicatat ${detail.createdAtLabel} pukul ${detail.createdTimeLabel}`
          : "Memuat rincian perpanjangan dari database..."
      }
      headerBadge={
        statusMeta ? (
          <Badge variant={statusMeta.variant} dot className="text-[11px] font-semibold">
            {statusMeta.label}
          </Badge>
        ) : undefined
      }
      footer={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onOpenChange(false)}
          className="text-xs font-semibold cursor-pointer"
        >
          Tutup
        </Button>
      }
    >
      {isLoading || !detail ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
          <p className="text-xs">Mengambil detail perpanjangan dari database...</p>
        </div>
      ) : (
        <div className="p-6 space-y-4 text-xs">
          {/* Peminjam & Buku */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <User className="w-3.5 h-3.5 text-emerald-700" />
                <span>Siswa Peminjam</span>
              </div>
              <p className="text-sm font-bold text-foreground">{detail.studentName}</p>
              <p className="text-muted-foreground font-mono">
                NIS: {detail.studentNis} • {detail.studentClass} ({detail.academicYear})
              </p>
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                <span>Buku &amp; Eksemplar</span>
              </div>
              <p className="text-sm font-bold text-foreground line-clamp-1">{detail.bookTitle}</p>
              <p className="text-muted-foreground">
                <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300">
                  {detail.copyCode}
                </span>{" "}
                • {detail.bookAuthor} • Rak {detail.shelfLabel}
              </p>
            </div>
          </div>

          {/* Perubahan Jatuh Tempo */}
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20 p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              <Calendar className="w-3.5 h-3.5" />
              <span>Perubahan Tanggal Jatuh Tempo</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-sm">
              <span className="text-muted-foreground line-through">
                {formatIndonesianYmd(detail.previousDueDateYmd, false)}
              </span>
              <ArrowRight className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="font-bold text-emerald-800 dark:text-emerald-300">
                {formatIndonesianYmd(detail.newDueDateYmd, false)}
              </span>
              <Badge variant="success" className="text-[11px] font-bold">
                +{detail.plusDays} Hari
              </Badge>
            </div>
          </div>

          {/* Metadata Sirkulasi & Catatan */}
          <div className="rounded-xl border border-border divide-y divide-border bg-card">
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-muted-foreground">Tanggal Pinjam Awal</span>
              <span className="font-mono font-semibold text-foreground">
                {formatIndonesianYmd(detail.loanDateYmd, false)}
              </span>
            </div>
            {detail.returnedAtLabel && (
              <div className="flex items-center justify-between px-4 py-2.5">
                <span className="text-muted-foreground">Tanggal Dikembalikan</span>
                <span className="font-mono font-semibold text-foreground">
                  {detail.returnedAtLabel}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between px-4 py-2.5">
              <span className="text-muted-foreground">Petugas Pemroses Perpanjangan</span>
              <span className="font-semibold text-foreground">{detail.extendedByName}</span>
            </div>
            <div className="px-4 py-2.5 space-y-1">
              <span className="text-muted-foreground block">Alasan / Catatan Perpanjangan</span>
              <p className="text-foreground font-medium">{detail.reason}</p>
            </div>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
