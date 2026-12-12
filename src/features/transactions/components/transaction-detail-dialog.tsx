"use client";

import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Loader2,
  ShieldAlert,
  User,
} from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  TransactionDisplayStatus,
  TransactionHistoryDetail,
} from "../types/transactions.types";

interface TransactionDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  detail: TransactionHistoryDetail | null;
  isLoading: boolean;
  error: string | null;
}

function renderStatusBadge(status: TransactionDisplayStatus) {
  switch (status) {
    case "RETURNED":
      return (
        <Badge variant="success" dot>
          Dikembalikan
        </Badge>
      );
    case "BORROWED":
      return (
        <Badge variant="info" dot>
          Dipinjam
        </Badge>
      );
    case "OVERDUE":
      return (
        <Badge variant="danger" dot>
          Terlambat
        </Badge>
      );
    case "DAMAGED":
      return (
        <Badge variant="warning" dot>
          Rusak
        </Badge>
      );
    case "LOST":
      return (
        <Badge variant="danger" dot>
          Hilang
        </Badge>
      );
  }
}

function formatConditionLabel(
  condition: TransactionHistoryDetail["returnCondition"],
  problemType: TransactionHistoryDetail["problemType"]
): string {
  if (condition === "GOOD") return "Baik / Normal";
  if (condition === "PROBLEM") {
    if (problemType === "DAMAGED") return "Bermasalah (Rusak)";
    if (problemType === "LOST") return "Bermasalah (Hilang)";
    return "Bermasalah";
  }
  return "Belum dikembalikan";
}

function formatCopyStatusLabel(status: string): string {
  switch (status) {
    case "AVAILABLE":
      return "Tersedia";
    case "BORROWED":
      return "Sedang Dipinjam";
    case "DAMAGED":
      return "Rusak";
    case "LOST":
      return "Hilang";
    default:
      return status;
  }
}

