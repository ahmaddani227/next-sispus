"use client";

import { Eye, Printer, ArrowDownLeft, ShieldCheck, AlertTriangle } from "lucide-react";
import { ModalDialog } from "@/components/shared/modal-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CirculationSettings } from "@/lib/circulation/circulation-utils";
import { formatIndonesianYmd } from "@/lib/circulation/circulation-utils";
import type { LoanItem } from "../types/loans.types";

interface LoanDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loan: LoanItem | null;
  settings: CirculationSettings;
  onPrintSlip: (loan: LoanItem) => void;
  onOpenReturn: (loan: LoanItem) => void;
}

export function LoanDetailDialog({
  open,
  onOpenChange,
  loan,
  settings,
  onPrintSlip,
  onOpenReturn,
}: LoanDetailDialogProps) {
  if (!loan) return null;

  const isEligible =
    loan.studentStatus === "ACTIVE" &&
    loan.studentActiveSanctionsCount === 0 &&
    loan.studentPendingObligationsCount === 0;

  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Detail Transaksi Peminjaman & Validasi Siswa"
      description={
        <span className="font-mono text-xs">
          Kode Transaksi: <b className="text-foreground">{loan.transactionCode}</b> •
          Eksemplar:{" "}
          <b className="text-emerald-700 dark:text-emerald-400 font-bold ml-1">
            {loan.copyCode}
          </b>
        </span>
      }
      icon={<Eye className="w-4 h-4 text-emerald-800 dark:text-emerald-300" />}
      iconBgClass="bg-emerald-100 dark:bg-emerald-950/80"
      headerBadge={
        <Badge
          variant={loan.status === "BORROWED" ? "warning" : "success"}
          size="sm"
          className="font-bold text-[10.5px]"
        >
          {loan.status}
        </Badge>
      }
      footer={
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs h-9 px-3 text-muted-foreground hover:text-foreground"
          >
            Tutup
          </Button>
          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onPrintSlip(loan)}
              className="text-xs h-9 px-3.5 gap-1.5 border-border"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Slip Bukti Pinjam</span>
            </Button>
            {loan.status === "BORROWED" && (
              <Button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onOpenReturn(loan);
                }}
                className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs h-9 px-4 gap-1.5 shadow-xs cursor-pointer"
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>Proses Pengembalian Buku</span>
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="p-6 space-y-5">
        {/* Siswa Card */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-border bg-slate-50/70 dark:bg-slate-900/40">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-emerald-800 text-white font-bold text-base flex items-center justify-center shrink-0 ring-4 ring-emerald-100 dark:ring-emerald-950 shadow-xs">
              {loan.studentInitial}
            </div>
            <div>
              <div className="font-bold text-sm text-foreground flex items-center gap-2 flex-wrap">
                <span>{loan.studentName}</span>
                <span className="font-mono text-xs text-muted-foreground font-normal">
                  (NIS: {loan.studentNis})
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                <Badge
                  variant="outline"
                  size="sm"
                  className="text-[10px] px-1.5 py-0 border-emerald-300 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                >
                  Kelas {loan.studentClass}
                </Badge>
                <span>•</span>
                <span>TA {loan.studentAcademicYear}</span>
              </div>
            </div>
          </div>

          <div className="sm:text-right w-full sm:w-auto flex flex-col sm:items-end">
            {isEligible ? (
              <Badge
                variant="success"
                className="gap-1 font-bold text-xs py-1 px-2.5 bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Status Siswa: Memenuhi Syarat</span>
              </Badge>
            ) : (
              <Badge variant="danger" className="gap-1 font-bold text-xs py-1 px-2.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Peminjam Memiliki Pembatasan</span>
              </Badge>
            )}
          </div>
        </div>

        {/* Status Validasi Pustaka Siswa (Real DB Data) */}
        <div className="space-y-2">
          <h4 className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
            STATUS VALIDASI PUSTAKA SISWA (REAL-TIME DB)
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/30">
              <div className="text-[10.5px] text-muted-foreground mb-1">
                Status Keanggotaan
              </div>
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                {loan.studentStatus}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/30">
              <div className="text-[10.5px] text-muted-foreground mb-1">
                Status Skorsing
              </div>
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                {loan.studentActiveSanctionsCount === 0
                  ? "Bebas Sanksi"
                  : `Aktif s.d. ${formatIndonesianYmd(
                      loan.studentLatestSanctionEndDate || ""
                    )}`}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/30">
              <div className="text-[10.5px] text-muted-foreground mb-1">
                Kewajiban Pending
              </div>
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                {loan.studentPendingObligationsCount === 0
                  ? "Nihil Beban"
                  : `${loan.studentPendingObligationsCount} PENDING`}
              </div>
            </div>
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/50 dark:bg-emerald-950/30">
              <div className="text-[10.5px] text-muted-foreground mb-1">
                Kuota Aktif
              </div>
              <div className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                {loan.studentActiveLoansCount} / {settings.MAX_ACTIVE_LOANS} Buku
              </div>
            </div>
          </div>
        </div>

        {/* Dual Panel (Buku Fisik & Durasi/Jatuh Tempo) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-border bg-slate-50/60 dark:bg-slate-900/30 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                BUKU &amp; SIRKULASI FISIK
              </span>
              <span className="font-mono text-[10.5px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                {loan.copyCode}
              </span>
            </div>

            <div className="font-bold text-xs sm:text-sm text-foreground">
              {loan.bookTitle}
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Pengarang:</span>
                <b className="text-foreground">{loan.bookAuthor}</b>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Edisi / Tahun:</span>
                <b className="text-foreground">
                  {loan.bookEdition}
                  {loan.bookPublicationYear ? ` (${loan.bookPublicationYear})` : ""}
                </b>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Lokasi Rak:</span>
                <b className="text-foreground">
                  {loan.shelfCode !== "-"
                    ? `${loan.shelfCode} — ${loan.shelfName}`
                    : loan.shelfName}
                </b>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Status Eksemplar:</span>
                <Badge variant="info" size="sm" className="font-bold text-[10.5px]">
                  {loan.bookCopyStatus}
                </Badge>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-border bg-slate-50/60 dark:bg-slate-900/30 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
                STATUS DURASI &amp; JATUH TEMPO
              </span>
            </div>

            <div className="space-y-2 text-xs pt-1">
              <div className="flex items-center justify-between py-1">
                <span className="text-muted-foreground">Tanggal Pinjam:</span>
                <b className="font-mono text-foreground">{loan.loanDateLabel}</b>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Jatuh Tempo:</span>
                <b className="font-mono text-rose-600 dark:text-rose-400 font-bold">
                  {loan.dueDateLabel}
                </b>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Status Tempo:</span>
                <Badge
                  variant={loan.tone === "red" ? "danger" : loan.tone === "orange" ? "warning" : "success"}
                  size="sm"
                  className="font-bold text-[11px]"
                >
                  {loan.remainingDaysText}
                </Badge>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Perpanjangan Digunakan:</span>
                <b className="text-foreground">
                  {loan.extensionsCount} / {settings.MAX_LOAN_EXTENSIONS}×
                </b>
              </div>
              <div className="flex items-center justify-between py-1 border-t border-border/60">
                <span className="text-muted-foreground">Petugas Pemroses:</span>
                <b className="text-foreground">{loan.processedBy}</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
}