export function TransactionDetailDialog({
  open,
  onOpenChange,
  detail,
  isLoading,
  error,
}: TransactionDetailDialogProps) {
  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      icon={<History className="w-4 h-4" />}
      title={detail ? `Detail Transaksi ${detail.transactionCode}` : "Detail Riwayat Transaksi"}
      description={
        detail
          ? `Dicatat pada ${detail.createdAtLabel} oleh ${detail.processedBy}`
          : "Informasi lengkap sirkulasi, perpanjangan, sanksi, dan kewajiban buku"
      }
      headerBadge={detail ? renderStatusBadge(detail.displayStatus) : undefined}
      contentClassName="p-6 space-y-5"
      footer={
        <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
          Tutup
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-12 gap-2.5 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <p className="text-xs font-medium">Memuat detail transaksi dari database...</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-4 text-center space-y-1.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 mx-auto" />
          <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
            Gagal Memuat Detail
          </p>
          <p className="text-xs text-rose-700/80 dark:text-rose-300/80">{error}</p>
        </div>
      ) : detail ? (
        <>
          {/* Informasi Peminjam & Buku */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <User className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Data Peminjam
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">{detail.studentName}</p>
                <p className="text-xs text-muted-foreground">
                  NIS: <span className="font-data-mono text-foreground">{detail.studentNis}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  Kelas: <span className="font-medium text-foreground">{detail.className}</span>
                  {detail.academicYear ? ` (${detail.academicYear})` : ""}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <BookOpen className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                Data Buku &amp; Eksemplar
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground leading-snug">{detail.bookTitle}</p>
                <p className="text-xs text-muted-foreground">
                  {detail.bookAuthor}
                  {detail.bookPublicationYear ? ` • ${detail.bookPublicationYear}` : ""}
                  {detail.bookEdition ? ` • Ed. ${detail.bookEdition}` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="font-data-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-background border border-border text-foreground">
                    {detail.copyCode}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{detail.shelfLabel}</span>
                  <Badge variant="neutral" className="text-[10px]">
                    Status Fisik: {formatCopyStatusLabel(detail.copyStatus)}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          {/* Ringkasan Jadwal & Status Sirkulasi */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <CalendarClock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              Ringkasan Sirkulasi
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-muted/40 p-2.5">
                <p className="text-[11px] text-muted-foreground">Tanggal Pinjam</p>
                <p className="font-semibold text-foreground mt-0.5">{detail.loanDateLabel}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-2.5">
                <p className="text-[11px] text-muted-foreground">Jatuh Tempo</p>
                <p className="font-semibold text-foreground mt-0.5">{detail.dueDateLabel}</p>
              </div>
              <div className="rounded-lg bg-muted/40 p-2.5">
                <p className="text-[11px] text-muted-foreground">Tgl Dikembalikan</p>
                <p className="font-semibold text-foreground mt-0.5">
                  {detail.returnedAtLabel ?? "Belum kembali"}
                </p>
                {detail.returnedTimeWib && (
                  <p className="text-[10px] text-muted-foreground">{detail.returnedTimeWib}</p>
                )}
              </div>
              <div className="rounded-lg bg-muted/40 p-2.5">
                <p className="text-[11px] text-muted-foreground">Kondisi &amp; Keterlambatan</p>
                <p className="font-semibold text-foreground mt-0.5">
                  {formatConditionLabel(detail.returnCondition, detail.problemType)}
                </p>
                <p
                  className={cn(
                    "text-[10px] font-medium",
                    detail.lateDays > 0
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  )}
                >
                  {detail.lateDays > 0 ? `Terlambat ${detail.lateDays} hari` : "Tepat waktu"}
                </p>
              </div>
            </div>
          </div>

          {/* Histori Perpanjangan */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Riwayat Perpanjangan
              </div>
              <Badge variant="neutral">{detail.extensions.length} kali</Badge>
            </div>

            {detail.extensions.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Transaksi ini tidak memiliki catatan perpanjangan.
              </p>
            ) : (
              <div className="space-y-2">
                {detail.extensions.map((ext) => (
                  <div
                    key={ext.id}
                    className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {ext.previousDueDateLabel} → {ext.newDueDateLabel}
                      </p>
                      {ext.reason && (
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Alasan: {ext.reason}
                        </p>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground sm:text-right">
                      <p className="font-medium text-foreground">{ext.extendedBy}</p>
                      <p>{ext.createdAtLabel}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sanksi & Kewajiban Terkait */}
          {(detail.sanctions.length > 0 || detail.obligations.length > 0) && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50/40 dark:bg-amber-950/20 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <ShieldAlert className="w-3.5 h-3.5" />
                Catatan Sanksi &amp; Kewajiban Terkait
              </div>

              {detail.sanctions.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-border bg-card p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground">
                      Skorsing Keterlambatan ({s.lateDays} hari)
                    </span>
                    <Badge variant={s.status === "ACTIVE" ? "danger" : "success"} dot>
                      {s.status === "ACTIVE" ? "Aktif" : "Selesai"}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">
                    Periode: {s.startDateLabel} – {s.endDateLabel}
                  </p>
                  {s.reason && <p className="text-muted-foreground">Catatan: {s.reason}</p>}
                </div>
              ))}

              {detail.obligations.map((ob) => (
                <div
                  key={ob.id}
                  className="rounded-lg border border-border bg-card p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-foreground inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      {ob.type === "REPAIR" ? "Kewajiban Perbaikan Buku" : "Kewajiban Penggantian Buku"}
                    </span>
                    <Badge
                      variant={
                        ob.status === "RESOLVED"
                          ? "success"
                          : ob.status === "PENDING"
                          ? "warning"
                          : "neutral"
                      }
                      dot
                    >
                      {ob.status === "RESOLVED"
                        ? "Selesai"
                        : ob.status === "PENDING"
                        ? "Menunggu"
                        : "Dibatalkan"}
                    </Badge>
                  </div>
                  {ob.description && <p className="text-muted-foreground">{ob.description}</p>}
                  {ob.verificationNotes && (
                    <p className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                      Verifikasi: {ob.verificationNotes}
                      {ob.verifiedBy ? ` (${ob.verifiedBy})` : ""}
                    </p>
                  )}
                  {ob.resolvedAtLabel && (
                    <p className="text-[11px] text-muted-foreground">
                      Diselesaikan: {ob.resolvedAtLabel}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      ) : null}
    </ModalDialog>
  );
}
